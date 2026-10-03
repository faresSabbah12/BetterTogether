using Microsoft.EntityFrameworkCore;

namespace BetterTogether.Api.Data;

/// <summary>
/// Everything the API stores. Two tables, both deliberately small.
/// No health data, no accounts, no research data.
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Story> Stories => Set<Story>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Story>(story =>
        {
            story.HasKey(s => s.Id);
            story.Property(s => s.Status).HasConversion<string>();
            story.HasIndex(s => s.Status);
        });

        modelBuilder.Entity<ContactMessage>(message =>
        {
            message.HasKey(m => m.Id);
            message.HasIndex(m => m.CreatedAt);
        });
    }
}

public enum StoryStatus
{
    /// <summary>Submitted, waiting for a human to read it. Never visible to the public.</summary>
    Pending,

    /// <summary>A moderator approved it. This is the only status the public endpoint returns.</summary>
    Approved,

    /// <summary>A moderator declined it. Kept so the same story is not re-reviewed.</summary>
    Rejected,
}

/// <summary>
/// A personal experience submitted by a visitor.
/// Nothing that identifies the author is collected: no email, no phone, no IP.
/// <see cref="DisplayName"/> is a pseudonym the author chose, and may be empty.
/// </summary>
public class Story
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string DisplayName { get; set; } = string.Empty;
    public string? AgeRange { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;

    /// <summary>The visitor ticked the publication-consent box. Submissions without it are refused.</summary>
    public bool Consent { get; set; }

    public StoryStatus Status { get; set; } = StoryStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    /// <summary>Free-text note the moderator leaves for the record. Never returned publicly.</summary>
    public string? ModeratorNote { get; set; }

    /// <summary>How many visitors flagged this story. Moderators sort by this.</summary>
    public int ReportCount { get; set; }
}

/// <summary>A message from the contact form. Held only so the team can reply.</summary>
public class ContactMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string? Name { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? Subject { get; set; }
    public string Body { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool Handled { get; set; }
}
