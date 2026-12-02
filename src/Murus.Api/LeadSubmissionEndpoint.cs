using Azure;
using Murus.Core;

namespace Murus.Api;

/// <summary>Contact request boundary, isolated from configuration and HTTP routing for repeatable tests.</summary>
public static class LeadSubmissionEndpoint
{
    /// <summary>Validate and persist a submission only when the approved public capture gate is enabled.</summary>
    /// <param name="request">Incoming contact data.</param>
    /// <param name="enabled">Approved capture configuration.</param>
    /// <param name="noticeVersion">Current approved notice.</param>
    /// <param name="resolveStore">Deferred resolution of the configured persistence service.</param>
    /// <param name="logger">Logger for non-personal operational diagnostics.</param>
    /// <param name="ct">Request cancellation.</param>
    /// <returns>HTTP result describing the confirmed persistence outcome.</returns>
    public static async Task<IResult> SubmitAsync(LeadRequest request, bool enabled, string noticeVersion,
        Func<ILeadStore> resolveStore, ILogger logger, CancellationToken ct)
    {
        if (!enabled) return Results.Problem(statusCode: 503, title: "La captura de contactos aún no está habilitada.");
        var errors = LeadValidator.Validate(request, noticeVersion);
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        try
        {
            var result = await resolveStore().SaveAsync(LeadValidator.Normalize(request, DateTimeOffset.UtcNow), ct);
            return result switch
            {
                LeadWriteResult.Created => Results.Json(new { id = request.RequestId }, statusCode: 201),
                LeadWriteResult.Duplicate => Results.Ok(new { id = request.RequestId }),
                _ => Results.Problem(statusCode: 409, title: "Identificador ya utilizado para otra solicitud.")
            };
        }
        catch (RequestFailedException ex)
        {
            logger.LogWarning("Murus lead persistence failed with storage status {Status}", ex.Status);
            return Results.Problem(statusCode: 503, title: "No se pudo guardar el contacto. Intenta de nuevo.");
        }
    }
}
