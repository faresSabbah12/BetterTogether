using Microsoft.EntityFrameworkCore;

namespace BetterTogether.Api.Data;

/// <summary>
/// Everything the API stores. Small tables, keyed by Clerk's user id where personal.
/// Symptom entries are health data: only ever read or written by their owner.
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Story> Stories => Set<Story>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<SymptomEntry> SymptomEntries => Set<SymptomEntry>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<SymptomAdvice> SymptomAdvices => Set<SymptomAdvice>();
    public DbSet<ChatSession> ChatSessions => Set<ChatSession>();


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Story>(story =>
        {
            story.HasKey(s => s.Id);
            story.Property(s => s.Status).HasConversion<string>();
            story.HasIndex(s => s.Status);
            story.HasIndex(s => s.UserId);   // "my stories" looks rows up by user
        });

        modelBuilder.Entity<ContactMessage>(message =>
        {
            message.HasKey(m => m.Id);
            message.HasIndex(m => m.CreatedAt);
            message.HasIndex(m => m.UserId);   // "my requests" looks rows up by user
        });

        modelBuilder.Entity<Notification>(n =>
        {
            n.HasKey(x => x.Id);
            n.HasIndex(x => new { x.UserId, x.CreatedAt });   // "my latest notifications"
        });

        modelBuilder.Entity<SymptomEntry>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UserId);   // we always look entries up by user
        });

        modelBuilder.Entity<SymptomAdvice>(a => a.HasKey(x => x.UserId));   // one saved advice per user

        modelBuilder.Entity<ChatSession>(c =>
        {
            c.HasKey(x => x.Id);
            c.HasIndex(x => new { x.UserId, x.UpdatedAt });   // "my recent chats"
            c.HasIndex(x => x.UpdatedAt);                     // the 30-day purge
        });
    }
}

public enum StoryStatus
{
    /// <summary>Submitted, waiting for a human to read it. Never visible to the public.</summary>
    Pending,

    /// <summary>A moderator approved it. This is the only status the public endpoint returns.</summary>
    Approved,

    /// <summary>A moderator declined it for good. Kept so the same story is not re-reviewed.</summary>
    Rejected,

    /// <summary>A moderator sent it back with a note. The author can edit it, which makes it Pending again.</summary>
    Returned,
}

/// <summary>
/// A personal experience submitted by a signed-in user.
/// <see cref="DisplayName"/> is what the public sees; it is empty when the author chose to stay anonymous.
/// <see cref="UserId"/> and <see cref="AuthorName"/> are for the author and moderators only, never public.
/// </summary>
public class Story
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;   // Clerk's "sub"; empty on rows from before sign-in was required
    public string? AuthorName { get; set; }              // real name from Clerk, for moderators only
    public bool IsAnonymous { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string? AgeRange { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;

    /// <summary>The visitor ticked the publication-consent box. Submissions without it are refused.</summary>
    public bool Consent { get; set; }

    public StoryStatus Status { get; set; } = StoryStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }   // set when the author edits it while pending
    public DateTime? ReviewedAt { get; set; }

    /// <summary>The moderator's note: required on reject and shown to the author. Never returned publicly.</summary>
    public string? ModeratorNote { get; set; }

    /// <summary>How many visitors flagged this story. Moderators sort by this.</summary>
    public int ReportCount { get; set; }

    /// <summary>Set when an admin pins an approved story to the home page; null = not pinned. Orders the slider.</summary>
    public DateTime? FeaturedAt { get; set; }
}

/// <summary>A message from the contact form. Held so the team can reply, and so its sender can follow it.</summary>
public class ContactMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string? Name { get; set; }
    public string Email { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;   // Clerk's "sub"; empty on rows from before sign-in was required
    public string? Subject { get; set; }
    public string Body { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }   // set when the sender edits it
    public bool Handled { get; set; }          // true once the team replied: locked for both sides
    public DateTime? SeenAt { get; set; }      // first opened by an admin; null = still "new"
    public string? Reply { get; set; }         // the team's answer, shown under the message
    public DateTime? RepliedAt { get; set; }
}

/// <summary>
/// Something a user should know about, shown under the bell. The text is built in the
/// browser from <see cref="Kind"/> so it follows the visitor's language.
/// </summary>
public class Notification
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;   // Clerk's "sub" of the recipient
    public string Kind { get; set; } = string.Empty;     // one of NotificationKinds
    public Guid? RefId { get; set; }                     // what it is about, e.g. a ContactMessage id
    public string Title { get; set; } = string.Empty;    // snapshot (the request's subject)
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReadAt { get; set; }
}

public static class NotificationKinds
{
    public const string ContactAnswered = "contact-answered";
    public const string StoryApproved = "story-approved";
    public const string StoryRejected = "story-rejected";
    public const string StoryReturned = "story-returned";
}

public class SymptomEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;   // Clerk's "sub", e.g. user_abc123
    public string Date { get; set; } = string.Empty;     // YYYY-MM-DD, same as the client
    public string Symptom { get; set; } = string.Empty;  // "hot-flashes", "other", ...
    public string? CustomSymptom { get; set; }
    public int Intensity { get; set; }
    public string SleepImpact { get; set; } = "none";
    public string Notes { get; set; } = string.Empty;
}

/// <summary>
/// The last AI coping tips generated for a user, in both languages so a language switch needs
/// no new call. <see cref="Fingerprint"/> identifies the entries it was written from.
/// </summary>
public class SymptomAdvice
{
    public string UserId { get; set; } = string.Empty;       // Clerk's "sub"; also the key
    public string Fingerprint { get; set; } = string.Empty;
    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;
    public string TipsAr { get; set; } = "[]";               // JSON array of strings
    public string TipsEn { get; set; } = "[]";
}

/// <summary>
/// One Noor conversation, owned by one user and deleted 30 days after its last message
/// (see ChatRetention). <see cref="Title"/> and <see cref="TurnsJson"/> are encrypted with
/// ASP.NET Data Protection: a copied database file alone does not reveal what was said.
/// </summary>
public class ChatSession
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;     // Clerk's "sub" of the owner
    public string Title { get; set; } = string.Empty;      // ciphertext
    public string TurnsJson { get; set; } = string.Empty;  // ciphertext of a JSON array of ChatTurnInput
    public int TurnCount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
