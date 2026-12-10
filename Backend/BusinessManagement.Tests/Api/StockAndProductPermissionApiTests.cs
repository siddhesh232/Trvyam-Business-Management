using System.Net;
using System.Net.Http.Json;
using BusinessManagement.Application.Common;
using BusinessManagement.Application.Products;
using BusinessManagement.Application.Returns;
using BusinessManagement.Application.Sales;
using BusinessManagement.Tests.Database;
using FluentAssertions;

namespace BusinessManagement.Tests.Api;

/// <summary>Stock goes down with sales and back up with edits, deletes and returns; members with AddProducts /
/// EditProducts manage their business's products; categories are one shared list.</summary>
[Collection("Api")]
public sealed class StockAndProductPermissionApiTests(ApiFixture fx)
{
    private readonly TestApi _api = new(fx);
    private static string Today() => DateOnly.FromDateTime(DateTime.UtcNow).ToString("yyyy-MM-dd");
    private static object Sale(long customerId, params object[] items) => new { customerId, orderDate = Today(), items, orderDiscount = 0 };
    private static object Item(long productId, decimal qty) => new { productId, quantity = qty, itemDiscount = 0 };

    private async Task<ProductDto> StockedProductAsync(HttpClient admin, long businessId, decimal? stock, string category = "General")
    {
        var sku = "SKU-" + TestApi.Tag();
        return await TestApi.Ok<ProductDto>(await admin.PostAsJsonAsync("/api/v1/products", new
        {
            name = "Mushroom " + sku, sku, category, sellingPrice = 40m, purchasePrice = 25m, gstRate = 5m, unit = "kg",
            isActive = true, businessIds = new[] { businessId }, stockQuantity = stock
        }), HttpStatusCode.Created);
    }

    private static async Task<decimal?> StockAsync(HttpClient admin, long productId) =>
        (await TestApi.Ok<ProductDto>(await admin.GetAsync($"/api/v1/products/{productId}"))).StockQuantity;

    [SqlFact]
    public async Task Sales_take_stock_out_and_edits_deletes_and_returns_put_it_back()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var p = await StockedProductAsync(admin, biz.Id, 100m);
        var customer = await _api.NewCustomerAsync(admin, biz.Id);
        var url = $"/api/v1/businesses/{biz.Id}/sales";

        var sale = await TestApi.Ok<SalesOrderDto>(await admin.PostAsJsonAsync(url, Sale(customer.Id, Item(p.Id, 10m))), HttpStatusCode.Created);
        (await StockAsync(admin, p.Id)).Should().Be(90m);

        await TestApi.Ok<SalesOrderDto>(await admin.PutAsJsonAsync($"{url}/{sale.Id}", new { orderDate = Today(), items = new[] { Item(p.Id, 15m) }, orderDiscount = 0 }));
        (await StockAsync(admin, p.Id)).Should().Be(85m, "editing 10 -> 15 takes 5 more");

        (await admin.DeleteAsync($"{url}/{sale.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await StockAsync(admin, p.Id)).Should().Be(100m, "a deleted sale returns its units");

        var second = await TestApi.Ok<SalesOrderDto>(await admin.PostAsJsonAsync(url, Sale(customer.Id, Item(p.Id, 4m))), HttpStatusCode.Created);
        await TestApi.Ok<SalesReturnDto>(await admin.PostAsJsonAsync($"{url}/{second.Id}/returns", new
        { returnDate = Today(), reason = "Spoilt", items = new[] { new { salesOrderItemId = second.Items[0].Id, quantity = 1m } } }), HttpStatusCode.Created);
        (await StockAsync(admin, p.Id)).Should().Be(97m, "100 - 4 sold + 1 returned");
    }

    [SqlFact]
    public async Task A_sale_cannot_take_more_than_is_in_stock_but_untracked_products_are_never_blocked()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var tracked = await StockedProductAsync(admin, biz.Id, 5m);
        var untracked = await StockedProductAsync(admin, biz.Id, null);
        var customer = await _api.NewCustomerAsync(admin, biz.Id);
        var url = $"/api/v1/businesses/{biz.Id}/sales";

        var res = await admin.PostAsJsonAsync(url, Sale(customer.Id, Item(tracked.Id, 6m)));
        res.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await res.Content.ReadAsStringAsync()).Should().Contain("Not enough stock");
        (await StockAsync(admin, tracked.Id)).Should().Be(5m, "a refused sale changes nothing");

        await TestApi.Ok<SalesOrderDto>(await admin.PostAsJsonAsync(url, Sale(customer.Id, Item(untracked.Id, 1000m))), HttpStatusCode.Created);
        (await StockAsync(admin, untracked.Id)).Should().BeNull();
    }

    [SqlFact]
    public async Task Members_with_AddProducts_and_EditProducts_manage_only_their_business_products()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var other = await _api.NewBusinessAsync(admin);
        var foreign = await StockedProductAsync(admin, other.Id, 1m);
        var (adder, _) = await _api.AddMemberAsync(admin, biz.Id, "CanAddProducts");
        var (editor, _) = await _api.AddMemberAsync(admin, biz.Id, "CanEditProducts");
        var (viewer, _) = await _api.AddMemberAsync(admin, biz.Id, "CanViewProducts");
        var baseUrl = $"/api/v1/businesses/{biz.Id}";
        var sku = "MEM-" + TestApi.Tag();
        object Body(decimal price, decimal? stock) => new
        { name = "Oyster mushroom", sku, category = "Vegetables " + sku, sellingPrice = price, gstRate = 5m, unit = "kg", stockQuantity = stock, purchasePrice = 30m };

        (await viewer.PostAsJsonAsync($"{baseUrl}/products", Body(50m, 10m))).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        var created = await TestApi.Ok<CatalogProductDto>(await adder.PostAsJsonAsync($"{baseUrl}/products", Body(50m, 10m)), HttpStatusCode.Created);
        created.StockQuantity.Should().Be(10m);

        var full = await TestApi.Ok<ProductDto>(await admin.GetAsync($"/api/v1/products/{created.Id}"));
        full.BusinessIds.Should().Equal(biz.Id);
        full.PurchasePrice.Should().Be(30m);

        (await adder.PutAsJsonAsync($"{baseUrl}/products/{created.Id}", Body(55m, 10m))).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        var edited = await TestApi.Ok<CatalogProductDto>(await editor.PutAsJsonAsync($"{baseUrl}/products/{created.Id}", Body(55m, 20m)));
        edited.SellingPrice.Should().Be(55m);
        (await TestApi.Ok<ProductDto>(await admin.GetAsync($"/api/v1/products/{created.Id}"))).PurchasePrice.Should().Be(30m, "members never change the cost price");

        (await editor.PutAsJsonAsync($"{baseUrl}/products/{foreign.Id}", Body(1m, 1m))).StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Both may list the catalogue (they need it to find what to edit); the typed category joined the shared list.
        (await TestApi.Ok<PagedResult<CatalogProductDto>>(await editor.GetAsync($"{baseUrl}/products"))).Items.Should().Contain(p => p.Id == created.Id);
        (await TestApi.Ok<List<ProductCategoryDto>>(await viewer.GetAsync("/api/v1/categories"))).Should().Contain(c => c.Name == "Vegetables " + sku);
    }

    [SqlFact]
    public async Task Categories_are_added_once_and_removed_only_when_unused()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var name = "Cat " + TestApi.Tag();
        var c1 = await TestApi.Ok<ProductCategoryDto>(await admin.PostAsJsonAsync("/api/v1/categories", new { name }));
        var c2 = await TestApi.Ok<ProductCategoryDto>(await admin.PostAsJsonAsync("/api/v1/categories", new { name = " " + name.ToUpperInvariant() + " " }));
        c2.Id.Should().Be(c1.Id, "same name, any case, is the same category");

        var (member, _) = await _api.AddMemberAsync(admin, biz.Id, "CanViewProducts");
        (await member.PostAsJsonAsync("/api/v1/categories", new { name = "x" })).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await member.PostAsJsonAsync($"/api/v1/businesses/{biz.Id}/categories", new { name = "x" })).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        await StockedProductAsync(admin, biz.Id, null, name);
        (await admin.DeleteAsync($"/api/v1/categories/{c1.Id}")).StatusCode.Should().Be(HttpStatusCode.Conflict);

        var unused = await TestApi.Ok<ProductCategoryDto>(await admin.PostAsJsonAsync("/api/v1/categories", new { name = "Unused " + TestApi.Tag() }));
        (await admin.DeleteAsync($"/api/v1/categories/{unused.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
    }
}
