/**
 * Self-check for the colour tokens: `npm run check:contrast`
 *
 * Guards the two rules Docs/DESIGN-SYSTEM.md states — every pair that carries
 * small text clears WCAG AA (4.5:1), and cards stay visibly raised above the
 * page. Both are easy to break by eye when retuning a palette in OKLCH, since
 * equal lightness steps across different hues are not equally legible.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(import.meta.dirname, '..', 'src', 'index.css'), 'utf8');

function tokens(block: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--([\w-]+):\s*(oklch\([^)]*\))/g)) {
    found[name] = value;
  }
  return found;
}

const lightBlock = css.slice(css.indexOf(':root {'), css.indexOf('.dark {'));
const darkBlock = css.slice(css.indexOf('.dark {'), css.indexOf('@layer base'));
const THEMES = { light: tokens(lightBlock), dark: tokens(darkBlock) };

function parse(value: string): [number, number, number] {
  const match = value.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  assert.ok(match, `unparsed colour: ${value}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** OKLCH -> linear sRGB, then the WCAG relative-luminance sum. */
function luminance(value: string): number {
  const [L, C, H] = parse(value);
  const hr = (H * Math.PI) / 180;
  const a = C * Math.cos(hr);
  const b = C * Math.sin(hr);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((channel) => Math.max(0, Math.min(1, channel)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(foreground: string, background: string): number {
  const [hi, lo] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Every pair below renders small text somewhere in the app. */
const TEXT_PAIRS: [string, string][] = [
  ['foreground', 'background'],
  ['foreground', 'card'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'brand-soft'],
  ['primary-foreground', 'primary'],
  ['destructive', 'card'],
  ['destructive', 'destructive-soft'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['success', 'success-soft'],
  ['success', 'card'],
  ['warning', 'warning-soft'],
  ['warning', 'card'],
  ['info', 'info-soft'],
];

/** Neutrals that must stay neutral. `secondary` and `accent` drive shadcn's
 *  button and hover states, so any chroma here tints the whole UI. */
const NEUTRALS = ['background', 'card', 'muted', 'secondary', 'accent', 'border'];

for (const [theme, values] of Object.entries(THEMES)) {
  for (const [foreground, background] of TEXT_PAIRS) {
    assert.ok(values[foreground], `${theme}: missing --${foreground}`);
    assert.ok(values[background], `${theme}: missing --${background}`);
    const ratio = contrast(values[foreground], values[background]);
    assert.ok(
      ratio >= 4.5,
      `${theme}: --${foreground} on --${background} is ${ratio.toFixed(2)}:1, under AA 4.5:1`,
    );
  }

  // Cards are raised by lightness alone — this system uses no shadows.
  const gap = parse(values.card)[0] - parse(values.background)[0];
  assert.ok(
    Math.abs(gap) >= 0.02,
    `${theme}: --card and --background are ${Math.abs(gap).toFixed(3)} apart; cards will look flat`,
  );

  // Below ~0.09 chroma a mid-lightness blue reads as grey and stops looking interactive.
  assert.ok(
    parse(values.primary)[1] >= 0.09,
    `${theme}: --primary chroma ${parse(values.primary)[1]} is too low to read as a colour`,
  );

  // The one-hue rule: surfaces stay grey so colour only ever means status.
  for (const token of NEUTRALS) {
    const chroma = parse(values[token])[1];
    assert.ok(
      chroma <= 0.03,
      `${theme}: --${token} has chroma ${chroma}; surfaces must stay neutral (<= 0.03)`,
    );
  }

  // Everything that does carry colour sits on one hue, bar the status scale.
  for (const token of ['primary', 'brand', 'ring', 'info']) {
    const hue = parse(values[token])[2];
    assert.ok(
      hue >= 235 && hue <= 270,
      `${theme}: --${token} is at hue ${hue}, outside the clinical blue band (235-270)`,
    );
  }
}

console.log(
  `colour tokens ok — ${TEXT_PAIRS.length * 2} text pairs >= AA, both themes layered and saturated`,
);
