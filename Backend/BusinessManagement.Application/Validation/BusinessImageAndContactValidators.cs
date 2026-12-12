using System.Text.RegularExpressions;
using BusinessManagement.Application.Businesses;
using FluentValidation;

namespace BusinessManagement.Application.Validation;

public static class BusinessContactRules
{
    public static bool ValidEmail(string? e) => string.IsNullOrWhiteSpace(e) || Regex.IsMatch(e.Trim(), @"^[^@\s]+@[^@\s]+\.[^@\s]+$");

    public static bool PastDate(DateOnly? d) => d is null || (d.Value <= DateOnly.FromDateTime(DateTime.UtcNow) && d.Value.Year >= 1900);
}

public sealed class UploadBusinessImageRequestValidator : AbstractValidator<UploadBusinessImageRequest>
{
    public UploadBusinessImageRequestValidator()
    {
        RuleFor(x => x.ContentType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Base64).NotEmpty().MaximumLength(1_400_000);
    }
}
