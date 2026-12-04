using BetterTogether.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace BetterTogether.Api;

/// <summary>Bounds on saved Noor chats, so no account can grow without limit.</summary>
public static class ChatLimits
{
    public const int ChatsPerUser = 100;
    public const int TurnsPerChat = 200;
}

/// <summary>
/// Deletes Noor chats <see cref="Days"/> days after their last message: once at startup,
/// then every 6 hours. Reads also skip expired chats, so nothing old shows between runs.
/// </summary>
public sealed class ChatRetention(IServiceScopeFactory scopes, ILogger<ChatRetention> logger) : BackgroundService
{
    public const int Days = 30;

    public static DateTime Cutoff() => DateTime.UtcNow.AddDays(-Days);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(6));
        try
        {
            do
            {
                try
                {
                    using var scope = scopes.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                    var cutoff = Cutoff();
                    var deleted = await db.ChatSessions.Where(c => c.UpdatedAt < cutoff).ExecuteDeleteAsync(stoppingToken);
                    if (deleted > 0) logger.LogInformation("Deleted {Count} expired Noor chats.", deleted);
                }
                catch (Exception exception) when (exception is not OperationCanceledException)
                {
                    logger.LogWarning(exception, "Purging expired Noor chats failed; retrying on the next run.");
                }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The app is shutting down.
        }
    }
}
