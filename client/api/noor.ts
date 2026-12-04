/**
 * Noor's model call — server-side, so the OpenRouter key never reaches the browser.
 * A plain `Request -> Response` handler: locally `vite.config.ts` mounts it at
 * `/api/noor`; on a future server, route POST /api/noor to it.
 *
 * Set `OPENROUTER_API_KEY` in `client/.env.local`.
 * Without it this answers 503 and the client falls back to its offline search of
 * the site's own content, so the assistant keeps working either way.
 *
 * The model is given ONLY the excerpts the client retrieved from the site, and is
 * told to answer from them or say it does not know. Safety phrases (self-harm,
 * coercion, emergencies, diagnosis, prescription) are caught client-side in
 * `src/lib/assistantCore.ts` and never reach this endpoint.
 *
 * Guests may try Noor too (the panel offers a few questions, then asks them to
 * sign in). A valid Clerk session token (`Authorization: Bearer …`) is checked
 * here; requests without one draw on a small shared guest budget, since the
 * browser's own count is easy to reset.
 */
import { createPublicKey, verify, type JsonWebKey } from 'node:crypto';
import { SYSTEM } from './noorPrompt.ts';

const MODEL = 'google/gemini-3.1-flash-lite';

type Excerpt = { title?: unknown; page?: unknown; text?: unknown };
type HistoryItem = { role?: unknown; content?: unknown };

/**
 * Clerk's Frontend API origin, which is also the session token's issuer. It is
 * encoded in the publishable key: pk_test_<base64("xxx.clerk.accounts.dev$")>.
 */
function clerkIssuer(): string | null {
  const encoded = process.env.VITE_CLERK_PUBLISHABLE_KEY?.split('_')[2];
  const host = encoded && Buffer.from(encoded, 'base64').toString().replace(/\$$/, '');
  return host ? `https://${host}` : null;
}

let jwks: (JsonWebKey & { kid?: string })[] | null = null;

/** The key that signed a token, refetched once if Clerk has rotated its keys. */
async function signingKey(issuer: string, kid: string, refetch = true) {
  jwks ??= ((await (await fetch(`${issuer}/.well-known/jwks.json`)).json()) as { keys: [] }).keys;
  const jwk = jwks.find((key) => key.kid === kid);
  if (jwk) return createPublicKey({ key: jwk, format: 'jwk' });
  if (!refetch) return null;
  jwks = null;
  return signingKey(issuer, kid, false);
}

/** True for an unexpired session token that Clerk signed for this instance. */
export async function hasValidSession(request: Request): Promise<boolean> {
  const issuer = clerkIssuer();
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!issuer || !token) return false;

  try {
    const [header, payload, signature] = token.split('.');
    const { alg, kid } = JSON.parse(Buffer.from(header, 'base64url').toString());
    if (alg !== 'RS256') return false;

    const key = await signingKey(issuer, kid);
    const signed = Buffer.from(`${header}.${payload}`);
    if (!key || !verify('RSA-SHA256', signed, key, Buffer.from(signature, 'base64url')))
      return false;

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const now = Date.now() / 1000;
    const leeway = 5;
    return (
      claims.iss === issuer &&
      typeof claims.sub === 'string' &&
      claims.exp + leeway > now &&
      (claims.nbf ?? 0) - leeway <= now
    );
  } catch {
    return false;
  }
}

/**
 * One fixed sentence about who is asking, from account fields the user can edit — so only
 * exact allow-listed values are used and nothing raw reaches the model. Mirrors
 * `ProfileLine` in server/BetterTogether.Api/NoorService.cs; change both together.
 */
function profileLine(raw: unknown): string {
  const profile = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const male = profile.gender === 'male';
  const age = profile.age;
  const name = typeof profile.name === 'string' ? profile.name.trim() : '';
  const facts = [
    name.length > 0 && name.length <= 30 && /^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$/u.test(name)
      ? `${male ? 'اسمه' : profile.gender === 'female' ? 'اسمها' : 'اسمه/اسمها'} الأول «${name}»`
      : '',
    profile.gender === 'male' ? 'ذكر' : profile.gender === 'female' ? 'أنثى' : '',
    Number.isInteger(age) && (age as number) >= 18 && (age as number) <= 120
      ? `العمر ${age} سنة`
      : '',
    profile.maritalStatus === 'married'
      ? male
        ? 'متزوج'
        : 'متزوجة'
      : profile.maritalStatus === 'single'
        ? male
          ? 'غير متزوج'
          : 'غير متزوجة'
        : '',
  ].filter(Boolean);
  if (!facts.length) return '';
  const address =
    profile.gender === 'male'
      ? ' خاطِبيه بصيغة المذكّر.'
      : profile.gender === 'female'
        ? ' خاطِبيها بصيغة المؤنّث.'
        : '';
  return `عن المستخدم (من بيانات الحساب): ${facts.join('، ')}.${address}`;
}

// ponytail: one guest budget for the whole process (this handler never sees the client IP).
// The C# API, which serves production, limits guests per IP instead.
const GUEST_LIMIT = 30;
let guests = { since: Date.now(), count: 0 };

function guestAllowed() {
  if (Date.now() - guests.since > 60 * 60 * 1000) guests = { since: Date.now(), count: 0 };
  return ++guests.count <= GUEST_LIMIT;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  if (!(await hasValidSession(request)) && !guestAllowed())
    return new Response('Sign in to keep talking with Noor', { status: 429 });

  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return new Response('OPENROUTER_API_KEY is not set', { status: 503 });

  let body: { question?: unknown; context?: unknown; history?: unknown; profile?: unknown };
  try {
    body = (await request.json()) as typeof body;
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

  // The browser already caps this; re-check here because the body is not trusted.
  const history = (Array.isArray(body.history) ? (body.history as HistoryItem[]) : [])
    .filter(
      (item): item is { role: 'user' | 'assistant'; content: string } =>
        (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string',
    )
    .slice(-24) // 12 turns x 2 messages
    .map((item) => ({ role: item.role, content: item.content.slice(0, 1000) }));

  // Per-message reminders: the nearest instruction to the answer is the one the model follows most.
  const replyInEnglish = /[A-Za-z]/.test(question) && !/[؀-ۿ]/.test(question);
  const reminders = [
    'أجيبي فقط من المقاطع أو من معلومات المشروع في تعليمات النظام. لا تستخدمي معرفتك العامة. أمّا ما قاله المستخدم عن نفسه أو سأله سابقًا في هذه المحادثة (كاسمه) فاستخدميه واذكريه عند السؤال.',
    replyInEnglish ? 'The user wrote in English: reply in English.' : 'أجيبي بالعربية.',
    history.length ? 'هذه متابعة لحديث سابق: لا تعيدي التحية ولا تعريفك بنفسك.' : '',
    profileLine(body.profile),
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 2000,
      messages: [
        { role: 'system', content: SYSTEM },
        ...history,
        {
          role: 'user',
          content: `مقاطع من الموقع:\n${excerpts || '(لا توجد مقاطع مطابقة لهذا السؤال.)'}\n\nسؤال المستخدم: ${question}\n\n${reminders}`,
        },
      ],
    }),
  });

  if (!response.ok) return new Response(await response.text(), { status: 502 });

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
  console.log(
    `[noor] prompt_tokens=${data.usage?.prompt_tokens} completion_tokens=${data.usage?.completion_tokens}`,
  );
  return Response.json({ text });
}
