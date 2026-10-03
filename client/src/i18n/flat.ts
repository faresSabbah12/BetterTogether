/**
 * Translation files are FLAT: one `UPPER_SNAKE_CASE` key -> one value.
 *
 *   "HERO_TITLE": "رحلة انقطاع الطمث"
 *   "STAGES_3_NAME": "ما بعد انقطاع الطمث المبكر"   <- item 3 of the STAGES list
 *   "STAGES_3_SIGNS_1": "..."                       <- item 1 of that item's SIGNS list
 *   "SOURCES_1": "..."                              <- plain string list
 *
 * A number inside a key marks a list item (1-based). No bundler imports here, so
 * `npm run check:assistant` can load this file directly.
 */
export type Bundle = Record<string, string | number | boolean>;

const isIndex = (token: string) => /^\d+$/.test(token);

/** toKey('hero.title') / toKey('safety', 'selfHarm', 'title') -> HERO_TITLE / SAFETY_SELF_HARM_TITLE */
export function toKey(...parts: (string | number)[]) {
  return parts
    .join('_')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .toUpperCase();
}

/** NAME_EN -> nameEn */
const toField = (tokens: string[]) =>
  tokens
    .map((token, i) => (i ? token[0] + token.slice(1).toLowerCase() : token.toLowerCase()))
    .join('');

/** Rebuilds the list stored under `PREFIX_1`, `PREFIX_2`, ... (strings, or objects when keys continue `PREFIX_1_FIELD`). */
export function collectList(bundle: Bundle, prefix: string): unknown[] {
  const head = `${prefix}_`;
  const rest = Object.keys(bundle)
    .filter((key) => key.startsWith(head))
    .map((key) => key.slice(head.length).split('_'))
    .filter(([index]) => isIndex(index));

  const indexes = [...new Set(rest.map(([index]) => index))].sort((a, b) => Number(a) - Number(b));

  return indexes.map((index) => {
    const own = `${head}${index}`;
    if (own in bundle) return bundle[own];

    const item: Record<string, unknown> = {};
    for (const [, ...tokens] of rest.filter(([i]) => i === index)) {
      const nested = tokens.findIndex(isIndex);
      const name = nested === -1 ? tokens : tokens.slice(0, nested);
      const field = toField(name);
      if (field in item) continue;
      item[field] =
        nested === -1
          ? bundle[`${own}_${tokens.join('_')}`]
          : collectList(bundle, `${own}_${name.join('_')}`);
    }
    return item;
  });
}
