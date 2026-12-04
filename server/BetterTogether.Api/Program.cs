using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;
using BetterTogether.Api;
using BetterTogether.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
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

// Nginx is the only public entry point and proxies to Kestrel over loopback.
// Process its client IP and HTTPS headers so rate limiting and URL handling use
// the original request rather than Nginx's 127.0.0.1 connection.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
});

// Submissions are rate limited per IP so one visitor cannot flood moderation.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("submit", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10) }));
    // Guests may try Noor (the browser offers 3 questions before asking them to sign in);
    // this per-IP cap is the real limit on what a guest can spend.
    options.AddPolicy("noor", context => context.User.FindFirstValue("sub") is { } sub
        ? RateLimitPartition.GetFixedWindowLimiter("user:" + sub,
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(10) })
        : RateLimitPartition.GetFixedWindowLimiter(
            "guest:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 6, Window = TimeSpan.FromHours(1) }));
    options.AddPolicy("speech", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirstValue("sub")
            ?? context.Connection.RemoteIpAddress?.ToString()
            ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(10) }));
    options.AddPolicy("chats", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirstValue("sub")
            ?? context.Connection.RemoteIpAddress?.ToString()
            ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(10) }));
});

// Encrypts saved Noor chats at rest. The key ring lives outside the database, so a copied
// db file or backup alone is unreadable. Losing the keys folder makes saved chats
// unreadable too (at most 30 days of history): keep and back it up separately.
builder.Services.AddDataProtection()
    .SetApplicationName("BetterTogether")
    .PersistKeysToFileSystem(new DirectoryInfo(
        builder.Configuration["DataProtection:KeysPath"]
        ?? Path.Combine(builder.Environment.ContentRootPath, "keys")));

// Deletes Noor chats 30 days after their last message.
builder.Services.AddHostedService<ChatRetention>();

// Sign-in is Clerk. The browser sends its Clerk session token as a Bearer token;
// we verify it against the instance's published keys (found via Clerk:Issuer).
// With no issuer configured no token can validate, so every admin call is 401.
var clerkIssuer = builder.Configuration["Clerk:Issuer"]?.TrimEnd('/');

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = clerkIssuer;
        options.MapInboundClaims = false; // keep Clerk's claim names: "sub", "role"
        options.TokenValidationParameters.ValidIssuer = clerkIssuer;
        options.TokenValidationParameters.ValidateAudience = false; // Clerk session tokens carry no aud
        options.TokenValidationParameters.RoleClaimType = "role";
        options.Events = new JwtBearerEvents
        {
            // Clerk's recommended check: the token was minted for one of our own origins.
            OnTokenValidated = context =>
            {
                var azp = context.Principal?.FindFirstValue("azp");
                if (azp is not null && !allowedOrigins.Contains(azp)) context.Fail("Unexpected azp claim.");
                return Task.CompletedTask;
            },
        };
    });

// The "role" claim comes from Clerk's session token template:
// { "role": "{{user.public_metadata.role}}" }. A missing role is never admin.
builder.Services.AddAuthorizationBuilder().AddPolicy("Admin", policy => policy.RequireRole("admin"));

// Clerk's Backend API, for user management. The secret key never leaves the server.
builder.Services.AddHttpClient("clerk", client =>
{
    client.BaseAddress = new Uri("https://api.clerk.com/v1/");
    client.DefaultRequestHeaders.Authorization = new("Bearer", builder.Configuration["Clerk:SecretKey"]);
});

// OpenRouter, for the tracker's AI coping tips. Set "OpenRouter:ApiKey" with
// `dotnet user-secrets` (or env OpenRouter__ApiKey). Without it that endpoint answers 503.
builder.Services.AddHttpClient("openrouter", client =>
{
    client.BaseAddress = new Uri("https://openrouter.ai/api/v1/");
    client.Timeout = TimeSpan.FromSeconds(30);
    client.DefaultRequestHeaders.Authorization = new("Bearer", builder.Configuration["OpenRouter:ApiKey"]);
});
// Google Cloud Text-to-Speech, for Noor's voice. Set "GoogleTts:ApiKey" with
// `dotnet user-secrets` (or env GoogleTts__ApiKey). Without it /api/noor/speech answers 503
// and the browser reads the answer with the device's own voice instead.
builder.Services.AddHttpClient("googletts", client =>
{
    client.BaseAddress = new Uri("https://texttospeech.googleapis.com/v1/");
    client.Timeout = TimeSpan.FromSeconds(15);
    client.DefaultRequestHeaders.Add("X-Goog-Api-Key", builder.Configuration["GoogleTts:ApiKey"] ?? "");
});
builder.Services.AddHttpClient<NoorService>(client =>
{
    client.BaseAddress = new Uri("https://openrouter.ai/api/v1/");
    client.Timeout = TimeSpan.FromSeconds(30);
});

var app = builder.Build();

// ---------------------------------------------------------------------------
// Startup checks
// ---------------------------------------------------------------------------

// Apply schema changes at startup. The initial migration also recognizes the
// legacy EnsureCreated schema so existing installations keep their data.
using (var scope = app.Services.CreateScope())
{
   await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

// Refuse to run outside Development with admin endpoints that cannot authenticate anyone.
// DataProtection:KeysPath must point at a folder that survives redeploys, or saved chats are lost.
foreach (var setting in new[] { "Clerk:Issuer", "Clerk:SecretKey", "DataProtection:KeysPath" })
{
    if (!app.Environment.IsDevelopment() && string.IsNullOrWhiteSpace(app.Configuration[setting]))
    {
        throw new InvalidOperationException(
            $"{setting} is not configured. Set it before running outside Development.");
    }
}

app.UseForwardedHeaders();
app.UseCors();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.UseDefaultFiles();
app.UseStaticFiles();

// ---------------------------------------------------------------------------
// Public endpoints
// ---------------------------------------------------------------------------

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapPost("/api/noor", async (
    NoorRequest request, NoorService noor, CancellationToken cancellationToken) =>
{
    var question = request.Question?.Trim();
    if (string.IsNullOrEmpty(question))
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["question"] = ["A question is required."],
        });
    }

    var result = await noor.AnswerAsync(request with { Question = question }, cancellationToken);
    return result.Status switch
    {
        NoorCallStatus.Success => Results.Ok(new { text = result.Text }),
        NoorCallStatus.NotConfigured => Results.Problem(
            "Noor's model is not configured.", statusCode: StatusCodes.Status503ServiceUnavailable),
        _ => Results.Problem(
            "Noor's model provider request failed.", statusCode: StatusCodes.Status502BadGateway),
    };
}).RequireRateLimiting("noor");

// Noor's voice: one fixed voice per language on every device. The text is sent to Google
// to be spoken and is not stored or logged here. Mirrored in client/api/noorSpeech.ts.
app.MapPost("/api/noor/speech", async (
    SpeechRequest request, IHttpClientFactory http, IConfiguration config, CancellationToken cancellationToken) =>
{
    var text = request.Text?.Trim();
    if (string.IsNullOrEmpty(text))
    {
        return Results.ValidationProblem(new Dictionary<string, string[]> { ["text"] = ["Text is required."] });
    }
    if (string.IsNullOrWhiteSpace(config["GoogleTts:ApiKey"]))
    {
        return Results.Problem("Noor's voice is not configured.", statusCode: StatusCodes.Status503ServiceUnavailable);
    }

    // Arabic letters anywhere = the Arabic voice; Noor answers in the language of the question.
    var arabic = text.Any(c => c >= '؀' && c <= 'ۿ');
    try
    {
        using var response = await http.CreateClient("googletts").PostAsJsonAsync("text:synthesize", new
        {
            input = new { text = text[..Math.Min(text.Length, 2000)] }, // Google allows 5000 bytes
            // Chirp 3 HD "Aoede" (female) exists in both languages: one voice for Noor everywhere.
            voice = arabic
                ? new { languageCode = "ar-XA", name = "ar-XA-Chirp3-HD-Aoede" }
                : new { languageCode = "en-US", name = "en-US-Chirp3-HD-Aoede" },
            audioConfig = new { audioEncoding = "MP3" },
        }, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            app.Logger.LogWarning("Google TTS returned {StatusCode}.", response.StatusCode);
            return Results.Problem("Noor's voice provider request failed.", statusCode: StatusCodes.Status502BadGateway);
        }

        var audio = (await response.Content.ReadFromJsonAsync<JsonElement>(cancellationToken))
            .GetProperty("audioContent").GetString();
        return Results.File(Convert.FromBase64String(audio!), "audio/mpeg");
    }
    catch (Exception exception) when (exception is HttpRequestException or JsonException or KeyNotFoundException or TaskCanceledException)
    {
        app.Logger.LogWarning(exception, "The Noor voice request failed.");
        return Results.Problem("Noor's voice provider request failed.", statusCode: StatusCodes.Status502BadGateway);
    }
}).RequireAuthorization().RequireRateLimiting("speech");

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

/// The approved stories an admin pinned to the home page, in the order they were pinned.
app.MapGet("/api/stories/featured", async (AppDbContext db) =>
{
    var stories = await db.Stories
        .Where(s => s.Status == StoryStatus.Approved && s.FeaturedAt != null)
        .OrderBy(s => s.FeaturedAt)
        .Take(MaxFeatured)
        .Select(s => new StoryView(s.Id, s.DisplayName, s.AgeRange, s.Title, s.Body, s.ReviewedAt ?? s.CreatedAt))
        .ToListAsync();
    return Results.Ok(stories);
});

/// Accepts a submission from a signed-in user and parks it as Pending. Nothing is ever auto-published.
/// The real name is looked up in Clerk (not taken from the form) so moderators know who wrote it,
/// even when the author asked to stay anonymous in public.
app.MapPost("/api/stories", async (
    StorySubmission submission, ClaimsPrincipal user, AppDbContext db, IHttpClientFactory http, IConfiguration config) =>
{
    if (StoryInputProblem(submission) is { } problem) return problem;

    var userId = user.FindFirstValue("sub")!;
    var story = new Story
    {
        UserId = userId,
        AuthorName = await ClerkName(http, config, userId),
        Consent = true,
        Status = StoryStatus.Pending,
    };
    ApplyStory(story, submission);
    story.UpdatedAt = null;

    db.Stories.Add(story);
    await db.SaveChangesAsync();
    return Results.Ok(ToMyStory(story));
}).RequireAuthorization().RequireRateLimiting("submit");

// --- My stories: the author's own submissions, editable while pending or returned for changes ---
var myStories = app.MapGroup("/api/stories/mine").RequireAuthorization();

myStories.MapGet("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var rows = await db.Stories
        .Where(s => s.UserId == userId)
        .OrderByDescending(s => s.CreatedAt)
        .ToListAsync();
    return Results.Ok(rows.Select(ToMyStory));
});

myStories.MapPut("{id:guid}", async (Guid id, StorySubmission input, ClaimsPrincipal user, AppDbContext db) =>
{
    if (StoryInputProblem(input) is { } problem) return problem;

    var userId = user.FindFirstValue("sub");
    var story = await db.Stories.FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);
    if (story is null) return Results.NotFound();
    if (!AuthorCanChange(story)) return Results.Conflict();   // approved or rejected: locked

    ApplyStory(story, input);
    // Editing a returned story is resending it. The moderator's note stays, so the next
    // reviewer can see what was asked for.
    story.Status = StoryStatus.Pending;
    await db.SaveChangesAsync();
    return Results.Ok(ToMyStory(story));
});

myStories.MapDelete("{id:guid}", async (Guid id, ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var story = await db.Stories.FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId);
    if (story is null) return Results.NotFound();
    if (!AuthorCanChange(story)) return Results.Conflict();

    db.Stories.Remove(story);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

/// Lets a reader flag a published story. Increments a counter moderators sort by.
app.MapPost("/api/stories/{id:guid}/report", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null || story.Status != StoryStatus.Approved) return Results.NotFound();

    story.ReportCount++;
    await db.SaveChangesAsync();
    return Results.Accepted();
}).RequireRateLimiting("submit");

// --- Contact requests: signed-in users only, and each user sees ONLY their own ---
var contact = app.MapGroup("/api/contact").RequireAuthorization();

System.Linq.Expressions.Expression<Func<ContactMessage, ContactRequestView>> toView = m => new ContactRequestView(
    m.Id, m.Name ?? "", m.Email, m.Subject ?? "", m.Body, m.CreatedAt, m.UpdatedAt, m.Handled,
    m.SeenAt, m.Reply, m.RepliedAt);
var toViewNow = toView.Compile();

contact.MapGet("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var rows = await db.ContactMessages
        .Where(m => m.UserId == userId)
        .OrderByDescending(m => m.CreatedAt)
        .Select(toView)
        .ToListAsync();
    return Results.Ok(rows);
});

contact.MapPost("", async (ContactSubmission submission, ClaimsPrincipal user, AppDbContext db) =>
{
    if (Validate(submission) is { } problem) return problem;

    var message = new ContactMessage
    {
        UserId = user.FindFirstValue("sub")!,
        Name = submission.Name.Trim(),
        Email = submission.Email.Trim(),
        Subject = submission.Subject.Trim(),
        Body = submission.Message.Trim(),
    };
    db.ContactMessages.Add(message);
    await db.SaveChangesAsync();

    return Results.Ok(toViewNow(message));
}).RequireRateLimiting("submit");

/// Edits a request. Only its sender can, and only until the team has handled it.
contact.MapPut("{id:guid}", async (Guid id, ContactSubmission input, ClaimsPrincipal user, AppDbContext db) =>
{
    if (Validate(input) is { } problem) return problem;

    var userId = user.FindFirstValue("sub");
    var message = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id && m.UserId == userId);
    if (message is null) return Results.NotFound();
    if (message.Handled) return Results.Conflict();

    message.Name = input.Name.Trim();
    message.Email = input.Email.Trim();
    message.Subject = input.Subject.Trim();
    message.Body = input.Message.Trim();
    message.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();

    return Results.Ok(toViewNow(message));
});

/// Withdraws a request for good, while it is still waiting. Once the team has answered it,
/// it is part of the record. Someone else's id is simply "not found".
contact.MapDelete("{id:guid}", async (Guid id, ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var message = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id && m.UserId == userId);
    if (message is null) return Results.NotFound();
    if (message.Handled) return Results.Conflict();

    db.ContactMessages.Remove(message);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

// --- Notifications: signed-in users only, each sees ONLY their own ---
var notifications = app.MapGroup("/api/notifications").RequireAuthorization();

/// The newest notifications, read or not. The bell counts the unread ones itself.
notifications.MapGet("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var rows = await db.Notifications
        .Where(n => n.UserId == userId)
        .OrderByDescending(n => n.CreatedAt)
        .Take(30)
        .Select(n => new NotificationView(n.Id, n.Kind, n.RefId, n.Title, n.CreatedAt, n.ReadAt != null))
        .ToListAsync();
    return Results.Ok(rows);
});

notifications.MapPost("{id:guid}/read", async (Guid id, ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    await db.Notifications
        .Where(n => n.Id == id && n.UserId == userId && n.ReadAt == null)
        .ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, DateTime.UtcNow));
    return Results.NoContent();
});

notifications.MapPost("read-all", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    await db.Notifications
        .Where(n => n.UserId == userId && n.ReadAt == null)
        .ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, DateTime.UtcNow));
    return Results.NoContent();
});

// ---------------------------------------------------------------------------
// Admin endpoints — every one of them needs a Clerk session with role "admin".
// No token: 401. A valid token without the admin role: 403.
// ---------------------------------------------------------------------------

var admin = app.MapGroup("/api/admin").RequireAuthorization("Admin");

/// The moderation queue. `status` is all | pending | approved | rejected.
admin.MapGet("/stories", async (AppDbContext db, string status = "all") =>
{
    var query = db.Stories.AsQueryable();
    if (status != "all")
    {
        if (!Enum.TryParse<StoryStatus>(status, true, out var parsed)) return Results.BadRequest();
        query = query.Where(s => s.Status == parsed);
    }

    var stories = await query
        .OrderByDescending(s => s.ReportCount).ThenByDescending(s => s.CreatedAt)
        .ToListAsync();
    return Results.Ok(stories.Select(ToAdminStory));
});

/// Publishes a story. This is the ONLY way a story becomes publicly visible.
admin.MapPost("/stories/{id:guid}/approve", (Guid id, AppDbContext db) =>
    Decide(id, StoryStatus.Approved, null, db));

/// Declines a story for good. The reason is required and shown to the author.
admin.MapPost("/stories/{id:guid}/reject", async (Guid id, RejectDecision decision, AppDbContext db) =>
    Validate(decision) ?? await Decide(id, StoryStatus.Rejected, decision.Note.Trim(), db));

/// Sends a story back to its author with what to change. Editing it puts it back in the queue.
admin.MapPost("/stories/{id:guid}/return", async (Guid id, RejectDecision decision, AppDbContext db) =>
    Validate(decision) ?? await Decide(id, StoryStatus.Returned, decision.Note.Trim(), db));

/// Fixes an ANONYMOUS story's text (typos, identifying details). A story published under the
/// author's name is never rewritten by someone else: 409. Rejected stories are closed.
admin.MapPut("/stories/{id:guid}", async (Guid id, StoryModeratorEdit input, AppDbContext db) =>
{
    if (Validate(input) is { } problem) return problem;

    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();
    if (!story.IsAnonymous || story.Status == StoryStatus.Rejected) return Results.Conflict();

    story.AgeRange = string.IsNullOrWhiteSpace(input.AgeRange) ? null : input.AgeRange.Trim();
    story.Title = input.Title.Trim();
    story.Body = input.Body.Trim();
    story.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(ToAdminStory(story));
});

/// Pins a published story to the home page slider. At most MaxFeatured at a time.
admin.MapPost("/stories/{id:guid}/feature", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();
    if (story.Status != StoryStatus.Approved) return Results.Conflict();
    if (story.FeaturedAt is null)
    {
        var pinned = await db.Stories.CountAsync(s => s.Status == StoryStatus.Approved && s.FeaturedAt != null);
        if (pinned >= MaxFeatured)
            return Results.Problem($"At most {MaxFeatured} stories can be on the home page.",
                statusCode: StatusCodes.Status422UnprocessableEntity);
        story.FeaturedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
    }
    return Results.Ok(ToAdminStory(story));
});

admin.MapDelete("/stories/{id:guid}/feature", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();
    story.FeaturedAt = null;
    await db.SaveChangesAsync();
    return Results.Ok(ToAdminStory(story));
});

/// Removes a story for good — used when an author asks for their story to be deleted.
admin.MapDelete("/stories/{id:guid}", async (Guid id, AppDbContext db) =>
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();

    db.Stories.Remove(story);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

/// Every user's requests, newest first.
admin.MapGet("/contact", async (AppDbContext db) =>
    Results.Ok(await db.ContactMessages.OrderByDescending(m => m.CreatedAt).Select(toView).ToListAsync()));

/// An admin opened it: it leaves the "new" queue. Only the first open is kept.
admin.MapPost("/contact/{id:guid}/seen", async (Guid id, AppDbContext db) =>
{
    await db.ContactMessages
        .Where(m => m.Id == id && m.SeenAt == null)
        .ExecuteUpdateAsync(s => s.SetProperty(m => m.SeenAt, DateTime.UtcNow));
    return Results.NoContent();
});

/// Answers a request. One reply each: after it the request is closed for both sides,
/// and its sender is notified.
admin.MapPost("/contact/{id:guid}/reply", async (Guid id, ContactReply input, AppDbContext db) =>
{
    if (Validate(input) is { } problem) return problem;

    var message = await db.ContactMessages.FindAsync(id);
    if (message is null) return Results.NotFound();
    if (message.Handled) return Results.Conflict();   // another admin got there first

    var now = DateTime.UtcNow;
    message.Reply = input.Reply.Trim();
    message.RepliedAt = now;
    message.SeenAt ??= now;
    message.Handled = true;
    // Requests from before sign-in was required have no owner to tell.
    if (message.UserId != "")
    {
        db.Notifications.Add(new Notification
        {
            UserId = message.UserId,
            Kind = NotificationKinds.ContactAnswered,
            RefId = message.Id,
            Title = message.Subject ?? "",
        });
    }
    await db.SaveChangesAsync();
    return Results.Ok(toViewNow(message));
});

/// Rewrites an existing reply. No new notification; the sender just sees the new text.
admin.MapPut("/contact/{id:guid}/reply", async (Guid id, ContactReply input, AppDbContext db) =>
{
    if (Validate(input) is { } problem) return problem;

    var message = await db.ContactMessages.FindAsync(id);
    if (message is null) return Results.NotFound();
    if (!message.Handled) return Results.Conflict();  // nothing to edit yet

    message.Reply = input.Reply.Trim();
    await db.SaveChangesAsync();
    return Results.Ok(toViewNow(message));
});

// --- User management, through Clerk's Backend API ---------------------------

var clerkJson = new JsonSerializerOptions(JsonSerializerDefaults.Web)
{
    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
};
const int usersPerPage = 50;

/// Registered users, newest first, with the role each one holds.
admin.MapGet("/users", async (IHttpClientFactory http, IConfiguration config, int offset = 0) =>
{
    if (string.IsNullOrWhiteSpace(config["Clerk:SecretKey"])) return ClerkNotConfigured();

    var clerk = http.CreateClient("clerk");
    try
    {
        var users = await clerk.GetFromJsonAsync<List<ClerkUser>>(
            $"users?limit={usersPerPage}&offset={Math.Max(0, offset)}&order_by=-created_at", clerkJson);
        var count = await clerk.GetFromJsonAsync<ClerkCount>("users/count", clerkJson);

        return Results.Ok(new UserPage(users!.Select(ToAdminView).ToList(), count!.TotalCount));
    }
    catch (HttpRequestException)
    {
        return Results.Problem("Clerk's Backend API request failed.", statusCode: StatusCodes.Status502BadGateway);
    }
});

/// Grants or removes admin. Written to publicMetadata, which only the secret key can change.
admin.MapPut("/users/{id}/role", async (
    string id, RoleChange change, ClaimsPrincipal caller, IHttpClientFactory http, IConfiguration config) =>
{
    if (Validate(change) is { } problem) return problem;
    if (string.IsNullOrWhiteSpace(config["Clerk:SecretKey"])) return ClerkNotConfigured();

    // Clerk user ids only — the id goes into a Backend API path.
    if (!ClerkUserId().IsMatch(id)) return Results.NotFound();

    // Nobody changes their own role: an admin cannot lock themselves out by accident.
    if (id == caller.FindFirstValue("sub"))
    {
        return Results.Problem("You cannot change your own role.", statusCode: StatusCodes.Status409Conflict);
    }
     
    var response = await http.CreateClient("clerk").PatchAsJsonAsync(
        $"users/{id}/metadata", new { public_metadata = new { role = change.Role } });

    if (response.StatusCode == HttpStatusCode.NotFound) return Results.NotFound();
    if (!response.IsSuccessStatusCode)
    {
        return Results.Problem("Clerk rejected the update.", statusCode: StatusCodes.Status502BadGateway);
    }
    return Results.NoContent();
});

// --- Symptom tracker: signed-in users only, and each user sees ONLY their own rows ---
var tracker = app.MapGroup("/api/symptom-entries").RequireAuthorization();

tracker.MapGet("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var rows = await db.SymptomEntries
        .Where(e => e.UserId == userId)
        .OrderByDescending(e => e.Date)
        .Select(e => new SymptomEntryView(e.Id, e.Date, e.Symptom, e.CustomSymptom, e.Intensity, e.SleepImpact, e.Notes))
        .ToListAsync();
    return Results.Ok(rows);
});

tracker.MapPost("", async (SymptomEntryInput input, ClaimsPrincipal user, AppDbContext db) =>
{
    if (Validate(input) is { } problem) return problem;

    var entry = new SymptomEntry
    {
        UserId = user.FindFirstValue("sub")!,
        Date = input.Date,
        Symptom = input.Symptom,
        CustomSymptom = input.CustomSymptom?.Trim(),
        Intensity = input.Intensity,
        SleepImpact = input.SleepImpact,
        Notes = input.Notes.Trim(),
    };
    db.SymptomEntries.Add(entry);
    await db.SaveChangesAsync();
    return Results.Ok(new SymptomEntryView(entry.Id, entry.Date, entry.Symptom, entry.CustomSymptom, entry.Intensity, entry.SleepImpact, entry.Notes));
});

tracker.MapDelete("{id:guid}", async (Guid id, ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var deleted = await db.SymptomEntries.Where(e => e.Id == id && e.UserId == userId).ExecuteDeleteAsync();
    return deleted == 0 ? Results.NotFound() : Results.NoContent();
});

tracker.MapDelete("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    await db.SymptomEntries.Where(e => e.UserId == userId).ExecuteDeleteAsync();
    // The advice is derived from those entries, so it goes with them.
    await db.SymptomAdvices.Where(a => a.UserId == userId).ExecuteDeleteAsync();
    return Results.NoContent();
});

/// The caller's saved advice (both languages), or 204 when none was generated yet.
/// `Stale` = their last-30-days entries are no longer the ones it was written from.
tracker.MapGet("advice", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub")!;
    var saved = await db.SymptomAdvices.FindAsync(userId);
    if (saved is null) return Results.NoContent();

    var (_, fingerprint) = await RecentEntries(db, userId);
    return Results.Ok(ToAdviceView(saved, saved.Fingerprint != fingerprint));
});

/// Writes fresh advice in Arabic AND English from the caller's last 30 days and saves it,
/// so a language switch just shows the other text. Only per-symptom counts and intensities
/// go to the model: no notes, no dates, nothing that identifies the user.
tracker.MapPost("advice", async (
    ClaimsPrincipal user, AppDbContext db, IHttpClientFactory http, IConfiguration config) =>
{
    if (string.IsNullOrWhiteSpace(config["OpenRouter:ApiKey"]))
        return Results.Problem("OpenRouter:ApiKey is not configured.", statusCode: StatusCodes.Status503ServiceUnavailable);

    var userId = user.FindFirstValue("sub")!;
    var (entries, fingerprint) = await RecentEntries(db, userId);
    if (entries.Count == 0) return Results.BadRequest("No entries in the last 30 days.");

    var log = string.Join("\n", entries
        .GroupBy(e => e.Symptom == "other" && !string.IsNullOrWhiteSpace(e.CustomSymptom) ? e.CustomSymptom! : e.Symptom)
        .OrderByDescending(g => g.Count())
        .Select(g => $"- {g.Key}: {g.Count()} times, average intensity {g.Average(e => e.Intensity):0.#}/10, " +
                     $"max {g.Max(e => e.Intensity)}/10, sleep affected {g.Count(e => e.SleepImpact != "none")} times"));

    try
    {
        var client = http.CreateClient("openrouter");
        var ar = GenerateTips(client, log, "Arabic");
        var en = GenerateTips(client, log, "English");
        await Task.WhenAll(ar, en);

        var saved = await db.SymptomAdvices.FindAsync(userId);
        if (saved is null) db.SymptomAdvices.Add(saved = new SymptomAdvice { UserId = userId });
        saved.Fingerprint = fingerprint;
        saved.GeneratedAt = DateTime.UtcNow;
        saved.TipsAr = JsonSerializer.Serialize(ar.Result);
        saved.TipsEn = JsonSerializer.Serialize(en.Result);
        await db.SaveChangesAsync();

        return Results.Ok(ToAdviceView(saved, stale: false));
    }
    catch (Exception) // network, timeout, non-2xx, or an unexpected response shape
    {
        return Results.Problem("The AI model request failed.", statusCode: StatusCodes.Status502BadGateway);
    }
}).RequireRateLimiting("submit");

// ---------------------------------------------------------------------------
// Noor chat history (signed-in users; only ever the caller's own chats)
// ---------------------------------------------------------------------------

// Conversations are health data. The owner is always the token's "sub", never the body;
// someone else's chat, or an expired one, is simply "not found". Text is encrypted at rest.
var chats = app.MapGroup("/api/chats")
    .RequireAuthorization()
    .RequireRateLimiting("chats")
    .WithMetadata(new RequestSizeLimitAttribute(64 * 1024))
    .AddEndpointFilter(async (context, next) =>
    {
        context.HttpContext.Response.Headers.CacheControl = "no-store";
        return await next(context);
    });

chats.MapGet("", async (ClaimsPrincipal user, AppDbContext db, IDataProtectionProvider dp) =>
{
    var userId = user.FindFirstValue("sub");
    var cutoff = ChatRetention.Cutoff();
    var rows = await db.ChatSessions
        .Where(c => c.UserId == userId && c.UpdatedAt >= cutoff)
        .OrderByDescending(c => c.UpdatedAt)
        .Take(ChatLimits.ChatsPerUser)
        .Select(c => new { c.Id, c.Title, c.UpdatedAt })
        .ToListAsync();

    var protector = ChatProtector(dp);
    return Results.Ok(rows
        .Select(c => (c, title: TryUnprotect(protector, c.Title)))
        .Where(pair => pair.title is not null)
        .Select(pair => new ChatSummaryView(pair.c.Id, pair.title!, AsUtc(pair.c.UpdatedAt))));
});

chats.MapGet("{id:guid}", async (Guid id, ClaimsPrincipal user, AppDbContext db, IDataProtectionProvider dp) =>
{
    var chat = await FindChat(db, id, user.FindFirstValue("sub"));
    var protector = ChatProtector(dp);
    var title = chat is null ? null : TryUnprotect(protector, chat.Title);
    var turns = chat is null ? null : ReadTurns(protector, chat);
    if (chat is null || title is null || turns is null) return Results.NotFound();
    return Results.Ok(new ChatView(chat.Id, title, AsUtc(chat.UpdatedAt), turns));
});

/// Starts a chat with its first turn. The title is the first question, made on the server.
chats.MapPost("", async (ChatTurnInput input, ClaimsPrincipal user, AppDbContext db, IDataProtectionProvider dp) =>
{
    if (ChatTurnProblem(input) is { } problem) return problem;

    var userId = user.FindFirstValue("sub")!;
    var turn = CleanTurn(input);
    var title = ChatTitle(turn.Question);
    var protector = ChatProtector(dp);
    var chat = new ChatSession
    {
        UserId = userId,
        Title = protector.Protect(title),
        TurnsJson = protector.Protect(JsonSerializer.Serialize(new List<ChatTurnInput> { turn })),
        TurnCount = 1,
    };
    db.ChatSessions.Add(chat);
    await db.SaveChangesAsync();

    // Keep the newest chats only, so one account cannot grow without bound.
    var overflow = await db.ChatSessions
        .Where(c => c.UserId == userId)
        .OrderByDescending(c => c.UpdatedAt)
        .Skip(ChatLimits.ChatsPerUser)
        .Select(c => c.Id)
        .ToListAsync();
    if (overflow.Count > 0) await db.ChatSessions.Where(c => overflow.Contains(c.Id)).ExecuteDeleteAsync();

    return Results.Ok(new ChatSummaryView(chat.Id, title, AsUtc(chat.UpdatedAt)));
});

chats.MapPost("{id:guid}/turns", async (
    Guid id, ChatTurnInput input, ClaimsPrincipal user, AppDbContext db, IDataProtectionProvider dp) =>
{
    if (ChatTurnProblem(input) is { } problem) return problem;

    var chat = await FindChat(db, id, user.FindFirstValue("sub"));
    var protector = ChatProtector(dp);
    var turns = chat is null ? null : ReadTurns(protector, chat);
    if (chat is null || turns is null) return Results.NotFound();
    if (turns.Count >= ChatLimits.TurnsPerChat) return Results.Conflict();

    // ponytail: read-modify-write; two tabs appending to one chat at the same instant can
    // drop a turn. Add a concurrency token on ChatSession if that ever matters.
    turns.Add(CleanTurn(input));
    chat.TurnsJson = protector.Protect(JsonSerializer.Serialize(turns));
    chat.TurnCount = turns.Count;
    chat.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

chats.MapDelete("{id:guid}", async (Guid id, ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    var deleted = await db.ChatSessions.Where(c => c.Id == id && c.UserId == userId).ExecuteDeleteAsync();
    return deleted == 0 ? Results.NotFound() : Results.NoContent();
});

chats.MapDelete("", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = user.FindFirstValue("sub");
    await db.ChatSessions.Where(c => c.UserId == userId).ExecuteDeleteAsync();
    return Results.NoContent();
});

// The production deployment places the Vite build in wwwroot. Keep unknown API
// routes as real 404 responses, then let client-side routes load the SPA shell.
app.MapMethods(
    "/api/{**path}",
    ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    () => Results.NotFound());
app.MapFallbackToFile("index.html");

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

static IDataProtector ChatProtector(IDataProtectionProvider provider) => provider.CreateProtector("ChatHistory.v1");

/// <summary>Null when the text cannot be decrypted, e.g. the key ring was lost: the chat is then treated as gone.</summary>
static string? TryUnprotect(IDataProtector protector, string cipher)
{
    try { return protector.Unprotect(cipher); }
    catch (System.Security.Cryptography.CryptographicException) { return null; }
}

static List<ChatTurnInput>? ReadTurns(IDataProtector protector, ChatSession chat) =>
    TryUnprotect(protector, chat.TurnsJson) is { } json ? JsonSerializer.Deserialize<List<ChatTurnInput>>(json) : null;

/// <summary>The caller's own, unexpired chat — or null, whoever else's it is.</summary>
static Task<ChatSession?> FindChat(AppDbContext db, Guid id, string? userId)
{
    var cutoff = ChatRetention.Cutoff();
    return db.ChatSessions.FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId && c.UpdatedAt >= cutoff);
}

static IResult? ChatTurnProblem(ChatTurnInput input) =>
    Validate(input) ?? (input.MatchIds?.Any(id => string.IsNullOrEmpty(id) || id.Length > 200) == true
        ? Results.ValidationProblem(new Dictionary<string, string[]> { ["matchIds"] = ["Invalid excerpt id."] })
        : null);

static ChatTurnInput CleanTurn(ChatTurnInput input) => input with
{
    Question = input.Question.Trim(),
    Text = string.IsNullOrWhiteSpace(input.Text) ? null : input.Text.Trim(),
    MatchIds = input.MatchIds ?? [],
};

static string ChatTitle(string question)
{
    var title = Regex.Replace(question, @"\s+", " ").Trim();
    return title.Length <= 60 ? title : $"{title[..59]}…";
}

/// <summary>SQLite hands dates back without a kind; they were written as UTC, so say so on the wire.</summary>
static DateTime AsUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);

/// One decision per review: only a pending story can be approved, returned or rejected, and its
/// author is notified. Taking a published story down is a delete.
static async Task<IResult> Decide(Guid id, StoryStatus status, string? note, AppDbContext db)
{
    var story = await db.Stories.FindAsync(id);
    if (story is null) return Results.NotFound();
    if (story.Status != StoryStatus.Pending) return Results.Conflict();   // another admin got there first

    story.Status = status;
    story.ReviewedAt = DateTime.UtcNow;
    story.ModeratorNote = note;
    // Stories from before sign-in was required have no owner to tell.
    if (story.UserId != "")
    {
        db.Notifications.Add(new Notification
        {
            UserId = story.UserId,
            Kind = status switch
            {
                StoryStatus.Approved => NotificationKinds.StoryApproved,
                StoryStatus.Returned => NotificationKinds.StoryReturned,
                _ => NotificationKinds.StoryRejected,
            },
            RefId = story.Id,
            Title = story.Title,
        });
    }
    await db.SaveChangesAsync();

    return Results.Ok(ToAdminStory(story));
}

/// Model checks plus the rules DataAnnotations can't express. Null when valid.
static IResult? StoryInputProblem(StorySubmission input)
{
    if (Validate(input) is { } problem) return problem;

    var errors = new Dictionary<string, string[]>();
    if (!input.Consent) errors["consent"] = ["Publication consent is required."];
    if (!input.IsAnonymous && (input.DisplayName?.Trim().Length ?? 0) < 2)
        errors["displayName"] = ["A display name of at least 2 characters is required unless anonymous."];
    return errors.Count == 0 ? null : Results.ValidationProblem(errors);
}

/// Copies the author's input onto a story. An anonymous story never stores a public name.
static void ApplyStory(Story story, StorySubmission input)
{
    story.IsAnonymous = input.IsAnonymous;
    story.DisplayName = input.IsAnonymous ? "" : input.DisplayName!.Trim();
    story.AgeRange = string.IsNullOrWhiteSpace(input.AgeRange) ? null : input.AgeRange.Trim();
    story.Title = input.Title.Trim();
    story.Body = input.Body.Trim();
    story.UpdatedAt = DateTime.UtcNow;
}

/// The author can edit or withdraw a story until it is approved or rejected for good.
static bool AuthorCanChange(Story s) => s.Status is StoryStatus.Pending or StoryStatus.Returned;

static MyStoryView ToMyStory(Story s) => new(
    s.Id, s.DisplayName, s.AgeRange, s.Title, s.Body, s.IsAnonymous,
    s.Status.ToString().ToLowerInvariant(), s.CreatedAt, s.UpdatedAt, s.ReviewedAt, s.ModeratorNote);

static StoryAdminView ToAdminStory(Story s) => new(
    s.Id, s.AuthorName, s.IsAnonymous, s.DisplayName, s.AgeRange, s.Title, s.Body,
    s.Status.ToString().ToLowerInvariant(), s.CreatedAt, s.UpdatedAt, s.ReviewedAt, s.ReportCount, s.ModeratorNote,
    s.FeaturedAt != null);

/// The user's real name (or email) from Clerk's Backend API. Null when Clerk is not configured or fails:
/// the story is still accepted, moderators just see no name.
static async Task<string?> ClerkName(IHttpClientFactory http, IConfiguration config, string userId)
{
    if (string.IsNullOrWhiteSpace(config["Clerk:SecretKey"]) || !ClerkUserId().IsMatch(userId)) return null;
    try
    {
        var json = new JsonSerializerOptions(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };
        var user = await http.CreateClient("clerk").GetFromJsonAsync<ClerkUser>($"users/{userId}", json);
        if (user is null) return null;
        var name = $"{user.FirstName} {user.LastName}".Trim();
        return name != "" ? name
            : user.EmailAddresses.FirstOrDefault(e => e.Id == user.PrimaryEmailAddressId)?.EmailAddress;
    }
    catch (Exception) // network, timeout, non-2xx, unexpected shape
    {
        return null;
    }
}

static IResult ClerkNotConfigured() =>
    Results.Problem("Clerk:SecretKey is not configured.", statusCode: StatusCodes.Status503ServiceUnavailable);

/// Admin only on an exact "admin"; missing or anything else is a plain user.
static UserAdminView ToAdminView(ClerkUser user) => new(
    user.Id,
    user.FirstName,
    user.LastName,
    user.EmailAddresses.FirstOrDefault(email => email.Id == user.PrimaryEmailAddressId)?.EmailAddress,
    user.PublicMetadata.ValueKind == JsonValueKind.Object
        && user.PublicMetadata.TryGetProperty("role", out var role)
        && role.ValueKind == JsonValueKind.String
        && role.GetString() == "admin" ? "admin" : "user",
    DateTimeOffset.FromUnixTimeMilliseconds(user.CreatedAt).UtcDateTime,
    user.LastSignInAt is { } signedIn ? DateTimeOffset.FromUnixTimeMilliseconds(signedIn).UtcDateTime : null);

/// The caller's last 30 days of entries, plus a fingerprint of exactly which entries they are.
/// Advice is "stale" when its saved fingerprint no longer matches (added, deleted, or aged out).
static async Task<(List<SymptomEntry> Entries, string Fingerprint)> RecentEntries(AppDbContext db, string userId)
{
    var since = DateTime.UtcNow.AddDays(-30).ToString("yyyy-MM-dd");
    var entries = await db.SymptomEntries
        .Where(e => e.UserId == userId && string.Compare(e.Date, since) >= 0)
        .ToListAsync();
    var ids = string.Join(",", entries.Select(e => e.Id).Order());
    return (entries, Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(ids))));
}

static SymptomAdviceView ToAdviceView(SymptomAdvice a, bool stale) => new(
    JsonSerializer.Deserialize<List<string>>(a.TipsAr) ?? [],
    JsonSerializer.Deserialize<List<string>>(a.TipsEn) ?? [],
    DateTime.SpecifyKind(a.GeneratedAt, DateTimeKind.Utc),
    stale);

/// One OpenRouter call: the model's bullet list as plain strings.
static async Task<List<string>> GenerateTips(HttpClient client, string log, string language)
{
    var response = await client.PostAsJsonAsync("chat/completions", new
    {
        model = "google/gemini-3.1-flash-lite",
        temperature = 0.3,
        max_tokens = 700,
        messages = new object[]
        {
            new { role = "system", content = AdvicePrompt(language) },
            new { role = "user", content = $"My symptom log for the last 30 days:\n{log}" },
        },
    });
    response.EnsureSuccessStatusCode();

    var data = await response.Content.ReadFromJsonAsync<JsonElement>();
    var text = data.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "";
    return text.Split('\n')
        .Select(line => Program.BulletPrefix().Replace(line.Trim(), "").Trim())
        .Where(line => line.Length > 0)
        .ToList();
}

/// The tracker's AI prompt. Coping steps only: the tracker promises no diagnosis and no treatment.
static string AdvicePrompt(string language) => $"""
    You are a supportive health-education assistant for women going through menopause.
    You get a summary of one woman's symptom log. Write practical self-care points for dealing with these symptoms.
    Rules:
    - Write in {language}, addressing her directly and kindly.
    - Output ONLY a list: one point per line, each line starting with "- ". No intro, headings, or closing text.
    - 6 to 10 short, concrete points. Start with her most frequent and most intense symptoms.
    - Everyday steps only: sleep habits, cooling, breathing and relaxation, food and drink triggers, movement, keeping the log.
    - Never name medicines, supplements, hormones, doses, or treatments. Never diagnose.
    - The last point says when to see a doctor (severe, new, or worsening symptoms, or bleeding after menopause).
    """;

partial class Program
{
    /// How many stories the home page slider shows at most.
    const int MaxFeatured = 5;

    [GeneratedRegex("^user_[A-Za-z0-9]+$")]
    private static partial Regex ClerkUserId();

    /// "- ", "* ", "• ", "1. ", "2) " at the start of a model's list line.
    [GeneratedRegex(@"^([-*•]|\d+[.)])\s*")]
    internal static partial Regex BulletPrefix();
}
