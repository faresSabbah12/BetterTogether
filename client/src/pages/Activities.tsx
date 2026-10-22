import { Clock, Printer, Target, Users } from 'lucide-react';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  PrintButton,
  RelatedPages,
  Section,
  SourceList,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

type Activity = {
  id: string;
  title: string;
  purpose: string;
  duration: string;
  forWhom: string;
  steps: string[];
  cards?: string[];
  tips?: string[];
};

export default function Activities() {
  const { t, list } = useTranslate('activities');
  const { t: tc } = useTranslate();

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const activities = list<Activity>('ITEMS');

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_NOTE')}
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <Callout variant="good" title={t('GROUND_TITLE')}>
            <ul className="space-y-2 ps-5" style={{ listStyle: 'disc' }}>
              {list<string>('GROUND_ITEMS').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Callout>

          <div className="flex flex-col justify-center gap-3 rounded-2xl border border-border bg-card p-6">
            <p className="flex items-start gap-2.5 text-sm leading-[1.9] text-foreground/80">
              <Printer aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
              {t('PRINT_HINT')}
            </p>
            <PrintButton className="self-start" />
          </div>
        </div>

        <nav aria-label={tc('LABELS_ON_THIS_PAGE')} className="mt-10">
          <ul className="flex flex-wrap gap-2">
            {activities.map((activity) => (
              <li key={activity.id}>
                <a
                  href={`#${activity.id}`}
                  className="inline-block rounded-full border border-border bg-card px-3.5 py-1.5 text-sm shadow-xs transition-[translate,border-color,background-color,color] duration-200 hover:-translate-y-px hover:border-primary/35 hover:bg-brand-soft/50 hover:text-primary active:translate-y-0"
                >
                  {activity.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 space-y-6">
          {activities.map((activity, index) => (
            <article
              key={activity.id}
              id={activity.id}
              className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 print-block sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-primary">
                    {tc('LABELS_OPTIONAL')} · {index + 1}/{activities.length}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold sm:text-2xl">{activity.title}</h2>
                </div>
                <PrintButton />
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Target aria-hidden className="size-3.5" />
                    {tc('LABELS_PURPOSE')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.purpose}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock aria-hidden className="size-3.5" />
                    {tc('LABELS_DURATION')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.duration}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users aria-hidden className="size-3.5" />
                    {tc('LABELS_FOR_WHOM')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.forWhom}</dd>
                </div>
              </dl>

              <h3 className="mt-6 mb-3 text-sm font-semibold">{tc('LABELS_STEPS')}</h3>
              <ol
                className="space-y-2.5 ps-5 text-sm leading-[1.9] text-foreground/85"
                style={{ listStyle: 'decimal' }}
              >
                {activity.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              {activity.cards && (
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {activity.cards.map((card) => (
                    <li
                      key={card}
                      className="rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm leading-[1.8]"
                    >
                      {card}
                    </li>
                  ))}
                </ul>
              )}

              {activity.tips && (
                <div className="mt-6 rounded-2xl bg-success-soft/45 p-4">
                  <ul
                    className="space-y-2 ps-5 text-sm leading-[1.85] text-foreground/85"
                    style={{ listStyle: 'disc' }}
                  >
                    {activity.tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>
      </Section>

      <Section muted>
        <div className="space-y-8">
          <MedicalDisclaimer className="max-w-3xl" />
          <SourceList items={list<string>('SOURCES')} />
          <RelatedPages
            links={[
              { to: '/husband', label: tc('NAV_HUSBAND') },
              { to: '/resources', label: tc('NAV_RESOURCES') },
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
