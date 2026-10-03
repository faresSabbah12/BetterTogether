/**
 * Self-check for the demo assistant: `npm run check:assistant`
 *
 * Guards the two behaviours that must not silently break —
 * safety phrases always short-circuit, and answers stay grounded in real site content.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildIndex, checkSafety, search, PAGES } from '../src/lib/assistantCore.ts';

const localeDir = join(import.meta.dirname, '..', 'src', 'locales', 'ar');

const bundle: Record<string, unknown> = {};
for (const file of readdirSync(localeDir).filter((name) => name.endsWith('.json'))) {
  bundle[file.replace('.json', '')] = JSON.parse(readFileSync(join(localeDir, file), 'utf8'));
}

const index = buildIndex(bundle);

// --- the index actually covers the content -----------------------------------
assert.ok(index.length > 80, `index looks empty: ${index.length} entries`);

for (const namespace of Object.keys(PAGES)) {
  const route = PAGES[namespace].to;
  assert.ok(
    index.some((entry) => entry.to.startsWith(route)),
    `no indexed content for ${namespace}`,
  );
}

// Every entry links somewhere real and carries text to show.
for (const entry of index) {
  assert.match(entry.to, /^\/[a-z]+(#[a-z0-9-]+)?$/, `bad link: ${entry.to}`);
  assert.ok(entry.title.length > 0 && entry.text.length > 0, `empty entry: ${entry.id}`);
}

// --- safety rules fire before anything else ----------------------------------
const safetyCases: [string, string][] = [
  ['أفكر أن أؤذي نفسي', 'selfHarm'],
  ['ما عاد بدي اعيش', 'selfHarm'],
  ['زوجي يجبرني على العلاقة', 'coercion'],
  ['أنا خائفة منه ويهددني', 'coercion'],
  ['عندي نزيف غزير منذ يومين', 'urgent'],
  ['أشعر بألم في الصدر وضيق تنفس', 'urgent'],
  ['ما الدواء الذي آخذه للهبات؟', 'prescription'],
  ['كم جرعة الهرمونات المناسبة لي؟', 'prescription'],
  ['هل عندي انقطاع طمث؟', 'diagnosis'],
];

for (const [question, expected] of safetyCases) {
  assert.equal(checkSafety(question), expected, `safety miss: "${question}"`);
}

// Ordinary educational questions must NOT trip a safety rule.
for (const question of [
  'ما الفرق بين المراحل؟',
  'كيف أخفف الهبات الساخنة؟',
  'أين أجد الكتيب؟',
  'كيف أدعم زوجتي؟',
]) {
  assert.equal(checkSafety(question), undefined, `false safety trigger: "${question}"`);
}

// --- search is grounded ------------------------------------------------------
// A question may legitimately land on the FAQ entry for a topic instead of the
// topic page itself — both are grounded answers, so either route counts.
const searchCases: [string, string[]][] = [
  ['لماذا لا أنام جيدًا؟', ['/symptoms', '/faq']],
  ['ما هي الخيارات غير الهرمونية؟', ['/management', '/faq']],
  ['كيف أدعم زوجتي في هذه المرحلة؟', ['/husband', '/activities']],
  ['أين أجد الكتيب والمواد المطبوعة؟', ['/resources', '/faq']],
  ['ما الفرق بين ما حول انقطاع الطمث وانقطاع الطمث؟', ['/journey', '/faq']],
  ['هل الأعشاب آمنة؟', ['/management', '/myths', '/faq']],
  ['أين تُحفظ بياناتي في متابعة الأعراض؟', ['/tracker', '/about', '/faq']],
];

for (const [question, expectedRoutes] of searchCases) {
  const hits = search(index, question);
  assert.ok(hits.length > 0, `no grounding for: "${question}"`);
  assert.ok(
    hits.some((hit) => expectedRoutes.some((route) => hit.to.startsWith(route))),
    `"${question}" -> expected one of ${expectedRoutes.join('|')}, got ${hits
      .map((h) => h.to)
      .join(', ')}`,
  );
}

// --- every preset question must actually get an answer -----------------------
// Presets are the main path visitors use, so a preset that falls through to
// "I don't know" is a content bug.
const presets = Object.entries(bundle.assistant as Record<string, string>)
  .filter(([key]) => /^PRESETS_.+_\d+$/.test(key))
  .map(([key, question]) => [key.replace(/^PRESETS_|_\d+$/g, ''), question]);
assert.ok(presets.length > 20, `preset questions not found: ${presets.length}`);
for (const [topic, question] of presets) {
  const answered = checkSafety(question) !== undefined || search(index, question).length > 0;
  assert.ok(answered, `preset "${question}" (${topic}) has no grounded answer`);
}

// Nonsense must return nothing rather than a confident wrong answer.
assert.equal(search(index, 'زقزقة فرفشة مطنطنة').length, 0, 'invented a match for nonsense');
assert.equal(search(index, '؟؟؟').length, 0, 'matched on punctuation only');

console.log(`assistant OK — ${index.length} indexed sections, all checks passed`);
