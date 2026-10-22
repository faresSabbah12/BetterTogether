import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Download, ExternalLink, FileText, Film, Library } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  ReviewBadge,
  Section,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { toKey, useTranslate } from '@/i18n';

type ResourceType = 'booklet' | 'video' | 'worksheet' | 'guide' | 'reference';

type Item = {
  id: string;
  type: ResourceType;
  title: string;
  description: string;
  format: string;
  file: string;
  placeholder: boolean;
  linkTo?: string;
  reviewed?: string;
};

type Reference = { title: string; publisher: string; url: string };

const TYPE_ICON: Record<ResourceType, LucideIcon> = {
  booklet: BookOpen,
  video: Film,
  worksheet: FileText,
  guide: Library,
  reference: ExternalLink,
};

const FILTERS: ('all' | ResourceType)[] = ['all', 'booklet', 'video', 'guide', 'worksheet'];

export default function Resources() {
  const { t, list } = useTranslate('resources');
  const { t: tc } = useTranslate();
  const [filter, setFilter] = useState<'all' | ResourceType>('all');

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const items = list<Item>('ITEMS');
  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.type === filter)),
    [items, filter],
  );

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
        <div role="group" aria-label={t('FILTERS_LABEL')} className="mb-8 flex flex-wrap gap-2">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                filter === value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-brand-soft/40'
              }`}
            >
              {t(toKey('FILTERS', value))}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="text-muted-foreground">{t('EMPTY_RESULT')}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => {
              const Icon = TYPE_ICON[item.type];
              return (
                <li key={item.id}>
                  <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft/70 text-primary">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      {item.placeholder && (
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[0.68rem] font-medium text-secondary-foreground">
                          {tc('LABELS_PLACEHOLDER')}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-semibold">{item.title}</h2>
                    <p className="mt-2 grow text-sm leading-[1.85] text-foreground/70">
                      {item.description}
                    </p>

                    <p className="mt-3 text-xs text-muted-foreground">
                      {t(toKey('TYPE_LABELS', item.type))} · {item.format}
                    </p>
                    <ReviewBadge date={item.reviewed} className="mt-1.5" />

                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.placeholder ? (
                        <span className="inline-flex h-9 items-center rounded-lg border border-dashed border-border px-3 text-xs text-muted-foreground">
                          {tc('LABELS_PLACEHOLDER_HINT')}
                        </span>
                      ) : (
                        <Button asChild size="lg" variant="outline">
                          <a href={item.file} download>
                            <Download aria-hidden />
                            {tc('ACTIONS_DOWNLOAD')}
                          </a>
                        </Button>
                      )}
                      {item.linkTo && (
                        <Button asChild size="lg" variant="ghost">
                          <Link to={item.linkTo}>
                            {tc('ACTIONS_VIEW')}
                            <ArrowLeft aria-hidden className="ltr:-scale-x-100" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section muted title={t('REFERENCES_TITLE')} lead={t('REFERENCES_LEAD')}>
        <ul className="grid max-w-4xl gap-3 sm:grid-cols-2">
          {list<Reference>('REFERENCES_ITEMS').map((reference) => (
            <li key={reference.url}>
              <a
                href={reference.url}
                target="_blank"
                rel="noreferrer noopener"
                className="flex h-full flex-col rounded-2xl border border-border bg-card p-4 shadow-xs transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md"
              >
                <span className="latin text-sm font-medium">{reference.title}</span>
                <span className="latin mt-1 text-xs text-muted-foreground">
                  {reference.publisher}
                </span>
                <span className="mt-3 inline-flex items-center gap-1 text-xs text-primary">
                  <ExternalLink aria-hidden className="size-3" />
                  {tc('ACTIONS_VIEW')}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-muted-foreground">{t('REFERENCES_DISCLAIMER')}</p>
      </Section>

      <Section>
        <div className="space-y-8">
          <Callout variant="info" title={t('HOW_TO_ADD_TITLE')} className="max-w-3xl">
            <p>{t('HOW_TO_ADD_BODY')}</p>
          </Callout>
          <MedicalDisclaimer className="max-w-3xl" />
          <RelatedPages
            links={[
              { to: '/activities', label: tc('NAV_ACTIVITIES') },
              { to: '/management', label: tc('NAV_MANAGEMENT') },
              { to: '/tracker', label: tc('NAV_TRACKER') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
