using System.Text.Json;

namespace Murus.Core;

/// <summary>Checks the explicitly approved notice that accompanies the published application.</summary>
public static class PrivacyApproval
{
    /// <summary>Determines whether the packaged notice is approved, complete, and matches the configured version.</summary>
    /// <param name="json">Packaged notice JSON.</param>
    /// <param name="version">Configured notice version.</param>
    /// <returns>True only for a structurally complete, explicitly approved notice.</returns>
    public static bool Matches(string json, string version)
    {
        if (string.IsNullOrWhiteSpace(version)) return false;
        try
        {
            using var document = JsonDocument.Parse(json);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object ||
                !root.TryGetProperty("approved", out var approved) || approved.ValueKind != JsonValueKind.True ||
                !root.TryGetProperty("version", out var declared) || declared.ValueKind != JsonValueKind.String ||
                !string.Equals(declared.GetString(), version, StringComparison.Ordinal) ||
                !root.TryGetProperty("sections", out var sections) || sections.ValueKind != JsonValueKind.Array ||
                sections.GetArrayLength() < 4) return false;
            foreach (var section in sections.EnumerateArray())
            {
                if (section.ValueKind != JsonValueKind.Object ||
                    !section.TryGetProperty("title", out var title) || title.ValueKind != JsonValueKind.String ||
                    !Complete(title.GetString()) || !section.TryGetProperty("paragraphs", out var paragraphs) ||
                    paragraphs.ValueKind != JsonValueKind.Array || paragraphs.GetArrayLength() == 0)
                    return false;
                foreach (var paragraph in paragraphs.EnumerateArray())
                    if (paragraph.ValueKind != JsonValueKind.String || !Complete(paragraph.GetString())) return false;
            }
            return true;
        }
        catch (JsonException) { return false; }
    }

    private static bool Complete(string? value) => !string.IsNullOrWhiteSpace(value) &&
        !value.Contains("PENDIENTE", StringComparison.OrdinalIgnoreCase);
}
