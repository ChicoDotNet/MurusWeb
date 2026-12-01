using System.Net.Mail;
using System.Text.RegularExpressions;

namespace Murus.Core;

/// <summary>Pure validation and normalization for lead capture.</summary>
public static class LeadValidator
{
    /// <summary>Validate required data, length limits, notice version and honeypot.</summary>
    /// <param name="request">Incoming request.</param>
    /// <param name="noticeVersion">Server-approved notice version.</param>
    /// <returns>Field-keyed validation errors; empty when valid.</returns>
    public static Dictionary<string, string[]> Validate(LeadRequest request, string noticeVersion)
    {
        var errors = new Dictionary<string, string[]>();
        void Error(string field, string message) => errors[field] = [message];
        if (request.RequestId == Guid.Empty) Error("requestId", "Identificador inválido.");
        if (!ValidText(request.Name, 2, 120)) Error("name", "Escribe tu nombre (2 a 120 caracteres).");
        var email = request.Email?.Trim() ?? "";
        if (email.Length > 254 || !MailAddress.TryCreate(email, out var parsed) || parsed.Address != email)
            Error("email", "Escribe un correo válido.");
        var phone = request.Phone?.Trim() ?? "";
        var digits = phone.Count(char.IsAsciiDigit);
        if (digits < 7 || digits > 15 || phone.Length > 30 || !Regex.IsMatch(phone, @"^\+?[0-9 ().-]+$"))
            Error("phone", "Escribe un teléfono válido.");
        if (!ValidText(request.Message, 5, 4000)) Error("message", "Escribe un mensaje (5 a 4000 caracteres).");
        if (!request.PrivacyAccepted || string.IsNullOrWhiteSpace(noticeVersion) ||
            !string.Equals(request.PrivacyNoticeVersion, noticeVersion, StringComparison.Ordinal))
            Error("privacyAccepted", "Acepta el aviso de privacidad vigente.");
        if (!string.IsNullOrWhiteSpace(request.Website)) Error("website", "Solicitud inválida.");
        foreach (var (key,value) in new[] { ("utmSource",request.UtmSource), ("utmMedium",request.UtmMedium), ("utmCampaign",request.UtmCampaign) })
            if (value is {Length: > 200} || (value?.Any(char.IsControl) ?? false)) Error(key,"Atribución inválida.");
        return errors;
    }

    /// <summary>Normalize an already validated request to the durable lead model.</summary>
    /// <param name="request">Validated contact data.</param>
    /// <param name="now">UTC timestamp from the server.</param>
    /// <returns>Normalized lead.</returns>
    public static LeadSubmission Normalize(LeadRequest request, DateTimeOffset now) =>
        new(request.RequestId, request.Name!.Trim(), request.Email!.Trim(), request.Phone!.Trim(), request.Message!.Trim(),
            request.PrivacyNoticeVersion!, now.ToUniversalTime(), request.UtmSource?.Trim() ?? "", request.UtmMedium?.Trim() ?? "", request.UtmCampaign?.Trim() ?? "");

    private static bool ValidText(string? value, int min, int max) =>
        value is not null && value.Length <= max && value.Trim().Length >= min &&
        !value.Any(c => char.IsControl(c) && c is not '\n' and not '\r' and not '\t');
}
