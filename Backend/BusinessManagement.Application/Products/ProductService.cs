using BusinessManagement.Application.Abstractions;
using BusinessManagement.Application.Common;
using BusinessManagement.Domain.Entities;
using BusinessManagement.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace BusinessManagement.Application.Products;

public sealed class ProductService(IAppDbContext db, ICurrentUser current) : IProductService
{
    private void RequireAdmin() { if (!current.IsAdmin) throw new ForbiddenException(); }

    public async Task<PagedResult<ProductDto>> ListAsync(ProductListQuery q, CancellationToken ct)
    {
        RequireAdmin();
        var (page, size) = Paging.Normalize(q.Page, q.PageSize);
        var query = db.Products.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(q.Category)) query = query.Where(p => p.Category == q.Category);
        if (q.IsActive is bool a) query = query.Where(p => p.IsActive == a);
        query = Search(query, q.Q);
        query = Sort(query, q.Sort);

        var total = await query.CountAsync(ct);
        var items = await query.Skip((page - 1) * size).Take(size).Select(p => new ProductDto(
            p.Id, p.Name, p.Description, p.Sku, p.Category, p.SellingPrice, p.PurchasePrice, p.GstRate, p.HsnCode, p.Unit, p.IsActive,
            p.BusinessMappings.Select(m => m.BusinessId).ToList(), p.StockQuantity)).ToListAsync(ct);
        return new PagedResult<ProductDto>(items, total, page, size);
    }

    public async Task<ProductDto> GetAsync(long id, CancellationToken ct)
    {
        RequireAdmin();
        return await db.Products.AsNoTracking().Where(p => p.Id == id).Select(p => new ProductDto(
            p.Id, p.Name, p.Description, p.Sku, p.Category, p.SellingPrice, p.PurchasePrice, p.GstRate, p.HsnCode, p.Unit, p.IsActive,
            p.BusinessMappings.Select(m => m.BusinessId).ToList(), p.StockQuantity)).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Product not found.");
    }

    public async Task<ProductDto> CreateAsync(SaveProductRequest r, CancellationToken ct)
    {
        RequireAdmin();
        await EnsureSkuFreeAsync(r.Sku, null, ct);
        await EnsureCategoryListedAsync(r.Category, ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var p = new Product { CreatedBy = current.UserId!.Value };
        Apply(p, r);
        db.Products.Add(p);
        await db.SaveChangesAsync(ct);
        if (r.BusinessIds is { Count: > 0 }) await MapAsync(p.Id, r.BusinessIds, ct);
        await tx.CommitAsync(ct);
        return await GetAsync(p.Id, ct);
    }

    public async Task<ProductDto> UpdateAsync(long id, SaveProductRequest r, CancellationToken ct)
    {
        RequireAdmin();
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Product not found.");
        await EnsureSkuFreeAsync(r.Sku, id, ct);
        await EnsureCategoryListedAsync(r.Category, ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        Apply(p, r);   // past sales keep their own name/price/GST snapshot, so editing the catalogue is safe
        await db.SaveChangesAsync(ct);
        if (r.BusinessIds is not null) await MapAsync(id, r.BusinessIds, ct);
        await tx.CommitAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(long id, CancellationToken ct)
    {
        RequireAdmin();
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Product not found.");
        p.IsDeleted = true;
        p.IsActive = false;
        await db.SaveChangesAsync(ct);
    }

    public async Task<ProductDto> SetBusinessesAsync(long id, SetProductBusinessesRequest r, CancellationToken ct)
    {
        RequireAdmin();
        if (!await db.Products.AnyAsync(x => x.Id == id, ct)) throw new NotFoundException("Product not found.");
        await using var tx = await db.BeginTransactionAsync(ct);
        await MapAsync(id, r.BusinessIds, ct);
        await tx.CommitAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task<PagedResult<CatalogProductDto>> ListForBusinessAsync(long businessId, ProductListQuery q, CancellationToken ct)
    {
        var (page, size) = Paging.Normalize(q.Page, q.PageSize);
        var query = db.Products.AsNoTracking().Where(p => p.IsActive && p.BusinessMappings.Any(m => m.BusinessId == businessId));
        if (!string.IsNullOrWhiteSpace(q.Category)) query = query.Where(p => p.Category == q.Category);
        query = Sort(Search(query, q.Q), q.Sort);

        var total = await query.CountAsync(ct);
        var items = await query.Skip((page - 1) * size).Take(size).Select(p => new CatalogProductDto(
            p.Id, p.Name, p.Description, p.Sku, p.Category, p.SellingPrice, p.GstRate, p.HsnCode, p.Unit, p.StockQuantity)).ToListAsync(ct);
        return new PagedResult<CatalogProductDto>(items, total, page, size);
    }

    // ------------------------------------------------------------------ member-managed products (one business)
    public async Task<CatalogProductDto> CreateForBusinessAsync(long businessId, MemberSaveProductRequest r, CancellationToken ct)
    {
        await EnsureSkuFreeAsync(r.Sku, null, ct);
        await EnsureCategoryListedAsync(r.Category, ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var p = new Product { CreatedBy = current.UserId!.Value, IsActive = true, PurchasePrice = r.PurchasePrice ?? 0m };
        ApplyMember(p, r);
        db.Products.Add(p);
        await db.SaveChangesAsync(ct);
        db.BusinessProducts.Add(new BusinessProduct { BusinessId = businessId, ProductId = p.Id });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return ToCatalog(p);
    }

    public async Task<CatalogProductDto> UpdateForBusinessAsync(long businessId, long productId, MemberSaveProductRequest r, CancellationToken ct)
    {
        // Only products this business can sell; anything else is "not found" for the member.
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == productId && x.BusinessMappings.Any(m => m.BusinessId == businessId), ct)
                ?? throw new NotFoundException("Product not found.");
        await EnsureSkuFreeAsync(r.Sku, productId, ct);
        await EnsureCategoryListedAsync(r.Category, ct);
        ApplyMember(p, r);   // cost price, active flag and mapping are left as they are
        await db.SaveChangesAsync(ct);
        return ToCatalog(p);
    }

    // ------------------------------------------------------------------ categories
    public async Task<IReadOnlyList<ProductCategoryDto>> ListCategoriesAsync(CancellationToken ct) =>
        await db.ProductCategories.AsNoTracking().OrderBy(c => c.Name).Select(c => new ProductCategoryDto(c.Id, c.Name)).ToListAsync(ct);

    public async Task<ProductCategoryDto> CreateCategoryAsync(SaveProductCategoryRequest r, CancellationToken ct)
    {
        var name = r.Name.Trim();
        var existing = await db.ProductCategories.AsNoTracking().FirstOrDefaultAsync(c => c.Name == name, ct);   // SQL Server compares case-insensitively
        if (existing is not null) return new ProductCategoryDto(existing.Id, existing.Name);
        var c = new ProductCategory { Name = name, CreatedBy = current.UserId!.Value };
        db.ProductCategories.Add(c);
        await db.SaveChangesAsync(ct);
        return new ProductCategoryDto(c.Id, c.Name);
    }

    public async Task DeleteCategoryAsync(long id, CancellationToken ct)
    {
        RequireAdmin();
        var c = await db.ProductCategories.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Category not found.");
        var used = await db.Products.CountAsync(p => p.Category == c.Name, ct);
        if (used > 0) throw new ConflictException($"{used} product(s) still use the category '{c.Name}'. Change them first.");
        db.ProductCategories.Remove(c);
        await db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------------ helpers
    /// <summary>Keeps the category list complete: a category typed on a product (older clients, the API, imports) is added to it.</summary>
    private async Task EnsureCategoryListedAsync(string? category, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(category)) return;
        var name = category.Trim();
        if (await db.ProductCategories.AnyAsync(c => c.Name == name, ct)) return;
        db.ProductCategories.Add(new ProductCategory { Name = name, CreatedBy = current.UserId!.Value });
        await db.SaveChangesAsync(ct);
    }

    private static void ApplyMember(Product p, MemberSaveProductRequest r)
    {
        p.Name = r.Name.Trim(); p.Description = r.Description?.Trim(); p.Sku = r.Sku.Trim();
        p.Category = string.IsNullOrWhiteSpace(r.Category) ? null : r.Category.Trim();
        p.SellingPrice = r.SellingPrice; p.GstRate = r.GstRate;
        p.HsnCode = string.IsNullOrWhiteSpace(r.HsnCode) ? null : r.HsnCode.Trim(); p.Unit = r.Unit.Trim();
        p.StockQuantity = r.StockQuantity;
    }

    private static CatalogProductDto ToCatalog(Product p) =>
        new(p.Id, p.Name, p.Description, p.Sku, p.Category, p.SellingPrice, p.GstRate, p.HsnCode, p.Unit, p.StockQuantity);

    private async Task MapAsync(long productId, IReadOnlyList<long> businessIds, CancellationToken ct)
    {
        var wanted = businessIds.Distinct().ToList();
        var valid = await db.Businesses.Where(b => wanted.Contains(b.Id)).Select(b => b.Id).ToListAsync(ct);
        if (valid.Count != wanted.Count) throw Fail.Validation("businessIds", "One or more selected businesses do not exist.");

        var existing = await db.BusinessProducts.Where(m => m.ProductId == productId).ToListAsync(ct);
        foreach (var bid in wanted.Where(w => existing.All(e => e.BusinessId != w)))
            db.BusinessProducts.Add(new BusinessProduct { BusinessId = bid, ProductId = productId });
        db.BusinessProducts.RemoveRange(existing.Where(e => !wanted.Contains(e.BusinessId)));
        await db.SaveChangesAsync(ct);
    }

    private async Task EnsureSkuFreeAsync(string sku, long? exceptId, CancellationToken ct)
    {
        var s = sku.Trim();
        if (await db.Products.AnyAsync(p => p.Sku == s && p.Id != exceptId, ct))
            throw new ConflictException("A product with this SKU already exists.");
    }

    private static void Apply(Product p, SaveProductRequest r)
    {
        p.Name = r.Name.Trim(); p.Description = r.Description?.Trim(); p.Sku = r.Sku.Trim();
        p.Category = string.IsNullOrWhiteSpace(r.Category) ? null : r.Category.Trim();
        p.SellingPrice = r.SellingPrice; p.PurchasePrice = r.PurchasePrice; p.GstRate = r.GstRate;
        p.HsnCode = string.IsNullOrWhiteSpace(r.HsnCode) ? null : r.HsnCode.Trim(); p.Unit = r.Unit.Trim(); p.IsActive = r.IsActive;
        p.StockQuantity = r.StockQuantity;
    }

    private static IQueryable<Product> Search(IQueryable<Product> q, string? term)
    {
        if (string.IsNullOrWhiteSpace(term)) return q;
        var t = term.Trim();
        return q.Where(p => p.Name.Contains(t) || p.Sku.Contains(t) || (p.Category != null && p.Category.Contains(t)));
    }

    private static IQueryable<Product> Sort(IQueryable<Product> q, string? sort) => sort?.ToLowerInvariant() switch
    {
        "-name" => q.OrderByDescending(p => p.Name),
        "sku" => q.OrderBy(p => p.Sku),
        "price" => q.OrderBy(p => p.SellingPrice).ThenBy(p => p.Id),
        "-price" => q.OrderByDescending(p => p.SellingPrice).ThenBy(p => p.Id),
        _ => q.OrderBy(p => p.Name).ThenBy(p => p.Id)
    };
}
