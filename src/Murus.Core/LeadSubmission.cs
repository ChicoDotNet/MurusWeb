namespace Murus.Core;

/// <summary>Validated, normalized lead ready for persistence.</summary>
/// <param name="Id">Idempotency identifier.</param>
/// <param name="Name">Normalized name.</param>
/// <param name="Email">Validated email.</param>
/// <param name="Phone">Validated telephone.</param>
/// <param name="Message">Project description.</param>
/// <param name="PrivacyNoticeVersion">Accepted notice version.</param>
/// <param name="CreatedAtUtc">UTC timestamp.</param>
/// <param name="UtmSource">Campaign source.</param>
/// <param name="UtmMedium">Campaign medium.</param>
/// <param name="UtmCampaign">Campaign name.</param>
public sealed record LeadSubmission(Guid Id, string Name, string Email, string Phone, string Message,
    string PrivacyNoticeVersion, DateTimeOffset CreatedAtUtc, string UtmSource, string UtmMedium, string UtmCampaign);

/// <summary>Outcome of an idempotent persistence operation.</summary>
public enum LeadWriteResult
{
    /// <summary>New submission was persisted.</summary>
    Created,
    /// <summary>Identical submission was already persisted.</summary>
    Duplicate,
    /// <summary>Identifier was reused for a different submission.</summary>
    Conflict
}

/// <summary>Durable storage abstraction for Murus contact leads.</summary>
public interface ILeadStore
{
    /// <summary>Persist once or report an identical retry or conflict.</summary>
    /// <param name="lead">Validated lead.</param>
    /// <param name="cancellationToken">Request cancellation.</param>
    /// <returns>Durable write outcome.</returns>
    Task<LeadWriteResult> SaveAsync(LeadSubmission lead, CancellationToken cancellationToken);
}
