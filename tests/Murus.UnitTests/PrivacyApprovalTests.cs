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
}
