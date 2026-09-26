using System.ComponentModel.DataAnnotations;

namespace BetterTogether.Api;

/// <summary>What the browser sends when a visitor submits an experience.</summary>
public record StorySubmission(
    [property: MaxLength(40)] string? DisplayName,
    [property: MaxLength(20)] string? AgeRange,
    [property: Required, MaxLength(90)] string Title,
    [property: Required, MinLength(50), MaxLength(4000)] string Body,
    bool Consent
);

/// <summary>
/// What the public endpoint returns. Deliberately narrower than the entity:
/// status, moderator notes, report counts and timestamps stay on the server.
/// </summary>
public record StoryView(Guid Id, string DisplayName, string? AgeRange, string Title, string Body, DateTime PublishedAt);

/// <summary>What a moderator sees — the full record, including the review trail.</summary>
public record StoryAdminView(
    Guid Id,
    string DisplayName,
    string? AgeRange,
    string Title,
    string Body,
    string Status,
    DateTime CreatedAt,
    DateTime? ReviewedAt,
    int ReportCount,
    string? ModeratorNote
);

public record ModerationDecision([property: MaxLength(500)] string? Note);

public record ContactSubmission(
    [property: MaxLength(80)] string? Name,
    [property: Required, EmailAddress, MaxLength(160)] string Email,
    [property: MaxLength(120)] string? Subject,
    [property: Required, MaxLength(2000)] string Message
);
