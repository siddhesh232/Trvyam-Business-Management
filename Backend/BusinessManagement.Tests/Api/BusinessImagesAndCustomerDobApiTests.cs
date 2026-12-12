using System.Net;
using System.Net.Http.Json;
using BusinessManagement.Application.Businesses;
using BusinessManagement.Application.Customers;
using BusinessManagement.Tests.Database;
using FluentAssertions;

namespace BusinessManagement.Tests.Api;

/// <summary>Business logo/signature images, business phone/email, customer date of birth.</summary>
[Collection("Api")]
public sealed class BusinessImagesAndCustomerDobApiTests(ApiFixture fx)
{
    private readonly TestApi _api = new(fx);
    private const string TinyPng = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR4nGM4ISf3HxkzkC4AAEG4IDH7NXtmAAAAAElFTkSuQmCC";

    [SqlFact]
    public async Task Admin_uploads_replaces_and_removes_logo_and_signature_members_can_only_read()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var url = $"/api/v1/businesses/{biz.Id}/images";

        (await admin.GetAsync($"{url}/logo")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await admin.PutAsJsonAsync($"{url}/logo", new { contentType = "image/png", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await admin.PutAsJsonAsync($"{url}/signature", new { contentType = "image/png", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await admin.PutAsJsonAsync($"{url}/logo", new { contentType = "image/png", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.NoContent, "replacing is allowed");

        var detail = await TestApi.Ok<BusinessDetailDto>(await admin.GetAsync($"/api/v1/businesses/{biz.Id}"));
        detail.HasLogo.Should().BeTrue();
        detail.HasSignature.Should().BeTrue();

        var (member, _) = await _api.AddMemberAsync(admin, biz.Id, "CanViewCustomers");
        var res = await member.GetAsync($"{url}/logo");
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        res.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
        (await res.Content.ReadAsByteArrayAsync()).Should().Equal(Convert.FromBase64String(TinyPng));
        (await member.PutAsJsonAsync($"{url}/logo", new { contentType = "image/png", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        (await admin.PutAsJsonAsync($"{url}/logo", new { contentType = "image/gif", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await admin.PutAsJsonAsync($"{url}/logo", new { contentType = "image/jpeg", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.BadRequest, "PNG bytes are not a JPEG");
        (await admin.PutAsJsonAsync($"{url}/logo", new { contentType = "image/png", base64 = Convert.ToBase64String(new byte[1100 * 1024]) })).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await admin.PutAsJsonAsync($"{url}/stamp", new { contentType = "image/png", base64 = TinyPng })).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await admin.DeleteAsync($"{url}/signature")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await TestApi.Ok<BusinessDetailDto>(await admin.GetAsync($"/api/v1/businesses/{biz.Id}"))).HasSignature.Should().BeFalse();
    }

    [SqlFact]
    public async Task Business_phone_and_email_are_saved_and_validated()
    {
        var admin = await _api.AdminAsync();
        var owner = await _api.NewUserAsync(admin);
        var created = await TestApi.Ok<BusinessDetailDto>(await admin.PostAsJsonAsync("/api/v1/businesses",
            new { name = "Biz " + TestApi.Tag(), memberIds = new[] { owner.Id }, phone = "9876543210", email = "shop@example.com" }), HttpStatusCode.Created);
        created.Phone.Should().Be("9876543210");
        created.Email.Should().Be("shop@example.com");

        (await admin.PostAsJsonAsync("/api/v1/businesses",
            new { name = "Biz " + TestApi.Tag(), memberIds = new[] { owner.Id }, email = "not-an-email" })).StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [SqlFact]
    public async Task Customer_date_of_birth_is_saved_and_must_be_in_the_past()
    {
        var admin = await _api.AdminAsync();
        var biz = await _api.NewBusinessAsync(admin);
        var mobile = "9" + Random.Shared.Next(100_000_000, 999_999_999);
        var url = $"/api/v1/businesses/{biz.Id}/customers/resolve";

        (await admin.PostAsJsonAsync(url, new { mobile, name = "Asha", dateOfBirth = "2999-01-01" })).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var res = await TestApi.Ok<ResolveCustomerResponse>(await admin.PostAsJsonAsync(url, new { mobile, name = "Asha", dateOfBirth = "1990-05-17" }));
        res.Customer.DateOfBirth.Should().Be(new DateOnly(1990, 5, 17));

        var updated = await TestApi.Ok<CustomerDto>(await admin.PutAsJsonAsync($"/api/v1/customers/{res.Customer.Id}", new { name = "Asha", dateOfBirth = "1991-06-18" }));
        updated.DateOfBirth.Should().Be(new DateOnly(1991, 6, 18));
    }
}
