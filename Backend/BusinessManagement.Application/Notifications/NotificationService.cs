using BusinessManagement.Application.Abstractions;
using BusinessManagement.Application.Authorization;
using BusinessManagement.Domain.Enums;
using BusinessManagement.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace BusinessManagement.Application.Notifications;

public sealed record LowStockDto(long ProductId, string ProductName, decimal StockQuantity, string Unit, long BusinessId);

/// <param name="Since">The last payment date, or the sale date when nothing has been paid.</param>
public sealed record PaymentDueDto(long BusinessId, string BusinessName, long SaleId, string CustomerName, decimal Outstanding, DateOnly Since, int Days);

public sealed record NotificationsDto(IReadOnlyList<LowStockDto> LowStock, IReadOnlyList<PaymentDueDto> PaymentsDue);

public interface INotificationService
{
    Task<NotificationsDto> GetAsync(CancellationToken ct);
}

/// <summary>Reminders worked out from current data each time (nothing is stored): tracked stock below 10, and sales with
/// money outstanding and no payment for 30 days.</summary>
public sealed class NotificationService(IAppDbContext db, IBusinessAccessService access, ICurrentUser current, TimeProvider clock) : INotificationService
{
    public const decimal LowStockBelow = 10m;
    public const int PaymentDueAfterDays = 30;

    public async Task<NotificationsDto> GetAsync(CancellationToken ct)
    {
        var uid = current.UserId ?? throw new UnauthorizedException();
        var isAdmin = current.Role == UserRole.Admin;
        var businesses = await db.Businesses.AsNoTracking()
            .Where(b => b.IsActive && (isAdmin || b.Members.Any(m => m.UserId == uid && m.IsActive)))
            .Select(b => new { b.Id, b.Name }).ToListAsync(ct);

        var stockIds = new List<long>();
        var salesIds = new List<long>();
        foreach (var b in businesses)
        {
            var a = await access.RequireAsync(b.Id, null, ct);
            if (a.Can(Permission.AddProducts) || a.Can(Permission.EditProducts)) stockIds.Add(b.Id);
            if (a.Can(Permission.ViewSales)) salesIds.Add(b.Id);
        }

        var low = await db.Products.AsNoTracking()
            .Where(p => p.IsActive && p.StockQuantity != null && p.StockQuantity < LowStockBelow
                        && p.BusinessMappings.Any(m => stockIds.Contains(m.BusinessId)))
            .OrderBy(p => p.StockQuantity).ThenBy(p => p.Name)
            .Select(p => new LowStockDto(p.Id, p.Name, p.StockQuantity!.Value, p.Unit,
                p.BusinessMappings.Where(m => stockIds.Contains(m.BusinessId)).Select(m => m.BusinessId).First()))
            .ToListAsync(ct);

        var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime.AddHours(5.5));   // India date
        var cutoff = today.AddDays(-PaymentDueAfterDays);
        var rows = await (
            from so in db.SalesOrders.AsNoTracking()
            where salesIds.Contains(so.BusinessId) && so.Status == SalesOrderStatus.Active && so.OrderDate <= cutoff
            join ps in db.SalesOrderPaymentSummaries on so.Id equals ps.SalesOrderId
            where ps.Outstanding > 0
            join c in db.Customers.IgnoreQueryFilters() on so.CustomerId equals c.Id
            select new
            {
                so.BusinessId, so.Id, so.OrderDate, CustomerName = c.Name, ps.Outstanding,
                LastPaid = db.Payments.Where(p => p.SalesOrderId == so.Id && p.Status == PaymentRecordStatus.Valid)
                    .Max(p => (DateOnly?)p.PaymentDate)
            }).ToListAsync(ct);

        var names = businesses.ToDictionary(b => b.Id, b => b.Name);
        var due = rows.Select(r => (Row: r, Since: r.LastPaid ?? r.OrderDate))
            .Where(x => x.Since <= cutoff)
            .OrderBy(x => x.Since).ThenBy(x => x.Row.Id)
            .Select(x => new PaymentDueDto(x.Row.BusinessId, names[x.Row.BusinessId], x.Row.Id, x.Row.CustomerName,
                x.Row.Outstanding, x.Since, today.DayNumber - x.Since.DayNumber))
            .ToList();

        return new NotificationsDto(low, due);
    }
}
