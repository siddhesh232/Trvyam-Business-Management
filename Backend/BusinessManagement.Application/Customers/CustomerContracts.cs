using BusinessManagement.Application.Common;

namespace BusinessManagement.Application.Customers;

public sealed record CustomerListQuery(string? Q = null, int Page = 1, int PageSize = 20, string? Sort = null);

/// <param name="BusinessIds">Business tags VISIBLE to the caller: Admin sees all; members see only their own businesses.</param>
public sealed record CustomerDto(long Id, string Mobile, string Name, string? Address, string? StateCode, string? Gstin,
    DateTime CreatedAt, IReadOnlyList<long> BusinessIds, DateOnly? DateOfBirth = null);

/// <summary>Find-or-create by mobile number, and tag the current business (FRD s.6).</summary>
public sealed record ResolveCustomerRequest(string Mobile, string? Name, string? Address, string? StateCode, string? Gstin, DateOnly? DateOfBirth = null);

public sealed record ResolveCustomerResponse(CustomerDto Customer, bool Created, bool NewlyLinked);

public sealed record UpdateCustomerRequest(string Name, string? Address, string? StateCode, string? Gstin, DateOnly? DateOfBirth = null);

public interface ICustomerService
{
    /// <summary>Read-only lookup by mobile; never creates or tags. Needs ViewCustomers, AddCustomers or AddSales.</summary>
    Task<CustomerDto?> LookupAsync(long businessId, string mobile, CancellationToken ct);
    Task<ResolveCustomerResponse> ResolveAsync(long businessId, ResolveCustomerRequest request, CancellationToken ct);
    Task<PagedResult<CustomerDto>> ListForBusinessAsync(long businessId, CustomerListQuery query, CancellationToken ct);
    /// <summary>Customer picker for a member who may add sales but not browse customers: needs AddSales, a search term of
    /// at least 2 characters, returns only customers tagged to this business, and caps the page size.</summary>
    Task<PagedResult<CustomerDto>> LookupForSaleAsync(long businessId, CustomerListQuery query, CancellationToken ct);
    Task<CustomerDto> UpdateInBusinessAsync(long businessId, long customerId, UpdateCustomerRequest request, CancellationToken ct);
    Task<PagedResult<CustomerDto>> ListAllAsync(CustomerListQuery query, CancellationToken ct);
    Task<CustomerDto> GetAsync(long customerId, CancellationToken ct);
    Task<CustomerDto> UpdateAsync(long customerId, UpdateCustomerRequest request, CancellationToken ct);
}
