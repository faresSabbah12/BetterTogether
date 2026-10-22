import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lightbulb, Search, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  ReviewBadge,
  Section,
  SourceList,
  UrgentCareBox,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { normalize } from '@/lib/assistant';

type Group = {
  id: string;
  title: string;
  summary: string;
  detail: string;
  tips: string[];
  seekHelp: string[];
};

export default function Symptoms() {
  const { t, list } = useTranslate('symptoms');
  const { t: tc } = useTranslate();
  const [query, setQuery] = useState('');

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const groups = list<Group>('GROUPS');

  const filtered = useMemo(() => {
    const needle = normalize(query);
    if (!needle) return groups;
    return groups.filter((group) =>
      normalize([group.title, group.summary, group.detail, ...group.tips].join(' ')).includes(
        needle,
      ),
    );
  }, [groups, query]);

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_NOTE')}
      >
        <ReviewBadge />
      </PageHero>

      <Section>
        <div className="mb-8 max-w-md">
          <label htmlFor="symptom-filter" className="mb-2 block text-sm font-medium">
            {t('FILTER_LABEL')}
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="symptom-filter"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('FILTER_PLACEHOLDER')}
              className="h-10 ps-9"
              type="search"
            />
          </div>
        </div>

        {/* Quick jump list — doubles as an on-page table of contents */}
        <nav aria-label={tc('LABELS_ON_THIS_PAGE')} className="mb-10">
          <ul className="flex flex-wrap gap-2">
            {groups.map((group) => (
              <li key={group.id}>
                <a
                  href={`#${group.id}`}
                  className="inline-block rounded-full border border-border bg-card px-3.5 py-1.5 text-sm shadow-xs transition-[translate,border-color,background-color,color] duration-200 hover:-translate-y-px hover:border-primary/35 hover:bg-brand-soft/50 hover:text-primary active:translate-y-0"
                >
                  {group.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground">{t('EMPTY_RESULT')}</p>
        ) : (
          <div className="space-y-6">
            {filtered.map((group) => (
              <article
                key={group.id}
                id={group.id}
                className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 sm:p-7"
              >
                <h2 className="text-xl font-semibold sm:text-2xl">{group.title}</h2>
                <p className="mt-2 text-foreground/75">{group.summary}</p>
                <p className="mt-4 max-w-3xl leading-[1.95] text-foreground/85">{group.detail}</p>

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl bg-success-soft/45 p-5">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-success">
                      <Lightbulb aria-hidden className="size-4" />
                      {tc('LABELS_PRACTICAL_IDEAS')}
                    </h3>
                    <ul
                      className="space-y-2 ps-5 text-sm leading-[1.9] text-foreground/85"
                      style={{ listStyle: 'disc' }}
                    >
                      {group.tips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-warning-soft/45 p-5">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-warning">
                      <Stethoscope aria-hidden className="size-4" />
                      {tc('LABELS_WHEN_TO_SEEK_HELP')}
                    </h3>
                    <ul
                      className="space-y-2 ps-5 text-sm leading-[1.9] text-foreground/85"
                      style={{ listStyle: 'disc' }}
                    >
                      {group.seekHelp.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section muted>
        <div className="grid gap-6 lg:grid-cols-2">
          <UrgentCareBox />
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('TRACKER_CTA_TITLE')}</h2>
            <p className="mt-2 text-sm leading-[1.9] text-foreground/80">{t('TRACKER_CTA_BODY')}</p>
            <Button asChild size="lg" className="mt-4">
              <Link to="/tracker">
                {t('TRACKER_CTA_CTA')}
                <ArrowLeft aria-hidden className="ltr:-scale-x-100" />
              </Link>
            </Button>
          </div>
        </div>
      </Section>

      <Section>
        <div className="space-y-8">
          <MedicalDisclaimer className="max-w-3xl" />
          <SourceList items={list<string>('SOURCES')} />
          <RelatedPages
            links={[
              { to: '/management', label: tc('NAV_MANAGEMENT') },
              { to: '/journey', label: tc('NAV_JOURNEY') },
              { to: '/husband', label: tc('NAV_HUSBAND') },
              { to: '/myths', label: tc('NAV_MYTHS') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
