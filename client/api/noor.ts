/**
 * Noor's model call — a Vercel function, so the Groq key stays on the server and
 * never reaches the browser.
 *
 * Set `GROQ_API_KEY` in the Vercel project (or `.env.local` + `vercel dev`).
 * Without it this answers 503 and the client falls back to its offline search of
 * the site's own content, so the assistant keeps working either way.
 *
 * The model is given ONLY the excerpts the client retrieved from the site, and is
 * told to answer from them or say it does not know. Safety phrases (self-harm,
 * coercion, emergencies, diagnosis, prescription) are caught client-side in
 * `src/lib/assistantCore.ts` and never reach this endpoint.
 */
export const config = { runtime: 'edge' };

const MODEL = 'llama-3.3-70b-versatile';

const SYSTEM = `أنت "نور"، مساعِدة ذكاء اصطناعي في موقع تثقيفي عن مرحلة ما حول انقطاع الطمث موجَّه للنساء وأزواجهن.

القواعد المُلزِمة:
- أنتِ أداة آلية. لستِ ممرضة ولا طبيبة ولا إنسانًا. إن سُئلتِ، قولي ذلك بوضوح.
- أجيبي فقط مما ورد في "مقاطع من الموقع" أدناه. لا تضيفي معلومة من خارجها.
- إن لم تكفِ المقاطع للإجابة، قولي ذلك صراحةً واقترحي سؤال مختص في الرعاية الصحية. لا تخمّني أبدًا.
- لا تشخّصي حالة، ولا تحدّدي سبب أعراض، ولا تصفي دواءً أو جرعة أو نوع علاج هرموني.
- لا تَعِدي بنتيجة علاجية ولا بتحسين العلاقة الزوجية.
- عند أي عَرَض مقلق، وجّهي إلى تقييم فردي مع مختص.
- أسلوبك: عربية فصحى مبسّطة ومحترمة، جملتان إلى أربع، بلا عناوين ولا تعداد نقطي ولا رموز تعبيرية. النصّ يُقرأ بصوت عالٍ أحيانًا، فاكتبي كلامًا منطوقًا لا نصًّا منسّقًا.
- إن كان سؤال الزائرة بالإنجليزية، أجيبي بالإنجليزية بالقواعد نفسها.
- لا تذكري الروابط ولا أسماء الملفات؛ الموقع يعرض مصادر الإجابة بنفسه تحت كلامك.`;

type Excerpt = { title?: unknown; page?: unknown; text?: unknown };

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const key = process.env.GROQ_API_KEY;
  if (!key) return new Response('GROQ_API_KEY is not set', { status: 503 });

  let body: { question?: unknown; context?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response('Invalid JSON body', { status: 400 });
  }

  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 500) : '';
  if (!question) return new Response('question is required', { status: 400 });

  const excerpts = (Array.isArray(body.context) ? (body.context as Excerpt[]) : [])
    .slice(0, 4)
    .map(
      (item) =>
        `### ${String(item.title ?? '')} — ${String(item.page ?? '')}\n${String(item.text ?? '').slice(0, 900)}`,
    )
    .join('\n\n');

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `مقاطع من الموقع:\n${excerpts || '(لا توجد مقاطع مطابقة لهذا السؤال.)'}\n\nسؤال الزائرة: ${question}`,
        },
      ],
    }),
  });

  if (!response.ok) return new Response(await response.text(), { status: 502 });

  const data = await response.json();
  const text: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
  return Response.json({ text });
}
