using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace BetterTogether.Api;

public record NoorRequest(
    string? Question,
    IReadOnlyList<NoorExcerpt>? Context,
    IReadOnlyList<NoorHistoryMessage>? History = null);

public record NoorHistoryMessage(string? Role, string? Content);

public record NoorExcerpt(string? Title, string? Page, string? Text);

public enum NoorCallStatus
{
    Success,
    NotConfigured,
    ProviderFailed,
}

public record NoorCallResult(NoorCallStatus Status, string? Text = null);

/// <summary>
/// Calls OpenRouter with only the approved excerpts selected by the browser.
/// The API key and full system prompt remain on the server.
/// </summary>
public sealed class NoorService(
    HttpClient http,
    IConfiguration configuration,
    ILogger<NoorService> logger)
{
    private const string DefaultModel = "google/gemini-3.1-flash-lite";
    private static readonly string SystemPrompt = LoadSystemPrompt();

    public async Task<NoorCallResult> AnswerAsync(NoorRequest request, CancellationToken cancellationToken)
    {
        var key = configuration["OpenRouter:ApiKey"] ?? configuration["OPENROUTER_API_KEY"];
        if (string.IsNullOrWhiteSpace(key)) return new(NoorCallStatus.NotConfigured);

        var question = request.Question?.Trim();
        if (string.IsNullOrEmpty(question)) return new(NoorCallStatus.ProviderFailed);

        var excerpts = string.Join(
            "\n\n",
            (request.Context ?? [])
                .Take(4)
                .Select(item =>
                    $"### {Limit(item.Title, 120)} — {Limit(item.Page, 120)}\n{Limit(item.Text, 900)}"));

        // The browser already caps this; re-check here because the body is not trusted.
        var history = (request.History ?? [])
            .Where(item => item.Role is "user" or "assistant" && !string.IsNullOrEmpty(item.Content))
            .TakeLast(24) // 12 turns x 2 messages
            .Select(item => new { role = item.Role!, content = Limit(item.Content, 1000) })
            .ToArray();

        // Per-message reminders: the nearest instruction to the answer is the one the model follows most.
        var replyInEnglish = question.Any(char.IsAsciiLetter) && !question.Any(c => c >= '؀' && c <= 'ۿ');
        var reminders = string.Join('\n', new[]
        {
            "أجيبي فقط من المقاطع أو من معلومات المشروع في تعليمات النظام. لا تستخدمي معرفتك العامة.",
            replyInEnglish ? "The user wrote in English: reply in English." : "أجيبي بالعربية.",
            history.Length > 0 ? "هذه متابعة لحديث سابق: لا تعيدي التحية ولا تعريفك بنفسك." : null,
        }.Where(line => line is not null));

        using var providerRequest = new HttpRequestMessage(HttpMethod.Post, "chat/completions");
        providerRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", key);
        providerRequest.Content = JsonContent.Create(new
        {
            model = configuration["OpenRouter:Model"] ?? DefaultModel,
            temperature = 0.2,
            max_tokens = 2000,
            messages = new[] { new { role = "system", content = SystemPrompt } }
                .Concat(history)
                .Append(new
                {
                    role = "user",
                    content = $"مقاطع من الموقع:\n{(string.IsNullOrEmpty(excerpts) ? "(لا توجد مقاطع مطابقة لهذا السؤال.)" : excerpts)}\n\nسؤال المستخدم: {question[..Math.Min(question.Length, 500)]}\n\n{reminders}",
                })
                .ToArray(),
        });

        try
        {
            using var response = await http.SendAsync(providerRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("OpenRouter returned {StatusCode} for Noor.", response.StatusCode);
                return new(NoorCallStatus.ProviderFailed);
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
            if (document.RootElement.TryGetProperty("usage", out var usage))
            {
                logger.LogInformation(
                    "Noor tokens: prompt={Prompt} completion={Completion}",
                    usage.TryGetProperty("prompt_tokens", out var p) ? p.GetInt32() : -1,
                    usage.TryGetProperty("completion_tokens", out var c) ? c.GetInt32() : -1);
            }

            string? text = null;
            if (document.RootElement.TryGetProperty("choices", out var choices)
                && choices.ValueKind == JsonValueKind.Array
                && choices.GetArrayLength() > 0
                && choices[0].TryGetProperty("message", out var message)
                && message.TryGetProperty("content", out var content)
                && content.ValueKind == JsonValueKind.String)
            {
                text = content.GetString()?.Trim();
            }

            return new(NoorCallStatus.Success, text ?? string.Empty);
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException)
        {
            logger.LogWarning(exception, "The Noor provider request failed.");
            return new(NoorCallStatus.ProviderFailed);
        }
    }

    private static string Limit(string? value, int length) =>
        string.IsNullOrEmpty(value) ? string.Empty : value[..Math.Min(value.Length, length)];

    private static string LoadSystemPrompt()
    {
        using var stream = typeof(NoorService).Assembly.GetManifestResourceStream(
            "BetterTogether.Api.NoorSystemPrompt")
            ?? throw new InvalidOperationException("Noor's embedded system prompt is missing.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }
}
