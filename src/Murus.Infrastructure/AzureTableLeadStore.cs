using Azure;
using Azure.Data.Tables;
using Murus.Core;

namespace Murus.Infrastructure;

/// <summary>Persists Murus leads to the dedicated Azure Table via a token-authenticated client.</summary>
public sealed class AzureTableLeadStore : ILeadStore
{
    private readonly TableClient table;

    /// <summary>Construct the store with an already provisioned table client.</summary>
    /// <param name="table">Dedicated Murus lead table.</param>
    public AzureTableLeadStore(TableClient table) => this.table = table;

    /// <inheritdoc />
    public async Task<LeadWriteResult> SaveAsync(LeadSubmission lead, CancellationToken cancellationToken)
    {
        var entity = new TableEntity("MURUS", lead.Id.ToString("N"))
        {
            ["Brand"] = "MURUS", ["Source"] = "Website", ["Status"] = "New",
            ["Name"] = lead.Name, ["Email"] = lead.Email, ["Phone"] = lead.Phone,
            ["Message"] = lead.Message, ["PrivacyAccepted"] = true, ["PrivacyAcceptedUtc"] = lead.CreatedAtUtc,
            ["FollowUpStatus"] = "new", ["PhoneNumber"] = lead.Phone, ["CreatedUtc"] = lead.CreatedAtUtc,
            ["PrivacyNoticeVersion"] = lead.PrivacyNoticeVersion, ["CreatedAtUtc"] = lead.CreatedAtUtc,
            ["UtmSource"] = lead.UtmSource, ["UtmMedium"] = lead.UtmMedium, ["UtmCampaign"] = lead.UtmCampaign
        };
        try
        {
            await table.AddEntityAsync(entity, cancellationToken);
            return LeadWriteResult.Created;
        }
        catch (RequestFailedException ex) when (ex.Status == 409)
        {
            var existing = (await table.GetEntityAsync<TableEntity>(entity.PartitionKey, entity.RowKey,
                cancellationToken: cancellationToken)).Value;
            var keys = new[] {"Name","Email","Phone","Message","PrivacyNoticeVersion","UtmSource","UtmMedium","UtmCampaign"};
            return keys.All(key => string.Equals(existing.GetString(key), entity.GetString(key), StringComparison.Ordinal))
                ? LeadWriteResult.Duplicate : LeadWriteResult.Conflict;
        }
    }
}
