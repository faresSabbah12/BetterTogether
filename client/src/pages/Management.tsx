import { ClipboardList } from 'lucide-react';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  PrintButton,
  RelatedPages,
  ReviewBadge,
  Section,
  SourceList,
  UrgentCareBox,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

type Option = {
  id: string;
  title: string;
  intro: string;
  points: { label: string; text: string }[];
  limits: string;
};

export default function Management() {
  const { t, list } = useTranslate('management');
  const { t: tc } = useTranslate();

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const options = list<Option>('OPTIONS');

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_REVIEW_NOTE')}
      >
        <ReviewBadge />
      </PageHero>

      <Section>
        <Callout
          variant="warn"
          title={tc('LABELS_NEEDS_CLINICAL_REVIEW')}
          className="mb-9 max-w-3xl"
        >
          <p>{t('HERO_WARNING')}</p>
        </Callout>

        <nav aria-label={tc('LABELS_ON_THIS_PAGE')} className="mb-10">
          <ul className="flex flex-wrap gap-2">
            {options.map((option) => (
              <li key={option.id}>
                <a
                  href={`#${option.id}`}
                  className="inline-block rounded-full border border-border bg-card px-3.5 py-1.5 text-sm shadow-xs transition-[translate,border-color,background-color,color] duration-200 hover:-translate-y-px hover:border-primary/35 hover:bg-brand-soft/50 hover:text-primary active:translate-y-0"
                >
                  {option.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          {options.map((option) => (
            <article
              key={option.id}
              id={option.id}
              className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 sm:p-7"
            >
              <h2 className="text-xl font-semibold sm:text-2xl">{option.title}</h2>
              <p className="mt-2 max-w-3xl leading-[1.95] text-foreground/80">{option.intro}</p>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                {option.points.map((point) => (
                  <div key={point.label} className="rounded-2xl bg-muted/60 p-4">
                    <dt className="text-sm font-semibold text-primary">{point.label}</dt>
                    <dd className="mt-1.5 text-sm leading-[1.9] text-foreground/80">
                      {point.text}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-5 border-s-2 border-secondary-foreground/40 ps-4 text-sm leading-[1.9] text-foreground/75">
                {option.limits}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="questions" muted title={t('QUESTIONS_TITLE')} lead={t('QUESTIONS_LEAD')}>
        <div className="max-w-3xl rounded-3xl border border-border bg-card p-6 print-block">
          <div className="mb-4 flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm font-medium text-primary">
              <ClipboardList aria-hidden className="size-4" />
              {t('QUESTIONS_TITLE')}
            </span>
            <PrintButton />
          </div>
          <ul className="space-y-3">
            {list<string>('QUESTIONS_ITEMS').map((question) => (
              <li key={question} className="flex gap-3 text-sm leading-[1.9]">
                <span
                  aria-hidden
                  className="mt-1 size-4 shrink-0 rounded border border-border bg-background"
                />
                <span>{question}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section>
        <div className="space-y-8">
          <UrgentCareBox className="max-w-3xl" />
          <MedicalDisclaimer className="max-w-3xl" />
          <SourceList items={list<string>('SOURCES')} />
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
              { to: '/myths', label: tc('NAV_MYTHS') },
              { to: '/faq', label: tc('NAV_FAQ') },
              { to: '/tracker', label: tc('NAV_TRACKER') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
