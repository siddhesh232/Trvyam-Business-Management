using BusinessManagement.Application.Invoices;
using BusinessManagement.Domain.Billing;
using BusinessManagement.Infrastructure.Pdf;
using FluentAssertions;

namespace BusinessManagement.Tests.Unit;

public class InvoiceRulesTests
{
    [Theory]
    [InlineData("2026-03-31", "2025-26")]
    [InlineData("2026-04-01", "2026-27")]
    [InlineData("2027-03-31", "2026-27")]
    [InlineData("2027-04-01", "2027-28")]
    public void Financial_year_runs_april_to_march(string date, string expected) =>
        InvoiceRules.FinancialYear(DateOnly.Parse(date)).Should().Be(expected);

    [Fact]
    public void Numbers_follow_the_gst_format_and_length_limit()
    {
        InvoiceRules.FormatNumber("INV", "2026-27", 1).Should().Be("INV/26-27/00001");
        InvoiceRules.FormatNumber("INV", "2026-27", 999_999).Length.Should().BeLessThanOrEqualTo(16);
        FluentActions.Invoking(() => InvoiceRules.FormatNumber("INV", "2026-27", 1_000_000)).Should().Throw<ArgumentOutOfRangeException>();
        FluentActions.Invoking(() => InvoiceRules.FormatNumber("INV", "2026-27", 0)).Should().Throw<ArgumentOutOfRangeException>();
    }

    [Theory]
    [InlineData(180, false, 90, 90, 0)]
    [InlineData(0.51, false, 0.25, 0.26, 0)]
    [InlineData(157.58, false, 78.79, 78.79, 0)]
    [InlineData(180, true, 0, 0, 180)]
    public void Gst_split_always_adds_up(double gst, bool inter, double cgst, double sgst, double igst)
    {
        var (c, s, i) = InvoiceRules.SplitGst((decimal)gst, inter);
        (c, s, i).Should().Be(((decimal)cgst, (decimal)sgst, (decimal)igst));
        (c + s + i).Should().Be((decimal)gst);
    }

    [Fact]
    public void Ist_date_rolls_over_before_utc()
    {
        // 19:00 UTC on 31 March is already 1 April in India: a different financial year.
        var d = InvoiceRules.TodayIst(new DateTime(2026, 3, 31, 19, 0, 0, DateTimeKind.Utc));
        InvoiceRules.FinancialYear(d).Should().Be("2026-27");
    }

    [Fact]
    public void Pdf_generator_renders_intra_and_inter_state_and_cancelled_invoices()
    {
        InvoiceSnapshot Make(bool inter) => new("TAX INVOICE", "INV/26-27/00001", new DateOnly(2026, 11, 23),
            new InvoiceParty("Seller Ltd", "27ABCDE1234F1Z0", "1 Main Rd, Pune", "27", null),
            new InvoiceParty("Buyer", inter ? "29ABCDE1234F1ZW" : null, "Addr", inter ? "29" : "27", "9876543210"),
            inter ? "29" : "27", inter, [new InvoiceLine(1, "Widget", "8471", 2, "piece", 500m, 0m, 1000m, 18m, inter ? 0 : 90m, inter ? 0 : 90m, inter ? 180m : 0, 1180m)],
            1000m, 0m, 1000m, inter ? 0 : 90m, inter ? 0 : 90m, inter ? 180m : 0, 1180m, 1, new DateOnly(2026, 11, 23));

        var gen = new QuestPdfInvoiceGenerator();
        foreach (var (inter, cancelled) in new[] { (false, false), (true, false), (false, true) })
        {
            var extras = new InvoicePrintExtras(Convert.FromBase64String(TinyPng), Convert.FromBase64String(TinyPng), inter ? null : 500m);
            var bytes = gen.Generate(Make(inter), cancelled, extras);
            System.Text.Encoding.ASCII.GetString(bytes, 0, 5).Should().Be("%PDF-");
            bytes.Length.Should().BeGreaterThan(1500);
        }
    }

    private const string TinyPng = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR4nGM4ISf3HxkzkC4AAEG4IDH7NXtmAAAAAElFTkSuQmCC";

    [Fact]
    public void Pdf_generator_works_without_images_and_with_discounts()
    {
        var snapshot = new InvoiceSnapshot("TAX INVOICE", "INV/26-27/00002", new DateOnly(2026, 11, 28),
            new InvoiceParty("Trvyam", "27ABCDE1234F1Z0", "Nagpur", "27", "9876543210", "owner@example.com"),
            new InvoiceParty("Buyer", null, null, "27", "9876500000"), "27", false,
            [new InvoiceLine(1, "Bangles", "711719", 80, "Pcs", 250m, 100m, 19900m, 3m, 298.5m, 298.5m, 0, 20497m),
             new InvoiceLine(2, "Bangles", "711719", 1, "Box", 155m, 0m, 155m, 3m, 2.33m, 2.32m, 0, 159.65m)],
            20155m, 100m, 20055m, 300.83m, 300.82m, 0, 20656.65m, 2, new DateOnly(2026, 11, 28));
        var bytes = new QuestPdfInvoiceGenerator().Generate(snapshot, false);
        System.Text.Encoding.ASCII.GetString(bytes, 0, 5).Should().Be("%PDF-");
    }

    [Theory]
    [InlineData(31575, "Thirty One Thousand Five Hundred and Seventy Five Rupees only")]
    [InlineData(919.65, "Nine Hundred and Nineteen Rupees and Sixty Five Paise only")]
    [InlineData(12500000, "One Crore Twenty Five Lakh Rupees only")]
    [InlineData(100, "One Hundred Rupees only")]
    [InlineData(0, "Zero Rupees only")]
    public void Amount_in_words_uses_the_indian_system(decimal amount, string expected) =>
        AmountInWords.Rupees(amount).Should().Be(expected);

    [Fact]
    public void State_label_prints_code_and_name() => IndianStates.Label("27").Should().Be("27-Maharashtra");
}
