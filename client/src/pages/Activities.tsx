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
  const { t: tc } = useTranslate('common');

  usePageMeta(t('meta.title'), t('meta.description'));

  const activities = list<Activity>('items');

  return (
    <>
      <PageHero
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        lead={t('hero.lead')}
        note={t('hero.note')}
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <Callout variant="good" title={t('ground.title')}>
            <ul className="space-y-2 ps-5" style={{ listStyle: 'disc' }}>
              {list<string>('ground.items').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Callout>

          <div className="flex flex-col justify-center gap-3 rounded-2xl border border-border bg-card p-6">
            <p className="flex items-start gap-2.5 text-sm leading-[1.9] text-foreground/80">
              <Printer aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
              {t('printHint')}
            </p>
            <PrintButton className="self-start" />
          </div>
        </div>

        <nav aria-label={tc('labels.onThisPage')} className="mt-10">
          <ul className="flex flex-wrap gap-2">
            {activities.map((activity) => (
              <li key={activity.id}>
                <a
                  href={`#${activity.id}`}
                  className="inline-block rounded-full border border-border bg-card px-3.5 py-1.5 text-sm transition-colors hover:border-primary/40 hover:bg-brand-soft/40"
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
                    {tc('labels.optional')} · {index + 1}/{activities.length}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold sm:text-2xl">{activity.title}</h2>
                </div>
                <PrintButton />
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Target aria-hidden className="size-3.5" />
                    {tc('labels.purpose')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.purpose}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock aria-hidden className="size-3.5" />
                    {tc('labels.duration')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.duration}</dd>
                </div>
                <div className="rounded-2xl bg-muted/60 p-4">
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users aria-hidden className="size-3.5" />
                    {tc('labels.forWhom')}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-[1.85]">{activity.forWhom}</dd>
                </div>
              </dl>

              <h3 className="mt-6 mb-3 text-sm font-semibold">{tc('labels.steps')}</h3>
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
          <SourceList items={list<string>('sources')} />
          <RelatedPages
            links={[
              { to: '/husband', label: tc('nav.husband') },
              { to: '/resources', label: tc('nav.resources') },
              { to: '/symptoms', label: tc('nav.symptoms') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
