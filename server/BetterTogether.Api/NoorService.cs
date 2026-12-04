using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace BetterTogether.Api;

public record NoorRequest(
    string? Question,
    IReadOnlyList<NoorExcerpt>? Context,
    IReadOnlyList<NoorHistoryMessage>? History = null,
    NoorProfile? Profile = null);

public record NoorHistoryMessage(string? Role, string? Content);

/// <summary>
/// From the user's account (Clerk unsafeMetadata, which the user can edit), so untrusted:
/// only exact allow-listed values are used, and the model only sees text built here.
/// The first name is free text, so it is used only if it is letters and spaces (30 at most).
/// The last name, email and phone never reach this record.
/// </summary>
public record NoorProfile(string? Gender, string? MaritalStatus, int? Age, string? Name = null);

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
            "أجيبي فقط من المقاطع أو من معلومات المشروع في تعليمات النظام. لا تستخدمي معرفتك العامة. أمّا ما قاله المستخدم عن نفسه أو سأله سابقًا في هذه المحادثة (كاسمه) فاستخدميه واذكريه عند السؤال.",
            replyInEnglish ? "The user wrote in English: reply in English." : "أجيبي بالعربية.",
            history.Length > 0 ? "هذه متابعة لحديث سابق: لا تعيدي التحية ولا تعريفك بنفسك." : null,
            ProfileLine(request.Profile),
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

    /// <summary>
    /// One fixed sentence about who is asking, or null. Mirrored in client/api/noor.ts.
    /// Unknown values are dropped, never echoed, so this field cannot carry instructions.
    /// </summary>
    internal static string? ProfileLine(NoorProfile? profile)
    {
        if (profile is null) return null;
        var male = profile.Gender == "male";
        var name = profile.Name?.Trim();
        var facts = new[]
        {
            name is { Length: > 0 and <= 30 } && NameLetters.IsMatch(name)
                ? $"{(profile.Gender switch { "male" => "اسمه", "female" => "اسمها", _ => "اسمه/اسمها" })} الأول «{name}»"
                : null,
            profile.Gender switch { "male" => "ذكر", "female" => "أنثى", _ => null },
            profile.Age is >= 18 and <= 120 ? $"العمر {profile.Age} سنة" : null,
            profile.MaritalStatus switch
            {
                "married" => male ? "متزوج" : "متزوجة",
                "single" => male ? "غير متزوج" : "غير متزوجة",
                _ => null,
            },
        }.Where(fact => fact is not null).ToArray();
        if (facts.Length == 0) return null;

        var address = profile.Gender switch
        {
            "male" => " خاطِبيه بصيغة المذكّر.",
            "female" => " خاطِبيها بصيغة المؤنّث.",
            _ => "",
        };
        return $"عن المستخدم (من بيانات الحساب):{string.Join("، ", facts)}.{address}";
    }

    /// <summary>Letters and single spaces only: no digits, symbols or markup. Mirrors `noorName` in profile.ts.</summary>
    private static readonly Regex NameLetters = new(@"^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$", RegexOptions.Compiled);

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
