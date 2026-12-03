using Azure;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Murus.Api;
using Murus.Core;
using Xunit;

namespace Murus.UnitTests;

/// <summary>Tests the production contact endpoint boundary with a deterministic synthetic persistence double.</summary>
public sealed class LeadSubmissionEndpointTests
{
    private sealed class Store(LeadWriteResult result, bool fail = false) : ILeadStore
    {
        public int Calls { get; private set; }
        public LeadSubmission? Saved { get; private set; }
        public Task<LeadWriteResult> SaveAsync(LeadSubmission lead, CancellationToken cancellationToken)
        {
            Calls++;
            Saved = lead;
            if (fail) throw new RequestFailedException(503, "Synthetic QA failure");
            return Task.FromResult(result);
        }
    }

    private static LeadRequest Valid() => new()
    {
        RequestId = Guid.NewGuid(), Name = "  QA ONLY  ", Email = "qa@example.invalid", Phone = "5551234567",
        Message = "Synthetic acceptance test", PrivacyAccepted = true, PrivacyNoticeVersion = "qa-v1"
    };

    private static int? Status(IResult result) => Assert.IsAssignableFrom<IStatusCodeHttpResult>(result).StatusCode;

    /// <summary>Neither a disabled capture gate nor invalid consent may resolve persistence.</summary>
    [Fact]
    public async Task DisabledAndInvalidNeverResolveStore()
    {
        var calls = 0;
        var store = new Store(LeadWriteResult.Created);
        ILeadStore Resolve() { calls++; return store; }
        var request = Valid();
        Assert.Equal(503, Status(await LeadSubmissionEndpoint.SubmitAsync(request, false, "qa-v1", Resolve, NullLogger.Instance, default)));
        Assert.Equal(400, Status(await LeadSubmissionEndpoint.SubmitAsync(request, true, "different", Resolve, NullLogger.Instance, default)));
        Assert.Equal(0, calls);
        Assert.Equal(0, store.Calls);
    }

    /// <summary>Confirmed persistence outcomes produce correct HTTP results and normalized data.</summary>
    [Theory]
    [InlineData(LeadWriteResult.Created, 201)]
    [InlineData(LeadWriteResult.Duplicate, 200)]
    [InlineData(LeadWriteResult.Conflict, 409)]
    public async Task MapsConfirmedStorageResults(LeadWriteResult outcome, int expected)
    {
        var request = Valid();
        var store = new Store(outcome);
        var response = await LeadSubmissionEndpoint.SubmitAsync(request, true, "qa-v1", () => store, NullLogger.Instance, default);
        Assert.Equal(expected, Status(response));
        Assert.Equal(1, store.Calls);
        Assert.Equal(request.RequestId, store.Saved!.Id);
        Assert.Equal("QA ONLY", store.Saved.Name);
        Assert.Equal("qa-v1", store.Saved.PrivacyNoticeVersion);
        if (outcome != LeadWriteResult.Conflict)
        {
            var value = Assert.IsAssignableFrom<IValueHttpResult>(response).Value;
            Assert.NotNull(value);
            Assert.Equal(request.RequestId, (Guid)value.GetType().GetProperty("id")!.GetValue(value)!);
        }
    }

    /// <summary>A storage failure must never acknowledge a successful submission.</summary>
    [Fact]
    public async Task StorageFailureReturnsUnavailable()
    {
        var store = new Store(LeadWriteResult.Created, fail: true);
        Assert.Equal(503, Status(await LeadSubmissionEndpoint.SubmitAsync(Valid(), true, "qa-v1", () => store, NullLogger.Instance, default)));
        Assert.Equal(1, store.Calls);
    }
}
