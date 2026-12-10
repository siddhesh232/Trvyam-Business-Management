using BusinessManagement.Application.Common;

namespace BusinessManagement.Application.Products;

public sealed record ProductListQuery(string? Q = null, string? Category = null, bool? IsActive = null, int Page = 1, int PageSize = 20, string? Sort = null);

/// <summary>Full record, Admin only (includes purchase/cost price and business mapping).</summary>
public sealed record ProductDto(long Id, string Name, string? Description, string Sku, string? Category, decimal SellingPrice,
    decimal PurchasePrice, decimal GstRate, string? HsnCode, string Unit, bool IsActive, IReadOnlyList<long> BusinessIds,
    decimal? StockQuantity = null);

/// <summary>What a member sees when picking products for a sale: no cost price, no mapping.</summary>
public sealed record CatalogProductDto(long Id, string Name, string? Description, string Sku, string? Category,
    decimal SellingPrice, decimal GstRate, string? HsnCode, string Unit, decimal? StockQuantity = null);

public sealed record SaveProductRequest(string Name, string? Description, string Sku, string? Category, decimal SellingPrice,
    decimal PurchasePrice, decimal GstRate, string? HsnCode, string Unit, bool IsActive, IReadOnlyList<long>? BusinessIds,
    decimal? StockQuantity = null);

/// <summary>A member adding or editing a product of ONE business (AddProducts / EditProducts). The product is mapped to
/// that business only. PurchasePrice is used when adding (cost price is never shown back to members) and ignored on edit,
/// as are the active flag and the business mapping, which stay with the Admin. StockQuantity null = not tracked.</summary>
public sealed record MemberSaveProductRequest(string Name, string? Description, string Sku, string? Category, decimal SellingPrice,
    decimal GstRate, string? HsnCode, string Unit, decimal? StockQuantity, decimal? PurchasePrice = null);

public sealed record ProductCategoryDto(long Id, string Name);
public sealed record SaveProductCategoryRequest(string Name);

public sealed record SetProductBusinessesRequest(IReadOnlyList<long> BusinessIds);

public interface IProductService
{
    Task<PagedResult<ProductDto>> ListAsync(ProductListQuery query, CancellationToken ct);
    Task<ProductDto> GetAsync(long id, CancellationToken ct);
    Task<ProductDto> CreateAsync(SaveProductRequest request, CancellationToken ct);
    Task<ProductDto> UpdateAsync(long id, SaveProductRequest request, CancellationToken ct);
    Task DeleteAsync(long id, CancellationToken ct);
    Task<ProductDto> SetBusinessesAsync(long id, SetProductBusinessesRequest request, CancellationToken ct);
    /// <summary>Active products mapped to the business. Caller must hold ViewProducts (checked by the controller filter).</summary>
    Task<PagedResult<CatalogProductDto>> ListForBusinessAsync(long businessId, ProductListQuery query, CancellationToken ct);
    /// <summary>Member adds a product to one business. Caller must hold AddProducts there (checked by the controller filter).</summary>
    Task<CatalogProductDto> CreateForBusinessAsync(long businessId, MemberSaveProductRequest request, CancellationToken ct);
    /// <summary>Member edits a product mapped to the business. Caller must hold EditProducts there.</summary>
    Task<CatalogProductDto> UpdateForBusinessAsync(long businessId, long productId, MemberSaveProductRequest request, CancellationToken ct);

    Task<IReadOnlyList<ProductCategoryDto>> ListCategoriesAsync(CancellationToken ct);
    /// <summary>Adds a category, or returns the existing one with the same name (case-insensitive). Authorisation is the caller's job.</summary>
    Task<ProductCategoryDto> CreateCategoryAsync(SaveProductCategoryRequest request, CancellationToken ct);
    /// <summary>Admin only. Refused while any product still uses the category.</summary>
    Task DeleteCategoryAsync(long id, CancellationToken ct);
}
