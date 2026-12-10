using BusinessManagement.Application.Abstractions;
using BusinessManagement.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace BusinessManagement.Application.Products;

/// <summary>
/// Moves product stock when sales and returns change. Only products with a tracked stock (StockQuantity not null) move;
/// a sale that would take more than is in stock is refused. Changes are staged on tracked entities, so they are saved
/// (and audited) with the caller's SaveChanges, and the product's RowVersion guards against two sales racing.
/// </summary>
public static class StockKeeper
{
    /// <param name="deltas">Product id -> change in units (negative takes stock out, positive puts it back).</param>
    public static async Task ApplyAsync(IAppDbContext db, IReadOnlyDictionary<long, decimal> deltas, CancellationToken ct)
    {
        var ids = deltas.Where(d => d.Value != 0).Select(d => d.Key).ToList();
        if (ids.Count == 0) return;

        // IgnoreQueryFilters: a product deleted after it was sold still gets its stock back on a return.
        var products = await db.Products.IgnoreQueryFilters().Where(p => ids.Contains(p.Id) && p.StockQuantity != null).ToListAsync(ct);
        foreach (var p in products)
        {
            var next = p.StockQuantity!.Value + deltas[p.Id];
            if (next < 0)
                throw Fail.Validation("items", $"Not enough stock for '{p.Name}': only {Format(p.StockQuantity.Value)} {p.Unit} left.");
            p.StockQuantity = next;
        }
    }

    /// <summary>Sums quantities per product (a product can appear on several lines).</summary>
    public static Dictionary<long, decimal> Sum(IEnumerable<(long ProductId, decimal Quantity)> lines, decimal sign) =>
        lines.GroupBy(l => l.ProductId).ToDictionary(g => g.Key, g => sign * g.Sum(l => l.Quantity));

    /// <summary>Adds b into a (both product id -> delta).</summary>
    public static Dictionary<long, decimal> Merge(Dictionary<long, decimal> a, Dictionary<long, decimal> b)
    {
        var r = new Dictionary<long, decimal>(a);
        foreach (var (k, v) in b) r[k] = r.GetValueOrDefault(k) + v;
        return r;
    }

    private static string Format(decimal q) => q.ToString("0.###", System.Globalization.CultureInfo.InvariantCulture);
}
