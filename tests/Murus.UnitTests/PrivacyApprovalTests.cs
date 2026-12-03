using Murus.Core;
using Xunit;

namespace Murus.UnitTests;

/// <summary>Ensures a configuration flag alone cannot activate public contact collection.</summary>
public sealed class PrivacyApprovalTests
{
    private const string Approved = """
        {"approved":true,"version":"2026-12-v1","sections":[
          {"title":"Responsable","paragraphs":["Contenido aprobado de prueba"]},
          {"title":"Datos","paragraphs":["Contenido aprobado de prueba"]},
          {"title":"Derechos","paragraphs":["Contenido aprobado de prueba"]},
          {"title":"Cambios","paragraphs":["Contenido aprobado de prueba"]}]}
        """;

    /// <summary>Version and approved content must match.</summary>
    [Fact]
    public void AcceptsApprovedVersion() => Assert.True(PrivacyApproval.Matches(Approved, "2026-12-v1"));

    /// <summary>Old or missing version is rejected.</summary>
    [Theory]
    [InlineData("")]
    [InlineData("v2")]
    public void RejectsWrongVersion(string version) => Assert.False(PrivacyApproval.Matches(Approved, version));

    /// <summary>Drafts and malformed notices are rejected.</summary>
    [Fact]
    public void RejectsDraftAndMalformed()
    {
        Assert.False(PrivacyApproval.Matches(Approved.Replace("true", "false"), "2026-12-v1"));
        Assert.False(PrivacyApproval.Matches(Approved.Replace("Contenido aprobado de prueba", "PENDIENTE"), "2026-12-v1"));
        Assert.False(PrivacyApproval.Matches("{", "2026-12-v1"));
    }
    /// <summary>Reject an unspecified or placeholder legal name.</summary>
    [Theory]
    [InlineData("")]
    [InlineData("Murus Studio")]
    [InlineData("Identidad jurídica por confirmar")]
    [InlineData("PENDIENTE")]
    public void RejectsUnconfirmedResponsible(string name) => Assert.False(PrivacyApproval.HasResponsible(name));

    /// <summary>An explicit legal name passes the structural check; approval remains an operator decision.</summary>
    [Fact]
    public void AcceptsConfirmedResponsible() => Assert.True(PrivacyApproval.HasResponsible("Entidad QA & Asociados, S.A. de C.V."));
    /// <summary>Legitimate Spanish words containing the former substring must not block approval.</summary>
    [Theory]
    [InlineData("No enviamos campañas comerciales independientes.")]
    [InlineData("El responsable es una persona independiente.")]
    public void AcceptsLegitimateNoticeText(string paragraph) =>
        Assert.True(PrivacyApproval.Matches(Approved.Replace("Contenido aprobado de prueba", paragraph), "2026-12-v1"));

    /// <summary>Whole-word placeholders are still rejected, including punctuation and plural forms.</summary>
    [Theory]
    [InlineData("PENDIENTE DE APROBACIÓN")]
    [InlineData("[pendiente]")]
    [InlineData("Datos pendientes.")]
    public void RejectsPlaceholderWords(string paragraph) =>
        Assert.False(PrivacyApproval.Matches(Approved.Replace("Contenido aprobado de prueba", paragraph), "2026-12-v1"));

    /// <summary>Names containing legitimate words are not treated as placeholders.</summary>
    [Fact]
    public void AcceptsIndependentLegalName() =>
        Assert.True(PrivacyApproval.HasResponsible("Arquitectos Independientes, S.C."));

    /// <summary>The actual editorial notice must satisfy the same runtime approval gate.</summary>
    [Fact]
    public void PackagedNoticePassesStructuralApproval()
    {
        var json = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "privacy-notice.json"));
        Assert.True(PrivacyApproval.Matches(json, "2026-12-02-v1"));
        Assert.False(PrivacyApproval.Matches(json, "wrong-version"));
        Assert.False(PrivacyApproval.Matches(json.Replace("campañas comerciales independientes", "[PENDIENTE]"), "2026-12-02-v1"));
    }
}
