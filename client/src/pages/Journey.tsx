import { CalendarClock, CircleDot, Flag } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Callout,
  MedicalDisclaimer,
  PageHero,
  RelatedPages,
  ReviewBadge,
  Section,
  SourceList,
} from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

type Stage = {
  key: string;
  name: string;
  nameEn: string;
  when: string;
  summary: string;
  signs: string[];
};
type Block = { id: string; title: string; paragraphs: string[] };
type Faq = { q: string; a: string };

const STAGE_ICONS = [CircleDot, Flag, CalendarClock];

export default function Journey() {
  const { t, list } = useTranslate('journey');
  const { t: tc } = useTranslate('common');

  usePageMeta(t('meta.title'), t('meta.description'));

  const sections = list<Block>('sections');
  const stages = list<Stage>('stages');
  const findSection = (id: string) => sections.find((section) => section.id === id);

  const what = findSection('what');
  const timeline = findSection('timeline');
  const periods = findSection('periods');
  const diagnosis = findSection('diagnosis');

  return (
    <>
      <PageHero
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        lead={t('hero.lead')}
        note={t('hero.reviewNote')}
      >
        <ReviewBadge />
      </PageHero>

      {what && (
        <Section id={what.id} title={what.title}>
          <div className="prose-ar">
            {what.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Section>
      )}

      {timeline && (
        <Section id={timeline.id} muted title={timeline.title} lead={timeline.paragraphs[0]}>
          <ol className="relative space-y-5 border-s-2 border-border ps-6">
            {stages.map((stage, index) => {
              const Icon = STAGE_ICONS[index] ?? CircleDot;
              return (
                <li key={stage.key} className="relative">
                  <span
                    aria-hidden
                    className="absolute -start-[2.15rem] top-1 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground"
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-lg font-semibold">{stage.name}</h3>
                      <span className="latin text-xs text-muted-foreground">{stage.nameEn}</span>
                    </div>
                    <p className="mt-1 text-xs text-primary">{stage.when}</p>
                    <p className="mt-3 text-sm leading-[1.9] text-foreground/80">{stage.summary}</p>
                    <ul
                      className="mt-3 space-y-1.5 ps-5 text-sm text-foreground/75"
                      style={{ listStyle: 'disc' }}
                    >
                      {stage.signs.map((sign) => (
                        <li key={sign}>{sign}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ol>
        </Section>
      )}

      {periods && (
        <Section id={periods.id} title={periods.title} lead={periods.paragraphs[0]}>
          <Accordion type="single" collapsible className="max-w-3xl">
            {list<Faq>('faqs').map((faq) => (
              <AccordionItem key={faq.q} value={faq.q}>
                <AccordionTrigger className="text-start">{faq.q}</AccordionTrigger>
                <AccordionContent className="leading-[1.9] text-foreground/80">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>
      )}

      {diagnosis && (
        <Section id={diagnosis.id} muted title={diagnosis.title}>
          <div className="prose-ar">
            {diagnosis.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <Callout variant="warn" title={t('callout.title')} className="mt-6 max-w-2xl">
            <p>{t('callout.body')}</p>
          </Callout>
        </Section>
      )}

      <Section>
        <div className="space-y-8">
          <MedicalDisclaimer className="max-w-3xl" />
          <SourceList items={list<string>('sources')} />
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('nav.symptoms') },
              { to: '/management', label: tc('nav.management') },
              { to: '/faq', label: tc('nav.faq') },
              { to: '/tracker', label: tc('nav.tracker') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
