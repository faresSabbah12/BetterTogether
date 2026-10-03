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
  const { t: tc } = useTranslate('common');

  usePageMeta(t('meta.title'), t('meta.description'));

  return (
    <>
      <PageHero
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        lead={t('hero.lead')}
        note={t('hero.note')}
      >
        <ReviewBadge />
      </PageHero>

      <Section>
        <ul className="grid gap-5 md:grid-cols-2">
          {list<Myth>('items').map((item) => (
            <li key={item.id}>
              <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
                <div className="border-b border-border bg-secondary/35 p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-secondary-foreground">
                    <CircleX aria-hidden className="size-3.5" />
                    {t('labels.myth')}
                  </p>
                  <p className="leading-[1.85] text-foreground/75">{item.myth}</p>
                </div>

                <div className="grow p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent-foreground">
                    <CircleCheck aria-hidden className="size-3.5" />
                    {t('labels.fact')}
                  </p>
                  <p className="font-medium leading-[1.85]">{item.fact}</p>

                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium text-primary">
                      {t('labels.showMore')}
                    </summary>
                    <p className="mt-2 leading-[1.9] text-foreground/80">{item.why}</p>
                    <p className="latin mt-3 text-xs text-muted-foreground">
                      {tc('labels.source')}: {item.source}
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
              { to: '/management', label: tc('nav.management') },
              { to: '/symptoms', label: tc('nav.symptoms') },
              { to: '/faq', label: tc('nav.faq') },
              { to: '/resources', label: tc('nav.resources') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
