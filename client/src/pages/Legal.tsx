import { Accessibility, ShieldCheck } from 'lucide-react';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  Section,
  UrgentCareBox,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { LEGAL_PAGES } from '@/lib/site';

type Item = { label: string; text: string };

/** The footer's info pages: `/privacy`, `/accessibility` and `/disclaimer`. Text lives in about.json. */
export default function Legal({ page }: { page: 'privacy' | 'accessibility' | 'disclaimer' }) {
  const { t, list } = useTranslate('about');
  const { t: tc } = useTranslate();
  const title = t(
    {
      privacy: 'PRIVACY_TITLE',
      accessibility: 'ACCESSIBILITY_TITLE',
      disclaimer: 'DISCLAIMER_SECTION_TITLE',
    }[page],
  );
  const lead =
    page === 'disclaimer'
      ? undefined
      : t(page === 'privacy' ? 'PRIVACY_LEAD' : 'ACCESSIBILITY_LEAD');
  usePageMeta(`${title} — ${tc('BRAND_NAME')}`, lead);

  return (
    <>
      <PageHero eyebrow={t('HERO_EYEBROW')} title={title} lead={lead} />

      <Section>
        {page === 'disclaimer' ? (
          <div className="max-w-3xl space-y-5">
            <Callout variant="info" title={t('DISCLAIMER_SECTION_TITLE')}>
              <p>{t('DISCLAIMER_SECTION_BODY')}</p>
            </Callout>
            <MedicalDisclaimer />
            <UrgentCareBox />
          </div>
        ) : page === 'privacy' ? (
          <dl className="grid max-w-4xl gap-4 sm:grid-cols-2">
            {list<Item>('PRIVACY_ITEMS').map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-card p-5">
                <dt className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <ShieldCheck aria-hidden className="size-4" />
                  {item.label}
                </dt>
                <dd className="mt-2 text-sm leading-[1.9] text-foreground/80">{item.text}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="max-w-3xl space-y-6">
            <ul className="grid gap-3 sm:grid-cols-2">
              {list<string>('ACCESSIBILITY_ITEMS').map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-sm leading-[1.9]"
                >
                  <Accessibility aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
            <Callout variant="info">
              <p>{t('ACCESSIBILITY_FEEDBACK')}</p>
            </Callout>
          </div>
        )}
      </Section>

      <Section muted>
        <RelatedPages
          links={[
            ...LEGAL_PAGES.filter((other) => other.to !== `/${page}`).map((other) => ({
              to: other.to,
              label: tc(other.labelKey),
            })),
            { to: '/about', label: tc('NAV_ABOUT') },
            { to: '/contact', label: tc('NAV_CONTACT') },
          ]}
        />
      </Section>
    </>
  );
}
