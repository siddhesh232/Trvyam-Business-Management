using System.Net;
using System.Net.Http.Json;
using BusinessManagement.Application.Invoices;
using BusinessManagement.Application.Notifications;
using BusinessManagement.Application.Sales;
using BusinessManagement.Tests.Database;
using FluentAssertions;

namespace BusinessManagement.Tests.Api;

[Collection("Api")]
public sealed class NonGstAndNotificationApiTests(ApiFixture fx)
{
    private readonly TestApi _api = new(fx);

    [SqlFact]
    public async Task Non_gst_sale_gets_a_bill_and_an_old_unpaid_sale_is_reminded()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var product = await _api.NewProductAsync(admin, biz.Id, 500m, 18m);
        var customer = await _api.NewCustomerAsync(admin, biz.Id);
        var sale = await TestApi.Ok<SalesOrderDto>(await admin.PostAsJsonAsync($"/api/v1/businesses/{biz.Id}/sales", new
        {
            customerId = customer.Id, orderDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-40).ToString("yyyy-MM-dd"),
            items = new[] { new { productId = product.Id, quantity = 2, itemDiscount = 0 } }, orderDiscount = 0, withoutGst = true
        }), HttpStatusCode.Created);
        (sale.GstAmount, sale.FinalAmount).Should().Be((0m, 1000m));

        // No GSTIN on the business, yet a plain bill can be issued.
        var bill = await TestApi.Ok<InvoiceDto>(await admin.PostAsync($"/api/v1/businesses/{biz.Id}/sales/{sale.Id}/invoice", null), HttpStatusCode.Created);
        bill.DocType.Should().Be("Bill");
        bill.InvoiceNumber.Should().StartWith("BILL/");
        (await admin.GetAsync($"/api/v1/businesses/{biz.Id}/invoices/{bill.Id}/pdf")).StatusCode.Should().Be(HttpStatusCode.OK);

        var n = await TestApi.Ok<NotificationsDto>(await admin.GetAsync("/api/v1/notifications"));
        n.PaymentsDue.Should().Contain(d => d.SaleId == sale.Id && d.Outstanding == 1000m && d.Days >= 39);
    }
}
