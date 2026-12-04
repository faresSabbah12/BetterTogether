/**
 * Render smoke test: `npm run check:render`
 *
 * Renders every page to a string and asserts the Arabic content actually came
 * through. Catches render crashes and broken translation keys, which a type
 * check cannot see (a wrong key renders as the key itself, not an error).
 */
import assert from 'node:assert/strict';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import { LanguageProvider } from '@/i18n';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Layout } from '@/components/layout/Layout';
import Home from '@/pages/Home';
import Journey from '@/pages/Journey';
import Symptoms from '@/pages/Symptoms';
import Management from '@/pages/Management';
import HusbandRole from '@/pages/HusbandRole';
import Activities from '@/pages/Activities';
import Resources from '@/pages/Resources';
import Stories from '@/pages/Stories';
import Faq from '@/pages/Faq';
import Myths from '@/pages/Myths';
import Tracker from '@/pages/Tracker';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Legal from '@/pages/Legal';
import NotFound from '@/pages/NotFound';

const PAGES: [string, string, React.ComponentType][] = [
  ['/', 'معًا أفضل: نفهم المرحلة', Home],
  ['/journey', 'رحلة انقطاع الطمث', Journey],
  ['/symptoms', 'الهبّات الساخنة', Symptoms],
  ['/management', 'تدابير نمط الحياة', Management],
  ['/husband', 'الإصغاء قبل الحلّ', HusbandRole],
  ['/activities', 'حوار موجَّه', Activities],
  ['/resources', 'الكتيّب التثقيفي', Resources],
  ['/stories', 'استقبال التجارب غير مفعَّل بعد', Stories],
  ['/faq', 'المرحلة وتوقيتها', Faq],
  ['/myths', 'انقطاع الطمث مرض', Myths],
  ['/tracker', 'أين تُحفظ بياناتك؟', Tracker],
  ['/about', 'نطاق الموقع', About],
  ['/contact', 'نموذج التواصل', Contact],
  ['/privacy', 'مبدأنا: أقلّ قدر ممكن من البيانات.', () => <Legal page="privacy" />],
  ['/accessibility', 'مستهدفين مستوى WCAG 2.2 AA', () => <Legal page="accessibility" />],
  ['/disclaimer', 'التنويه الطبي', () => <Legal page="disclaimer" />],
  ['/nope', 'لم نعثر على هذه الصفحة', NotFound],
];

/** Well-formed but fake: Clerk never loads on the server, so nothing is contacted. */
const PUBLISHABLE_KEY = `pk_test_${Buffer.from('example.clerk.accounts.dev$').toString('base64')}`;

for (const [path, expected, Page] of PAGES) {
  let html: string;
  try {
    html = renderToString(
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <LanguageProvider>
          <ThemeProvider>
            <MemoryRouter initialEntries={[path]}>
              <Layout />
              <Page />
            </MemoryRouter>
          </ThemeProvider>
        </LanguageProvider>
      </ClerkProvider>,
    );
  } catch (error) {
    throw new Error(`${path} failed to render: ${(error as Error).message}`, { cause: error });
  }

  assert.ok(html.includes(expected), `${path} rendered without its content ("${expected}")`);

  // A missing translation renders the dot-path key itself — catch that.
  const leakedKey = html.match(/>[a-z]+(\.[a-zA-Z0-9]+){2,}</);
  assert.equal(leakedKey, null, `${path} leaked an untranslated key: ${leakedKey?.[0]}`);

  // Every page must carry the medical disclaimer or be the 404.
  if (path !== '/nope') {
    assert.ok(
      html.includes('لا تُغني عن') || html.includes('تثقيفية'),
      `${path} is missing the medical disclaimer`,
    );
  }
}

console.log(`render OK — ${PAGES.length} pages rendered with their Arabic content`);
