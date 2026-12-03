using Azure;
using Azure.Data.Tables;
using Azure.Identity;
using Murus.Core;
using Murus.Infrastructure;

namespace Murus.Api;

/// <summary>Operator-only command-line storage verification; never registered as an HTTP endpoint.</summary>
internal static class LeadStorageProbe
{
    internal static async Task RunAsync(string? endpoint)
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("IDENTITY_ENDPOINT")) ||
            !Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) ||
            uri.Scheme != "https" || uri.Host != "lcemuruscommonst.table.core.windows.net" ||
            uri.AbsolutePath != "/" || !string.IsNullOrEmpty(uri.Query) || !string.IsNullOrEmpty(uri.UserInfo))
            throw new InvalidOperationException("Run this probe only inside the Murus App Service with its managed identity.");
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(60));
        var ct = deadline.Token;
        var table = new TableClient(uri, "MurusLeadSubmissions", new ManagedIdentityCredential());
        var store = new AzureTableLeadStore(table);
        var id = Guid.NewGuid();
        var row = id.ToString("N");
        var marker = "MURUS_SYNTHETIC_STORAGE_QA:" + row;
        var lead = new LeadSubmission(id, "QA ONLY", "qa@example.invalid", "5550000000", marker,
            "QA-NOT-A-REAL-CONSENT", DateTimeOffset.UtcNow, "qa", "", "");
        Console.WriteLine("QA row: " + row);
        try
        {
            if (await store.SaveAsync(lead, ct) != LeadWriteResult.Created)
                throw new InvalidOperationException("Synthetic record was not created.");
            Console.WriteLine("Create: OK");
            var entity = (await table.GetEntityAsync<TableEntity>("MURUS", row, cancellationToken: ct)).Value;
            if (entity.GetString("Message") != marker || entity.GetString("Email") != lead.Email ||
                entity.GetString("Name") != lead.Name || entity.GetString("PrivacyNoticeVersion") != lead.PrivacyNoticeVersion)
                throw new InvalidOperationException("Read-back mismatch.");
            Console.WriteLine("Read: OK");
            if (await store.SaveAsync(lead, ct) != LeadWriteResult.Duplicate)
                throw new InvalidOperationException("Idempotent retry failed.");
            Console.WriteLine("Duplicate: OK");
            if (await store.SaveAsync(lead with { Message = marker + "-conflict" }, ct) != LeadWriteResult.Conflict)
                throw new InvalidOperationException("Conflicting retry was not rejected.");
            Console.WriteLine("Conflict: OK");
        }
        finally
        {
            // Cleanup is independent of the original deadline and limited to our unique synthetic row.
            using var cleanup = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            try
            {
                var existing = await table.GetEntityIfExistsAsync<TableEntity>("MURUS", row, cancellationToken: cleanup.Token);
                if (existing.HasValue)
                {
                    var entity = existing.Value ?? throw new InvalidOperationException("QA read returned no entity.");
                    if (entity.GetString("Message") != marker || entity.GetString("Email") != lead.Email)
                        throw new InvalidOperationException("QA row changed; refusing deletion.");
                    await table.DeleteEntityAsync("MURUS", row, entity.ETag, cleanup.Token);
                    var remaining = await table.GetEntityIfExistsAsync<TableEntity>("MURUS", row, cancellationToken: cleanup.Token);
                    if (remaining.HasValue) throw new InvalidOperationException("Synthetic QA row still exists.");
                }
                Console.WriteLine("Cleanup: OK");
            }
            catch (RequestFailedException e)
            {
                Console.Error.WriteLine("QA cleanup failed. Inspect only synthetic row " + row + "; storage status " + e.Status);
                throw;
            }
        }
        Console.WriteLine("Murus managed identity and lead persistence: PASS");
    }
}
