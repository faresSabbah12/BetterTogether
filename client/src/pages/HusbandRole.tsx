import { Link } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  Section,
  SourceList,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

type Principle = {
  id: string;
  title: string;
  body: string;
  do: string[];
  avoid: string[];
};
type Pair = { helpful: string; avoid: string };

export default function HusbandRole() {
  const { t, list } = useTranslate('husband');
  const { t: tc } = useTranslate();

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_NOTE')}
      />

      <Section>
        <div className="space-y-6">
          {list<Principle>('PRINCIPLES').map((principle) => (
            <article
              key={principle.id}
              id={principle.id}
              className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 sm:p-7"
            >
              <h2 className="text-xl font-semibold sm:text-2xl">{principle.title}</h2>
              <p className="mt-2 max-w-3xl leading-[1.95] text-foreground/80">{principle.body}</p>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-success-soft/45 p-5">
                  <ul className="space-y-2.5">
                    {principle.do.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm leading-[1.85]">
                        <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-warning-soft/45 p-5">
                  <ul className="space-y-2.5">
                    {principle.avoid.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm leading-[1.85]">
                        <X aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section muted title={t('PHRASES_TITLE')} lead={t('PHRASES_LEAD')}>
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-start text-sm">
            <caption className="sr-only">{t('PHRASES_TITLE')}</caption>
            <thead className="bg-card">
              <tr>
                <th scope="col" className="w-1/2 p-4 text-start font-semibold text-success">
                  {t('PHRASES_HELPFUL_LABEL')}
                </th>
                <th scope="col" className="w-1/2 p-4 text-start font-semibold text-warning">
                  {t('PHRASES_AVOID_LABEL')}
                </th>
              </tr>
            </thead>
            <tbody>
              {list<Pair>('PHRASES_PAIRS').map((pair) => (
                <tr key={pair.helpful} className="border-t border-border bg-background/60">
                  <td className="p-4 align-top leading-[1.85]">{pair.helpful}</td>
                  <td className="p-4 align-top leading-[1.85] text-foreground/65">{pair.avoid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <Callout variant="warn" title={t('BOUNDARIES_TITLE')}>
            <ul className="space-y-2 ps-5" style={{ listStyle: 'disc' }}>
              {list<string>('BOUNDARIES_ITEMS').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Callout>

          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('CTA_TITLE')}</h2>
            <p className="mt-2 text-sm leading-[1.9] text-foreground/80">{t('CTA_BODY')}</p>
            <Button asChild size="lg" className="mt-4">
              <Link to="/activities">
                {t('CTA_BUTTON')}
                <ArrowLeft aria-hidden className="ltr:-scale-x-100" />
              </Link>
            </Button>
          </div>
        </div>
      </Section>

      <Section muted>
        <div className="space-y-8">
          <MedicalDisclaimer className="max-w-3xl" />
          <SourceList items={list<string>('SOURCES')} />
          <RelatedPages
            links={[
              { to: '/activities', label: tc('NAV_ACTIVITIES') },
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
              { to: '/journey', label: tc('NAV_JOURNEY') },
              { to: '/faq', label: tc('NAV_FAQ') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
