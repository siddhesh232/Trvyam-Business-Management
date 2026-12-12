using System.Globalization;
using BusinessManagement.Application.Invoices;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace BusinessManagement.Infrastructure.Pdf;

/// <summary>
/// Renders the frozen invoice snapshot as an A4 portrait PDF in the Trvyam template: a bordered header with the
/// business logo, bill-to block, item table, amount in words with totals/received/balance, an HSN-wise tax summary,
/// and terms with the authorised signatory's signature. Uses QuestPDF under its Community licence
/// (free for organisations below US$1M annual revenue - confirm this applies to you before production use).
/// </summary>
public sealed class QuestPdfInvoiceGenerator : IInvoicePdfGenerator
{
    private static readonly CultureInfo Inr = new("en-IN");
    private const float Line = 0.8f;
    static QuestPdfInvoiceGenerator() => QuestPDF.Settings.License = LicenseType.Community;

    private static string Money(decimal v) => "₹ " + v.ToString("N2", Inr);
    private static string Qty(decimal v) => v.ToString("0.###", Inr);
    private static string Rate(decimal v) => v.ToString("0.##", Inr) + "%";

    public byte[] Generate(InvoiceSnapshot inv, bool cancelled, InvoicePrintExtras? extras = null)
    {
        var x = extras ?? new InvoicePrintExtras(null, null, null);
        var title = inv.DocTitle.Equals("TAX INVOICE", StringComparison.OrdinalIgnoreCase) ? "Tax Invoice"
            : CultureInfo.InvariantCulture.TextInfo.ToTitleCase(inv.DocTitle.ToLowerInvariant());
        var plain = inv.DocTitle.Equals("BILL", StringComparison.OrdinalIgnoreCase);   // non-GST bill: no GST columns or tax summary
        var hasDiscount = inv.Lines.Any(l => l.Discount != 0);
        var lineTotal = inv.Lines.Sum(l => l.Total);
        var gstTotal = inv.Cgst + inv.Sgst + inv.Igst;

        return Document.Create(doc => doc.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(28);
            page.DefaultTextStyle(t => t.FontSize(8.5f));

            page.Content().Column(col =>
            {
                col.Item().AlignCenter().PaddingBottom(3).Text(title).FontSize(12).SemiBold();
                if (cancelled) col.Item().AlignCenter().PaddingBottom(3).Text("*** CANCELLED ***").Bold().FontColor(Colors.Red.Medium);

                col.Item().Border(Line).BorderColor(Colors.Grey.Darken1).Column(box =>
                {
                    // ---- header: seller | invoice no / date / place of supply
                    box.Item().Row(row =>
                    {
                        row.RelativeItem(1).BorderRight(Line).BorderColor(Colors.Grey.Darken1).Padding(6).Row(seller =>
                        {
                            if (x.Logo is { Length: > 0 })
                                seller.ConstantItem(64).Height(64).AlignMiddle().AlignCenter().Image(x.Logo).FitArea();
                            seller.RelativeItem().PaddingLeft(x.Logo is { Length: > 0 } ? 8 : 0).Column(c =>
                            {
                                c.Item().Text(inv.Seller.Name).FontSize(13).SemiBold();
                                if (!string.IsNullOrWhiteSpace(inv.Seller.Address)) c.Item().Text(inv.Seller.Address);
                                if (!string.IsNullOrWhiteSpace(inv.Seller.Mobile)) c.Item().Text($"Phone no.: {inv.Seller.Mobile}");
                                if (!string.IsNullOrWhiteSpace(inv.Seller.Email)) c.Item().Text($"Email: {inv.Seller.Email}");
                                if (!string.IsNullOrWhiteSpace(inv.Seller.Gstin)) c.Item().Text($"GSTIN: {inv.Seller.Gstin}");
                                if (!string.IsNullOrWhiteSpace(inv.Seller.StateCode)) c.Item().Text($"State: {IndianStates.Label(inv.Seller.StateCode)}");
                            });
                        });
                        row.RelativeItem(1).Column(meta =>
                        {
                            meta.Item().BorderBottom(Line).BorderColor(Colors.Grey.Darken1).Row(r =>
                            {
                                r.RelativeItem().BorderRight(Line).BorderColor(Colors.Grey.Darken1).Padding(4).Element(c => Labelled(c, plain ? "Bill No." : "Invoice No.", inv.InvoiceNumber));
                                r.RelativeItem().Padding(4).Element(c => Labelled(c, "Date", inv.InvoiceDate.ToString("dd-MM-yyyy", CultureInfo.InvariantCulture)));
                            });
                            if (!plain) meta.Item().BorderBottom(Line).BorderColor(Colors.Grey.Darken1).Row(r =>
                            {
                                r.RelativeItem().BorderRight(Line).BorderColor(Colors.Grey.Darken1).Padding(4)
                                    .Element(c => Labelled(c, "Place of Supply", IndianStates.Label(inv.PlaceOfSupplyState)));
                                r.RelativeItem().Padding(4).Element(c => Labelled(c, "Supply type", inv.IsInterState ? "Inter-state (IGST)" : "Intra-state (CGST + SGST)"));
                            });
                            if (!string.IsNullOrWhiteSpace(inv.OriginalInvoiceNumber))
                                meta.Item().Padding(4).Element(c => Labelled(c, "Against invoice", inv.OriginalInvoiceNumber!));
                        });
                    });

                    // ---- bill to
                    box.Item().BorderTop(Line).BorderColor(Colors.Grey.Darken1).Padding(6).Column(c =>
                    {
                        c.Spacing(1);
                        c.Item().Text("Bill To").SemiBold();
                        c.Item().Text(inv.Buyer.Name).SemiBold();
                        if (!string.IsNullOrWhiteSpace(inv.Buyer.Address)) c.Item().Text(inv.Buyer.Address);
                        if (!string.IsNullOrWhiteSpace(inv.Buyer.Mobile)) c.Item().Text($"Contact No.: {inv.Buyer.Mobile}");
                        if (!string.IsNullOrWhiteSpace(inv.Buyer.Gstin)) c.Item().Text($"GSTIN Number: {inv.Buyer.Gstin}");
                        if (!string.IsNullOrWhiteSpace(inv.Buyer.StateCode)) c.Item().Text($"State: {IndianStates.Label(inv.Buyer.StateCode)}");
                    });

                    // ---- items
                    box.Item().BorderTop(Line).BorderColor(Colors.Grey.Darken1).Table(table =>
                    {
                        table.ColumnsDefinition(c =>
                        {
                            c.ConstantColumn(18); c.RelativeColumn(3.2f); c.RelativeColumn(1.1f); c.RelativeColumn(0.9f); c.RelativeColumn(0.7f);
                            c.RelativeColumn(1.2f);
                            if (hasDiscount) c.RelativeColumn(1f);
                            if (!plain) c.RelativeColumn(1.6f);
                            c.RelativeColumn(1.4f);
                        });
                        table.Header(h =>
                        {
                            h.Cell().Element(Head).Text("#");
                            h.Cell().Element(Head).Text("Item Name");
                            h.Cell().Element(Head).Text("HSN/ SAC");
                            h.Cell().Element(Head).AlignRight().Text("Quantity");
                            h.Cell().Element(Head).AlignRight().Text("Unit");
                            h.Cell().Element(Head).AlignRight().Text("Price/ Unit");
                            if (hasDiscount) h.Cell().Element(Head).AlignRight().Text("Discount");
                            if (!plain) h.Cell().Element(Head).AlignRight().Text("GST");
                            h.Cell().Element(Head).AlignRight().Text("Amount");
                        });
                        foreach (var l in inv.Lines)
                        {
                            table.Cell().Element(Body).Text(l.No.ToString(CultureInfo.InvariantCulture));
                            table.Cell().Element(Body).Text(l.Description);
                            table.Cell().Element(Body).Text(l.Hsn ?? "");
                            table.Cell().Element(Body).AlignRight().Text(Qty(l.Quantity));
                            table.Cell().Element(Body).AlignRight().Text(l.Unit);
                            table.Cell().Element(Body).AlignRight().Text(Money(l.UnitPrice));
                            if (hasDiscount) table.Cell().Element(Body).AlignRight().Text(Money(l.Discount));
                            if (!plain) table.Cell().Element(Body).AlignRight().Text($"{Money(l.Cgst + l.Sgst + l.Igst)} ({Rate(l.GstRate)})");
                            table.Cell().Element(Body).AlignRight().Text(Money(l.Total));
                        }
                        table.Cell().Element(Body).Text("");
                        table.Cell().Element(Body).Text("Total").SemiBold();
                        table.Cell().Element(Body).Text("");
                        table.Cell().Element(Body).AlignRight().Text(Qty(inv.Lines.Sum(l => l.Quantity))).SemiBold();
                        table.Cell().Element(Body).Text("");
                        table.Cell().Element(Body).Text("");
                        if (hasDiscount) table.Cell().Element(Body).AlignRight().Text(Money(inv.Lines.Sum(l => l.Discount))).SemiBold();
                        if (!plain) table.Cell().Element(Body).AlignRight().Text(Money(gstTotal)).SemiBold();
                        table.Cell().Element(Body).AlignRight().Text(Money(lineTotal)).SemiBold();
                    });

                    // ---- amount in words | amounts
                    box.Item().BorderTop(Line).BorderColor(Colors.Grey.Darken1).Row(row =>
                    {
                        row.RelativeItem().BorderRight(Line).BorderColor(Colors.Grey.Darken1).Padding(4).Column(c =>
                        {
                            c.Item().Text(plain ? "Bill Amount In Words" : "Invoice Amount In Words").SemiBold();
                            c.Item().PaddingTop(2).Text(AmountInWords.Rupees(inv.GrandTotal));
                        });
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Element(Cell).Text("Amounts").SemiBold();
                            Amount(c, "Sub Total", lineTotal);
                            Amount(c, "Total", inv.GrandTotal, bold: true);
                            if (x.Received is decimal received)
                            {
                                Amount(c, "Received", received);
                                Amount(c, "Balance", inv.GrandTotal - received, bold: true);
                            }
                        });
                    });

                    // ---- HSN-wise tax summary
                    var groups = inv.Lines.GroupBy(l => (Hsn: l.Hsn ?? "", l.GstRate))
                        .Select(g => (g.Key.Hsn, g.Key.GstRate, Taxable: g.Sum(l => l.Taxable), Cgst: g.Sum(l => l.Cgst), Sgst: g.Sum(l => l.Sgst), Igst: g.Sum(l => l.Igst)))
                        .OrderBy(g => g.Hsn).ThenBy(g => g.GstRate).ToList();
                    if (!plain) box.Item().BorderTop(Line).BorderColor(Colors.Grey.Darken1).Table(table =>
                    {
                        table.ColumnsDefinition(c =>
                        {
                            c.RelativeColumn(1.3f); c.RelativeColumn(1.6f);
                            if (inv.IsInterState) { c.RelativeColumn(0.8f); c.RelativeColumn(1.3f); }
                            else { c.RelativeColumn(0.8f); c.RelativeColumn(1.3f); c.RelativeColumn(0.8f); c.RelativeColumn(1.3f); }
                            c.RelativeColumn(1.5f);
                        });
                        table.Header(h =>
                        {
                            h.Cell().RowSpan(2).Element(Head).AlignMiddle().Text("HSN/ SAC");
                            h.Cell().RowSpan(2).Element(Head).AlignMiddle().AlignRight().Text("Taxable Amount");
                            if (inv.IsInterState) h.Cell().ColumnSpan(2).Element(Head).AlignCenter().Text("IGST");
                            else { h.Cell().ColumnSpan(2).Element(Head).AlignCenter().Text("CGST"); h.Cell().ColumnSpan(2).Element(Head).AlignCenter().Text("SGST"); }
                            h.Cell().RowSpan(2).Element(Head).AlignMiddle().AlignRight().Text("Total Tax Amount");
                            var parts = inv.IsInterState ? 1 : 2;
                            for (var i = 0; i < parts; i++)
                            {
                                h.Cell().Element(Head).AlignRight().Text("Rate");
                                h.Cell().Element(Head).AlignRight().Text("Amount");
                            }
                        });
                        foreach (var g in groups)
                        {
                            table.Cell().Element(Body).Text(g.Hsn);
                            table.Cell().Element(Body).AlignRight().Text(Money(g.Taxable));
                            if (inv.IsInterState)
                            {
                                table.Cell().Element(Body).AlignRight().Text(Rate(g.GstRate));
                                table.Cell().Element(Body).AlignRight().Text(Money(g.Igst));
                            }
                            else
                            {
                                table.Cell().Element(Body).AlignRight().Text(Rate(g.GstRate / 2));
                                table.Cell().Element(Body).AlignRight().Text(Money(g.Cgst));
                                table.Cell().Element(Body).AlignRight().Text(Rate(g.GstRate / 2));
                                table.Cell().Element(Body).AlignRight().Text(Money(g.Sgst));
                            }
                            table.Cell().Element(Body).AlignRight().Text(Money(g.Cgst + g.Sgst + g.Igst));
                        }
                        table.Cell().Element(Body).AlignRight().Text("Total").SemiBold();
                        table.Cell().Element(Body).AlignRight().Text(Money(inv.Taxable)).SemiBold();
                        if (inv.IsInterState)
                        {
                            table.Cell().Element(Body).Text("");
                            table.Cell().Element(Body).AlignRight().Text(Money(inv.Igst)).SemiBold();
                        }
                        else
                        {
                            table.Cell().Element(Body).Text("");
                            table.Cell().Element(Body).AlignRight().Text(Money(inv.Cgst)).SemiBold();
                            table.Cell().Element(Body).Text("");
                            table.Cell().Element(Body).AlignRight().Text(Money(inv.Sgst)).SemiBold();
                        }
                        table.Cell().Element(Body).AlignRight().Text(Money(gstTotal)).SemiBold();
                    });

                    // ---- terms | signatory
                    box.Item().BorderTop(Line).BorderColor(Colors.Grey.Darken1).MinHeight(95).Row(row =>
                    {
                        row.RelativeItem().BorderRight(Line).BorderColor(Colors.Grey.Darken1).Padding(6).Column(c =>
                        {
                            c.Item().Text("Terms and conditions").SemiBold();
                            c.Item().PaddingTop(2).Text("Thank you for doing business with us.");
                        });
                        row.RelativeItem().Padding(6).Column(c =>
                        {
                            c.Item().AlignCenter().Text($"For: {inv.Seller.Name}");
                            if (x.Signature is { Length: > 0 })
                                c.Item().PaddingVertical(4).AlignCenter().Height(42).Width(140).Image(x.Signature).FitArea();
                            else
                                c.Item().Height(50);
                            c.Item().AlignCenter().Text("Authorized Signatory");
                        });
                    });
                });

                col.Item().PaddingTop(4).AlignCenter().Text(plain ? "This is a computer-generated bill." : "This is a computer-generated invoice.").FontSize(7).FontColor(Colors.Grey.Darken1);
            });

            page.Footer().AlignCenter().Text(t => { t.Span("Page ").FontSize(7); t.CurrentPageNumber().FontSize(7); t.Span(" of ").FontSize(7); t.TotalPages().FontSize(7); });
        })).GeneratePdf();

        static IContainer Head(IContainer c) => c.Background(Colors.Grey.Lighten4).Border(Line).BorderColor(Colors.Grey.Darken1).PaddingVertical(3).PaddingHorizontal(3).DefaultTextStyle(t => t.SemiBold());
        static IContainer Body(IContainer c) => c.Border(Line).BorderColor(Colors.Grey.Darken1).PaddingVertical(3).PaddingHorizontal(3);
        static IContainer Cell(IContainer c) => c.BorderBottom(Line).BorderColor(Colors.Grey.Darken1).PaddingVertical(3).PaddingHorizontal(4);
        static void Labelled(IContainer c, string label, string value) => c.Column(col =>
        {
            col.Item().Text(label).FontSize(7.5f).FontColor(Colors.Grey.Darken2);
            col.Item().Text(value);
        });
        static void Amount(ColumnDescriptor c, string label, decimal value, bool bold = false) => c.Item().Element(Cell).Row(r =>
        {
            var l = r.RelativeItem().Text(label);
            var v = r.ConstantItem(110).AlignRight().Text(Money(value));
            if (bold) { l.SemiBold(); v.SemiBold(); }
        });
    }
}

/// <summary>GST state codes and names, printed as "27-Maharashtra".</summary>
public static class IndianStates
{
    private static readonly Dictionary<string, string> Names = new()
    {
        ["01"] = "Jammu and Kashmir", ["02"] = "Himachal Pradesh", ["03"] = "Punjab", ["04"] = "Chandigarh", ["05"] = "Uttarakhand",
        ["06"] = "Haryana", ["07"] = "Delhi", ["08"] = "Rajasthan", ["09"] = "Uttar Pradesh", ["10"] = "Bihar", ["11"] = "Sikkim",
        ["12"] = "Arunachal Pradesh", ["13"] = "Nagaland", ["14"] = "Manipur", ["15"] = "Mizoram", ["16"] = "Tripura", ["17"] = "Meghalaya",
        ["18"] = "Assam", ["19"] = "West Bengal", ["20"] = "Jharkhand", ["21"] = "Odisha", ["22"] = "Chhattisgarh", ["23"] = "Madhya Pradesh",
        ["24"] = "Gujarat", ["26"] = "Dadra and Nagar Haveli and Daman and Diu", ["27"] = "Maharashtra", ["29"] = "Karnataka", ["30"] = "Goa",
        ["31"] = "Lakshadweep", ["32"] = "Kerala", ["33"] = "Tamil Nadu", ["34"] = "Puducherry", ["35"] = "Andaman and Nicobar Islands",
        ["36"] = "Telangana", ["37"] = "Andhra Pradesh", ["38"] = "Ladakh", ["97"] = "Other Territory",
    };

    public static string Label(string? code) =>
        string.IsNullOrWhiteSpace(code) ? "" : Names.TryGetValue(code.Trim(), out var n) ? $"{code.Trim()}-{n}" : code.Trim();
}

/// <summary>Indian-style amount in words: "Thirty One Thousand Five Hundred and Seventy Five Rupees only".</summary>
public static class AmountInWords
{
    private static readonly string[] Ones =
    [
        "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen",
        "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
    ];
    private static readonly string[] Tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    public static string Rupees(decimal amount)
    {
        var abs = Math.Abs(Math.Round(amount, 2, MidpointRounding.AwayFromZero));
        var rupees = (long)Math.Floor(abs);
        var paise = (int)((abs - rupees) * 100);
        var text = $"{Words(rupees)} Rupees";
        if (paise > 0) text += $" and {Words(paise)} Paise";
        return (amount < 0 ? "Minus " : "") + text + " only";
    }

    public static string Words(long n)
    {
        if (n < 20) return Ones[n];
        var parts = new List<string>();
        void Group(long value, string name)
        {
            if (value > 0) parts.Add($"{Words(value)} {name}");
        }
        Group(n / 10_000_000, "Crore"); n %= 10_000_000;
        Group(n / 100_000, "Lakh"); n %= 100_000;
        Group(n / 1000, "Thousand"); n %= 1000;
        Group(n / 100, "Hundred"); n %= 100;
        if (n > 0)
        {
            var below = n < 20 ? Ones[n] : Tens[n / 10] + (n % 10 > 0 ? " " + Ones[n % 10] : "");
            parts.Add(parts.Count > 0 ? "and " + below : below);
        }
        return string.Join(" ", parts);
    }
}
