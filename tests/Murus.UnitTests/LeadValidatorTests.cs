using Murus.Core;
using Xunit;

namespace Murus.UnitTests;

/// <summary>Validates the contact submission boundary.</summary>
public sealed class LeadValidatorTests
{
    private static LeadRequest Valid() => new()
    {
        RequestId = Guid.NewGuid(), Name = "Persona Prueba", Email = "test@example.com", Phone = "+52 5512345678",
        Message = "Proyecto de prueba", PrivacyAccepted = true, PrivacyNoticeVersion = "v1"
    };

    /// <summary>A valid contact produces no validation errors.</summary>
    [Fact]
    public void AcceptsValid() => Assert.Empty(LeadValidator.Validate(Valid(), "v1"));

    /// <summary>Empty input is rejected on required fields.</summary>
    [Fact]
    public void RejectsEmpty()
    {
        var errors = LeadValidator.Validate(new LeadRequest(), "v1");
        foreach (var key in new[]{"requestId","name","email","phone","message","privacyAccepted"}) Assert.Contains(key, errors.Keys);
    }

    /// <summary>Consent to a superseded version is not accepted.</summary>
    [Fact]
    public void RejectsStaleNotice() => Assert.Contains("privacyAccepted", LeadValidator.Validate(Valid(), "v2").Keys);

    /// <summary>Whitespace and malformed contact fields are rejected.</summary>
    [Fact]
    public void RejectsMalformedContact()
    {
        var invalid = new LeadRequest
        {
            RequestId = Guid.NewGuid(), Name = "  ", Email = "not-an-email", Phone = "12",
            Message = "    ", PrivacyAccepted = true, PrivacyNoticeVersion = "v1", Website = "bot"
        };
        var errors = LeadValidator.Validate(invalid, "v1");
        foreach (var key in new[] {"name", "email", "phone", "message", "website"}) Assert.Contains(key, errors.Keys);
    }

    /// <summary>Normalization retains ID and converts the timestamp to UTC.</summary>
    [Fact]
    public void NormalizesTime()
    {
        var request = Valid();
        var now = new DateTimeOffset(2026,12,1,12,0,0,TimeSpan.FromHours(-6));
        var lead = LeadValidator.Normalize(request, now);
        Assert.Equal(request.RequestId, lead.Id);
        Assert.Equal(TimeSpan.Zero, lead.CreatedAtUtc.Offset);
    }
}
