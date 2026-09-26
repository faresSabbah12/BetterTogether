import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import {
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  ReviewBadge,
  Section,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { normalize } from '@/lib/assistant';

type Faq = { q: string; a: string; link?: string };
type Category = { id: string; title: string; items: Faq[] };

export default function FaqPage() {
  const { t, list } = useTranslate('faq');
  const { t: tc } = useTranslate('common');
  const [query, setQuery] = useState('');

  usePageMeta(t('meta.title'), t('meta.description'));

  const categories = list<Category>('categories');

  const filtered = useMemo(() => {
    const needle = normalize(query);
    if (!needle) return categories;
    return categories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => normalize(`${item.q} ${item.a}`).includes(needle)),
      }))
      .filter((category) => category.items.length > 0);
  }, [categories, query]);

  const count = filtered.reduce((total, category) => total + category.items.length, 0);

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
        <div className="mb-8 max-w-md">
          <label htmlFor="faq-search" className="mb-2 block text-sm font-medium">
            {t('search.label')}
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="faq-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('search.placeholder')}
              className="h-10 ps-9"
            />
          </div>
          <p aria-live="polite" className="mt-2 text-xs text-muted-foreground">
            {query && t('search.resultsCount', { count })}
          </p>
        </div>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground">{t('search.empty')}</p>
        ) : (
          <div className="max-w-3xl space-y-10">
            {filtered.map((category) => (
              <section key={category.id} id={category.id} className="scroll-mt-24">
                <h2 className="mb-4 text-xl font-semibold">{category.title}</h2>
                <Accordion type="single" collapsible>
                  {category.items.map((item) => (
                    <AccordionItem key={item.q} value={item.q}>
                      <AccordionTrigger className="text-start">{item.q}</AccordionTrigger>
                      <AccordionContent className="leading-[1.9] text-foreground/80">
                        <p>{item.a}</p>
                        {item.link && (
                          <Link
                            to={item.link}
                            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                          >
                            <ArrowLeft aria-hidden className="size-3.5" />
                            {tc('actions.readMore')}
                          </Link>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            ))}
          </div>
        )}
      </Section>

      <Section muted>
        <div className="space-y-8">
          <div className="max-w-3xl rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('cta.title')}</h2>
            <p className="mt-2 text-sm leading-[1.9] text-foreground/80">{t('cta.body')}</p>
            <Link
              to="/about#contact"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {t('cta.contact')}
            </Link>
          </div>
          <MedicalDisclaimer className="max-w-3xl" />
          <RelatedPages
            links={[
              { to: '/journey', label: tc('nav.journey') },
              { to: '/symptoms', label: tc('nav.symptoms') },
              { to: '/management', label: tc('nav.management') },
              { to: '/myths', label: tc('nav.myths') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
