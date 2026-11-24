using System.ComponentModel.DataAnnotations;
using System.Text.Json;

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

// Limits mirror client/src/pages/About.tsx — change both together.
public record ContactSubmission(
    [property: Required, MinLength(2), MaxLength(60)] string Name,
    [property: Required, EmailAddress, MaxLength(254)] string Email,
    [property: Required, MinLength(3), MaxLength(100)] string Subject,
    [property: Required, MinLength(10), MaxLength(1000)] string Message
);

/// <summary>One request, with the team's reply once there is one. Senders only ever get their own.</summary>
public record ContactRequestView(
    Guid Id, string Name, string Email, string Subject, string Message,
    DateTime CreatedAt, DateTime? UpdatedAt, bool Handled,
    DateTime? SeenAt, string? Reply, DateTime? RepliedAt);

public record ContactReply([property: Required, MinLength(2), MaxLength(2000)] string Reply);

public record NotificationView(Guid Id, string Kind, Guid? RefId, string Title, DateTime CreatedAt, bool Read);

// --- User management --------------------------------------------------------

/// <summary>What an admin sends to change someone's role.</summary>
public record RoleChange([property: Required, AllowedValues("admin", "user")] string Role);

/// <summary>
/// One user as the admin dashboard sees them. Deliberately narrow: the profile
/// fields (birthday, phone, …) stay in Clerk and are not needed to manage roles.
/// </summary>
public record UserAdminView(
    string Id,
    string? FirstName,
    string? LastName,
    string? Email,
    string Role,
    DateTime CreatedAt,
    DateTime? LastSignInAt
);

public record UserPage(List<UserAdminView> Users, int TotalCount);

// --- Clerk Backend API shapes (snake_case on the wire) -----------------------

public record ClerkUser(
    string Id,
    string? FirstName,
    string? LastName,
    string? PrimaryEmailAddressId,
    List<ClerkEmail> EmailAddresses,
    JsonElement PublicMetadata,
    long CreatedAt,
    long? LastSignInAt
);

public record ClerkEmail(string Id, string EmailAddress);

public record ClerkCount(int TotalCount);

public record SymptomEntryInput(
    [property: Required, RegularExpression(@"^\d{4}-\d{2}-\d{2}$")] string Date,
    [property: Required, MaxLength(40)] string Symptom,
    [property: MaxLength(50)] string? CustomSymptom,
    [property: Range(1, 10)] int Intensity,
    [property: Required, MaxLength(20)] string SleepImpact,
    [property: MaxLength(75)] string Notes
);

public record SymptomEntryView(
    Guid Id, string Date, string Symptom, string? CustomSymptom,
    int Intensity, string SleepImpact, string Notes);

/// <summary>Which language the AI coping tips should be written in.</summary>
public record SymptomAdviceInput([property: AllowedValues("ar", "en")] string Lang);

public record SymptomAdviceView(List<string> Tips);