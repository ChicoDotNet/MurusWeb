namespace Murus.Core;

/// <summary>Contact submission supplied by the public website.</summary>
public sealed class LeadRequest
{
    /// <summary>Client-generated identifier reused for retries of the same submission.</summary>
    public Guid RequestId { get; init; }
    /// <summary>Prospect's name.</summary>
    public string? Name { get; init; }
    /// <summary>Prospect's email address.</summary>
    public string? Email { get; init; }
    /// <summary>Prospect's telephone number.</summary>
    public string? Phone { get; init; }
    /// <summary>Free-form project description.</summary>
    public string? Message { get; init; }
    /// <summary>Whether the current privacy notice was accepted.</summary>
    public bool PrivacyAccepted { get; init; }
    /// <summary>Version of the notice presented to the prospect.</summary>
    public string? PrivacyNoticeVersion { get; init; }
    /// <summary>Invisible anti-bot field; legitimate requests leave this empty.</summary>
    public string? Website { get; init; }
    /// <summary>Optional campaign source.</summary>
    public string? UtmSource { get; init; }
    /// <summary>Optional campaign medium.</summary>
    public string? UtmMedium { get; init; }
    /// <summary>Optional campaign name.</summary>
    public string? UtmCampaign { get; init; }
}
