using System.Text.Json;
using System.Text.RegularExpressions;
using Azure;
using Azure.Identity;
using Azure.Storage.Blobs;
using Microsoft.Net.Http.Headers;

namespace Murus.Api;

/// <summary>Serves only approved public derivatives from the private Murus container.</summary>
internal static partial class MediaEndpoints
{
    [GeneratedRegex(@"^[a-z0-9][a-z0-9-]{0,110}-[a-f0-9]{16}\.(webp|png|jpe?g|gif|avif|mp4|webm)$", RegexOptions.CultureInvariant)]
    private static partial Regex ValidFile();

    internal static void Register(WebApplicationBuilder builder)
    {
        if (!builder.Configuration.GetValue<bool>("Media:UseBlobStorage")) return;
        var value = builder.Configuration["Media:BlobEndpoint"];
        if (!Uri.TryCreate(value, UriKind.Absolute, out var endpoint) ||
            endpoint.Scheme != "https" || !endpoint.Host.EndsWith(".blob.core.windows.net", StringComparison.OrdinalIgnoreCase) ||
            endpoint.AbsolutePath != "/" || !string.IsNullOrEmpty(endpoint.Query) || !string.IsNullOrEmpty(endpoint.UserInfo))
            throw new InvalidOperationException("Media requires a trusted Azure Blob HTTPS endpoint.");
        builder.Services.AddSingleton(new BlobServiceClient(endpoint, new DefaultAzureCredential()).GetBlobContainerClient("murus-assets"));
    }

    internal static void Map(WebApplication app)
    {
        if (!app.Configuration.GetValue<bool>("Media:UseBlobStorage")) return;
        var path = Path.Combine(app.Environment.ContentRootPath, "media-public.json");
        var names = JsonSerializer.Deserialize<string[]>(File.ReadAllText(path))
            ?? throw new InvalidDataException("Missing media allowlist.");
        var approved = names.Where(n => ValidFile().IsMatch(n)).ToHashSet(StringComparer.Ordinal);
        if (approved.Count != names.Length || approved.Count == 0)
            throw new InvalidDataException("Invalid media allowlist.");
        app.MapMethods("/media/{file}", ["GET", "HEAD"], async (string file, HttpContext context, BlobContainerClient container, ILogger<Program> log, CancellationToken ct) =>
        {
            if (!approved.Contains(file)) return Results.NotFound();
            try
            {
                var blob = container.GetBlobClient("public/" + file);
                var properties = (await blob.GetPropertiesAsync(cancellationToken: ct)).Value;
                var contentType = Path.GetExtension(file) switch
                {
                    ".webp" => "image/webp", ".png" => "image/png", ".jpg" or ".jpeg" => "image/jpeg",
                    ".gif" => "image/gif", ".avif" => "image/avif", ".mp4" => "video/mp4", ".webm" => "video/webm",
                    _ => "application/octet-stream"
                };
                var stream = await blob.OpenReadAsync(cancellationToken: ct);
                context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                return Results.Stream(stream, contentType, lastModified: properties.LastModified,
                    entityTag: EntityTagHeaderValue.Parse(properties.ETag.ToString()), enableRangeProcessing: true);
            }
            catch (RequestFailedException e) when (e.Status == 404)
            {
                return Results.NotFound();
            }
            catch (RequestFailedException e)
            {
                log.LogWarning("Murus public media storage error {Status}", e.Status);
                return Results.StatusCode(503);
            }
        });
    }
}
