using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace BetterTogether.Api;

/// <summary>Noor's answer, to be read aloud by /api/noor/speech.</summary>
public record SpeechRequest(string? Text);

/// <summary>What the browser sends when a user submits or edits an experience.</summary>
// Limits mirror client/src/hooks/useStoryFields.ts — change both together.
// DisplayName must be 2+ chars unless IsAnonymous; the endpoint checks that.
public record StorySubmission(
    [property: MaxLength(40)] string? DisplayName,
    [property: MaxLength(20)] string? AgeRange,
    [property: Required, MinLength(5), MaxLength(90)] string Title,
    [property: Required, MinLength(50), MaxLength(4000)] string Body,
    bool Consent,
    bool IsAnonymous
);

/// <summary>One of the caller's own stories, with its review outcome.</summary>
public record MyStoryView(
    Guid Id, string DisplayName, string? AgeRange, string Title, string Body, bool IsAnonymous,
    string Status, DateTime CreatedAt, DateTime? UpdatedAt, DateTime? ReviewedAt, string? ModeratorNote);

/// <summary>
/// What the public endpoint returns. Deliberately narrower than the entity:
/// status, moderator notes, report counts and timestamps stay on the server.
/// </summary>
public record StoryView(Guid Id, string DisplayName, string? AgeRange, string Title, string Body, DateTime PublishedAt);

/// <summary>What a moderator sees — the full record, including the review trail.</summary>
public record StoryAdminView(
    Guid Id,
    string? AuthorName,
    bool IsAnonymous,
    string DisplayName,
    string? AgeRange,
    string Title,
    string Body,
    string Status,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    DateTime? ReviewedAt,
    int ReportCount,
    string? ModeratorNote,
    bool Featured
);

/// <summary>A rejection or a return always carries a reason; the author sees it.</summary>
public record RejectDecision([property: Required, MinLength(5), MaxLength(500)] string Note);

/// <summary>
/// A moderator's edit of an anonymous story's text. No name fields: anonymity is the author's choice,
/// and a named story is never rewritten under its author's name.
/// </summary>
public record StoryModeratorEdit(
    [property: MaxLength(20)] string? AgeRange,
    [property: Required, MinLength(5), MaxLength(90)] string Title,
    [property: Required, MinLength(50), MaxLength(4000)] string Body
);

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

/// <summary>Saved AI coping tips in both languages. `Stale`: the entries changed since it was written.</summary>
public record SymptomAdviceView(List<string> Ar, List<string> En, DateTime GeneratedAt, bool Stale);

/// <summary>
/// One question and what Noor showed for it, as the browser saves it.
/// Only the ids of the site excerpts are kept: the browser rebuilds titles and links from
/// its own content index, so a saved chat can never carry a link of its own.
/// `Safety` mirrors SafetyKind in client/src/lib/assistantCore.ts — change both together.
/// </summary>
public record ChatTurnInput(
    [property: Required, MaxLength(500)] string Question,
    [property: MaxLength(8000)] string? Text,
    [property: RegularExpression("^(urgent|selfHarm|coercion|diagnosis|prescription)$")] string? Safety,
    [property: MaxLength(4)] List<string>? MatchIds
);

public record ChatSummaryView(Guid Id, string Title, DateTime UpdatedAt);

public record ChatView(Guid Id, string Title, DateTime UpdatedAt, List<ChatTurnInput> Turns);