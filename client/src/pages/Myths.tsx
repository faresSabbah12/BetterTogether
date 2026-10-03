import { CircleCheck, CircleX } from 'lucide-react';
import {
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  ReviewBadge,
  Section,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

type Myth = {
  id: string;
  myth: string;
  fact: string;
  why: string;
  source: string;
};

export default function Myths() {
  const { t, list } = useTranslate('myths');
  const { t: tc } = useTranslate();

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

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
        <ul className="grid gap-5 md:grid-cols-2">
          {list<Myth>('ITEMS').map((item) => (
            <li key={item.id}>
              <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
                <div className="border-b border-border bg-secondary/35 p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-secondary-foreground">
                    <CircleX aria-hidden className="size-3.5" />
                    {t('LABELS_MYTH')}
                  </p>
                  <p className="leading-[1.85] text-foreground/75">{item.myth}</p>
                </div>

                <div className="grow p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent-foreground">
                    <CircleCheck aria-hidden className="size-3.5" />
                    {t('LABELS_FACT')}
                  </p>
                  <p className="font-medium leading-[1.85]">{item.fact}</p>

                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium text-primary">
                      {t('LABELS_SHOW_MORE')}
                    </summary>
                    <p className="mt-2 leading-[1.9] text-foreground/80">{item.why}</p>
                    <p className="latin mt-3 text-xs text-muted-foreground">
                      {tc('LABELS_SOURCE')}: {item.source}
                    </p>
                  </details>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </Section>

      <Section muted>
        <div className="space-y-8">
          <MedicalDisclaimer className="max-w-3xl" />
          <RelatedPages
            links={[
              { to: '/management', label: tc('NAV_MANAGEMENT') },
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
              { to: '/faq', label: tc('NAV_FAQ') },
              { to: '/resources', label: tc('NAV_RESOURCES') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
