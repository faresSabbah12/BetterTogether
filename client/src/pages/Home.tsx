import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Clock, Download, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MedicalDisclaimer, Section } from '@/components/common/Page';
import { NursePresenter } from '@/components/common/NursePresenter';
import { TopicCard } from '@/components/common/TopicCard';
import { VideoBlock } from '@/components/common/VideoBlock';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { NAV_ITEMS } from '@/lib/site';

type Topic = { to: string; title: string; description: string };
type Stat = { label: string; value: string };
type ResourceItem = {
  id: string;
  title: string;
  description: string;
  format: string;
  type: string;
};
type Activity = { id: string; title: string; purpose: string; duration: string; steps: string[] };

export default function Home() {
  const { t, list } = useTranslate('home');
  const { t: tc } = useTranslate('common');
  const { list: resourceList } = useTranslate('resources');
  const { list: activityList } = useTranslate('activities');

  usePageMeta(t('meta.title'), t('meta.description'));

  const topics = list<Topic>('topics.items');
  const featuredResources = resourceList<ResourceItem>('items').slice(0, 3);
  const featuredActivity = activityList<Activity>('items')[0];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="border-b border-border bg-gradient-to-bl from-brand-soft/70 via-background to-secondary/45">
        <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:py-20">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-primary/20 bg-card/70 px-3 py-1 text-xs font-medium text-primary">
              {t('hero.eyebrow')}
            </p>
            <h1 className="text-3xl leading-[1.35] sm:text-4xl lg:text-[2.85rem]">
              {t('hero.title')}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-[1.95] text-foreground/80">
              {t('hero.lead')}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11 px-5 text-[0.95rem]">
                <Link to="/journey">
                  {t('hero.primaryCta')}
                  <ArrowLeft aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11 px-5 text-[0.95rem]">
                <Link to="/activities">{t('hero.secondaryCta')}</Link>
              </Button>
            </div>

            <p className="mt-7 max-w-xl rounded-xl border border-border bg-card/60 px-4 py-3 text-sm leading-[1.85] text-muted-foreground">
              {t('hero.note')}
            </p>

            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {list<Stat>('stats').map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className="text-lg font-semibold text-primary">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <NursePresenter
            alt={t('nurse.alt')}
            caption={t('nurse.caption')}
            placeholderTitle={t('nurse.placeholderTitle')}
            placeholderHint={t('nurse.placeholderHint')}
            className="mx-auto max-w-sm lg:max-w-none"
          />
        </div>
      </section>

      {/* ---------- Welcome video ---------- */}
      <Section title={t('video.title')} lead={t('video.description')}>
        <VideoBlock
          title={t('video.title')}
          transcript={t('video.transcript')}
          transcriptTitle={t('video.transcriptTitle')}
          className="max-w-3xl"
        />
      </Section>

      {/* ---------- Topics ---------- */}
      <Section muted title={t('topics.title')} lead={t('topics.lead')}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => {
            const nav = NAV_ITEMS.find((item) => item.to === topic.to);
            return (
              <li key={topic.to}>
                <TopicCard
                  to={topic.to}
                  title={topic.title}
                  description={topic.description}
                  icon={nav?.icon}
                />
              </li>
            );
          })}
        </ul>
      </Section>

      {/* ---------- Resources + featured activity ---------- */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr]">
          <div>
            <h2 className="text-2xl sm:text-3xl">{t('resources.title')}</h2>
            <p className="mt-3 max-w-xl text-foreground/75">{t('resources.lead')}</p>

            <ul className="mt-6 space-y-3">
              {featuredResources.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft/70 text-primary">
                    {item.type === 'booklet' ? (
                      <BookOpen aria-hidden className="size-5" />
                    ) : (
                      <Download aria-hidden className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm text-foreground/70">{item.description}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {item.format} · {tc('labels.placeholder')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <Button asChild variant="outline" size="lg" className="mt-5">
              <Link to="/resources">
                {t('resources.cta')}
                <ArrowLeft aria-hidden />
              </Link>
            </Button>
          </div>

          {featuredActivity && (
            <div className="rounded-3xl border border-border bg-secondary/35 p-6">
              <p className="text-xs font-medium text-secondary-foreground">{t('activity.title')}</p>
              <h3 className="mt-2 text-xl font-semibold">{featuredActivity.title}</h3>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex gap-2">
                  <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                    <Target aria-hidden className="size-4" />
                    {tc('labels.purpose')}:
                  </dt>
                  <dd className="text-foreground/80">{featuredActivity.purpose}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                    <Clock aria-hidden className="size-4" />
                    {tc('labels.duration')}:
                  </dt>
                  <dd className="text-foreground/80">{featuredActivity.duration}</dd>
                </div>
              </dl>

              <ol
                className="mt-4 space-y-2 ps-5 text-sm leading-[1.9] text-foreground/80"
                style={{ listStyle: 'decimal' }}
              >
                {featuredActivity.steps.slice(0, 3).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              <Button asChild size="lg" className="mt-5">
                <Link to={`/activities#${featuredActivity.id}`}>
                  {t('activity.cta')}
                  <ArrowLeft aria-hidden />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* ---------- About + disclaimer ---------- */}
      <Section muted>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl sm:text-3xl">{t('about.title')}</h2>
            <p className="mt-4 max-w-xl leading-[1.95] text-foreground/80">{t('about.body')}</p>
            <Button asChild variant="outline" size="lg" className="mt-5">
              <Link to="/about">
                {t('about.cta')}
                <ArrowLeft aria-hidden />
              </Link>
            </Button>
          </div>
          <MedicalDisclaimer />
        </div>
      </Section>
    </>
  );
}
