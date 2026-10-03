using System.ComponentModel.DataAnnotations;
using System.Threading.RateLimiting;
using BetterTogether.Api;
using BetterTogether.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=bettertogether.db"));

// The browser origins allowed to call this API. Set "Cors:Origins" in appsettings.
var allowedOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>()
                     ?? ["http://localhost:5173"];

builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Submissions are rate limited per IP so one visitor cannot flood moderation.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("submit", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10) }));
});

var app = builder.Build();

// ---------------------------------------------------------------------------
// Startup checks
// ---------------------------------------------------------------------------

// ponytail: EnsureCreated, no migrations. Fine while the two tables are stable.
// If you CHANGE a model, this will NOT alter an existing database — delete the
// .db file in development, or switch to EF migrations (see Docs/BACKEND-GUIDE.md).
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreated();
}

var adminKey = app.Configuration["Admin:ApiKey"];
if (!app.Environment.IsDevelopment() && string.IsNullOrWhiteSpace(adminKey))
{
    // Refuse to run an unprotected moderation API in production.
    throw new InvalidOperationException(
        "Admin:ApiKey is not configured. Set it before running outside Development.");
}

app.UseCors();
app.UseRateLimiter();

// ---------------------------------------------------------------------------
// Public endpoints
// ---------------------------------------------------------------------------

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

/// Approved stories only. Pending and rejected submissions never leave the server.
app.MapGet("/api/stories", async (AppDbContext db) =>
{
    var stories = await db.Stories
        .Where(s => s.Status == StoryStatus.Approved)
        .OrderByDescending(s => s.ReviewedAt)
        .Select(s => new StoryView(
            s.Id,
            s.DisplayName,
            s.AgeRange,
            s.Title,
            s.Body,
            s.ReviewedAt ?? s.CreatedAt))
        .ToListAsync();

    return Results.Ok(stories);
});

/// Accepts a submission and parks it as Pending. Nothing is ever auto-published.
app.MapPost("/api/stories", async (StorySubmission submission, AppDbContext db) =>
{
    if (Validate(submission) is { } problem) return problem;

    if (!submission.Consent)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["consent"] = ["Publication consent is required."],
        });
    }

    var story = new Story
    {
        DisplayName = submission.DisplayName?.Trim() ?? string.Empty,
        AgeRange = string.IsNullOrWhiteSpace(submission.AgeRange) ? null : submission.AgeRange.Trim(),
        Title = submission.Title.Trim(),
        Body = submission.Body.Trim(),
        Consent = true,
        Status = StoryStatus.Pending,
    };

    db.Stories.Add(story);
    await db.SaveChangesAsync();

    // The new id is intentionally not returned: nothing public exists yet.
    return Results.Accepted();
}).RequireRateLimiting("submit");

/// Lets a reader flag a published story. Increments a counter moderators sort by.
app.MapPost("/api/stories/{id:guid}/report", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null || story.Status != StoryStatus.Approved) return Results.NotFound();

    story.ReportCount++;
    await db.SaveChangesAsync();
    return Results.Accepted();
}).RequireRateLimiting("submit");

app.MapPost("/api/contact", async (ContactSubmission submission, AppDbContext db) =>
{
    if (Validate(submission) is { } problem) return problem;

    db.ContactMessages.Add(new ContactMessage
    {
        Name = submission.Name?.Trim(),
        Email = submission.Email.Trim(),
        Subject = submission.Subject?.Trim(),
        Body = submission.Message.Trim(),
    });
    await db.SaveChangesAsync();

    return Results.Accepted();
}).RequireRateLimiting("submit");

// ---------------------------------------------------------------------------
// Moderation endpoints — every one of them behind the X-Admin-Key header
// ---------------------------------------------------------------------------

var admin = app.MapGroup("/api/admin").AddEndpointFilter(async (context, next) =>
{
    var provided = context.HttpContext.Request.Headers["X-Admin-Key"].ToString();
    var expected = context.HttpContext.RequestServices
        .GetRequiredService<IConfiguration>()["Admin:ApiKey"];

    if (string.IsNullOrWhiteSpace(expected) || provided != expected) return Results.Unauthorized();

    return await next(context);
});

/// The moderation queue. `status` is pending | approved | rejected.
admin.MapGet("/stories", async (AppDbContext db, string status = "pending") =>
{
    if (!Enum.TryParse<StoryStatus>(status, true, out var parsed)) return Results.BadRequest();

    var stories = await db.Stories
        .Where(s => s.Status == parsed)
        .OrderByDescending(s => s.ReportCount).ThenBy(s => s.CreatedAt)
        .Select(s => new StoryAdminView(
            s.Id, s.DisplayName, s.AgeRange, s.Title, s.Body,
            s.Status.ToString(), s.CreatedAt, s.ReviewedAt, s.ReportCount, s.ModeratorNote))
        .ToListAsync();

    return Results.Ok(stories);
});

/// Publishes a story. This is the ONLY way a story becomes publicly visible.
admin.MapPost("/stories/{id:guid}/approve", (Guid id, ModerationDecision? decision, AppDbContext db) =>
    Decide(id, StoryStatus.Approved, decision?.Note, db));

admin.MapPost("/stories/{id:guid}/reject", (Guid id, ModerationDecision? decision, AppDbContext db) =>
    Decide(id, StoryStatus.Rejected, decision?.Note, db));

/// Removes a story for good — used when an author asks for their story to be deleted.
admin.MapDelete("/stories/{id:guid}", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();

    db.Stories.Remove(story);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

admin.MapGet("/contact", async (AppDbContext db) =>
    Results.Ok(await db.ContactMessages.OrderByDescending(m => m.CreatedAt).ToListAsync()));

admin.MapPost("/contact/{id:guid}/handled", async (Guid id, AppDbContext db) =>
{
    var message = await db.ContactMessages.FindAsync(id);
    if (message is null) return Results.NotFound();

    message.Handled = true;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// <summary>Runs the DataAnnotations on a request record. Returns null when it is valid.</summary>
static IResult? Validate<T>(T model) where T : notnull
{
    var results = new List<ValidationResult>();
    if (Validator.TryValidateObject(model, new ValidationContext(model), results, true)) return null;

    return Results.ValidationProblem(results
        .SelectMany(result => result.MemberNames.DefaultIfEmpty(""), (result, name) => (name, result.ErrorMessage))
        .GroupBy(pair => pair.name)
        .ToDictionary(group => group.Key, group => group.Select(pair => pair.ErrorMessage ?? "Invalid").ToArray()));
}

static async Task<IResult> Decide(Guid id, StoryStatus status, string? note, AppDbContext db)
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();

    story.Status = status;
    story.ReviewedAt = DateTime.UtcNow;
    story.ModeratorNote = note;
    await db.SaveChangesAsync();

    return Results.NoContent();
}
