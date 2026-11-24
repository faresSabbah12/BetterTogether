import { useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Download, FileText, Loader2, Printer, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Callout, PageHero, RelatedPages, Section } from '@/components/common/Page';
import { notify } from '@/lib/notify';
import { usePageMeta } from '@/hooks/usePageMeta';
import { downloadCsv, downloadPdf, useSymptomLog, type SymptomEntry } from '@/hooks/useSymptomLog';
import { useLanguage, useTranslate } from '@/i18n';

type Option = { id: string; label: string };

const NOTES_MAX = 75;
const today = () => new Date().toISOString().slice(0, 10);

export default function Tracker() {
  const { t, list } = useTranslate('tracker');
  const { t: tc } = useTranslate();
  const { lang } = useLanguage();
  const { entries, summary, add, remove, clear, advice, generateAdvice, windowDays } =
    useSymptomLog();
  const headRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [choice, setChoice] = useState<'pdf' | 'print' | null>(null);
  const [includeTips, setIncludeTips] = useState(false);

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const symptoms = list<Option>('SYMPTOMS');
  const sleepLevels = list<Option>('SLEEP_LEVELS');

  const [date, setDate] = useState(today);
  const [symptom, setSymptom] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [sleepImpact, setSleepImpact] = useState('none');
  const [notes, setNotes] = useState('');
  const [customSymptom, setCustomSymptom] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const labelOf = (options: Option[], id: string) =>
    options.find((option) => option.id === id)?.label ?? id;

  // "Other" entries show the text the user typed instead of the generic label.
  const symptomLabel = (entry: SymptomEntry) =>
    entry.symptom === 'other' && entry.customSymptom
      ? entry.customSymptom
      : labelOf(symptoms, entry.symptom);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const custom = customSymptom.trim();
    if (!symptom || !date || (symptom === 'other' && !custom)) {
      notify({ kind: 'error', title: t('FORM_VALIDATION') });
      return;
    }
    const saved = await add({
      date,
      symptom,
      intensity,
      sleepImpact,
      notes: notes.trim(),
      ...(symptom === 'other' && { customSymptom: custom }),
    });
    if (!saved) return;
    notify({ kind: 'success', title: t('FORM_SAVED') });
    setSymptom('');
    setCustomSymptom('');
    setNotes('');
    setIntensity(5);
    setSleepImpact('none');
  }

  async function onDeleteAll() {
    if (window.confirm(t('PRIVACY_DELETE_CONFIRM')) && (await clear())) {
      notify({ kind: 'success', title: t('PRIVACY_DELETE_DONE') });
    }
  }

  async function onConfirmDelete() {
    if (pendingDelete && (await remove(pendingDelete))) setPendingDelete(null);
  }

  async function onGenerateTips() {
    setGenerating(true);
    try {
      await generateAdvice();
    } catch {
      notify({ kind: 'error', title: t('AI_ERROR') });
    } finally {
      setGenerating(false);
    }
  }

  // Renders the hidden report with or without the tips, then prints it or saves it as PDF.
  async function output(kind: 'pdf' | 'print', withTips: boolean) {
    setChoice(null);
    flushSync(() => setIncludeTips(withTips));
    if (kind === 'print') return window.print();
    if (!headRef.current || !bodyRef.current) return;
    setExporting(true);
    try {
      await downloadPdf(headRef.current, bodyRef.current);
    } catch {
      notify({ kind: 'error', title: t('EXPORT_PDF_ERROR') });
    } finally {
      setExporting(false);
    }
  }

  // Tips go in the report only when the visitor accepts; ask just when there are some.
  const onOutput = (kind: 'pdf' | 'print') => (advice ? setChoice(kind) : output(kind, false));

  // Both languages are saved, so a language switch just picks the other list.
  const tips = advice && advice[lang];

  function onExport() {
    const header = [
      t('LIST_DATE'),
      t('LIST_SYMPTOM'),
      t('LIST_INTENSITY'),
      t('LIST_SLEEP'),
      t('LIST_NOTES'),
    ];
    downloadCsv(entries, header, (entry: SymptomEntry) => [
      entry.date,
      symptomLabel(entry),
      String(entry.intensity),
      labelOf(sleepLevels, entry.sleepImpact),
      entry.notes,
    ]);
  }

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_NOTE')}
      />

      <Section>
        <Callout variant="good" title={t('PRIVACY_TITLE')} className="max-w-3xl">
          <p>{t('PRIVACY_BODY')}</p>
          <button
            type="button"
            onClick={onDeleteAll}
            className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 aria-hidden className="size-3.5" />
            {t('PRIVACY_DELETE_ALL')}
          </button>
        </Callout>
      </Section>

      <Section muted className="no-print">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <form onSubmit={onSubmit} className="rounded-3xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('FORM_TITLE')}</h2>

            <div className="mt-5 space-y-4">
              <div>
                <Label htmlFor="entry-date">{t('FORM_DATE')}</Label>
                <Input
                  id="entry-date"
                  type="date"
                  value={date}
                  max={today()}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1.5 w-full"
                  required
                />
              </div>

              <div>
                <Label htmlFor="entry-symptom">{t('FORM_SYMPTOM')}</Label>
                <Select value={symptom} onValueChange={setSymptom}>
                  <SelectTrigger id="entry-symptom" className="mt-1.5 w-full">
                    <SelectValue placeholder={t('FORM_SYMPTOM_PLACEHOLDER')} />
                  </SelectTrigger>
                  <SelectContent>
                    {symptoms.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {symptom === 'other' && (
                  <Input
                    aria-label={t('FORM_SYMPTOM_OTHER')}
                    value={customSymptom}
                    onChange={(event) => setCustomSymptom(event.target.value)}
                    placeholder={t('FORM_SYMPTOM_OTHER_PLACEHOLDER')}
                    maxLength={50}
                    className="mt-2 w-full"
                  />
                )}
              </div>

              <div>
                <Label htmlFor="entry-intensity">
                  {t('FORM_INTENSITY')}: <span className="text-primary">{intensity}</span>
                </Label>
                <input
                  id="entry-intensity"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={intensity}
                  onChange={(event) => setIntensity(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--primary)]"
                  aria-describedby="intensity-hint"
                />
                <p id="intensity-hint" className="mt-1 text-xs text-muted-foreground">
                  {t('FORM_INTENSITY_HINT')}
                </p>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">{t('FORM_SLEEP_IMPACT')}</legend>
                <RadioGroup value={sleepImpact} onValueChange={setSleepImpact} className="gap-2">
                  {sleepLevels.map((level) => (
                    <div key={level.id} className="flex items-center gap-2.5">
                      <RadioGroupItem value={level.id} id={`sleep-${level.id}`} />
                      <Label htmlFor={`sleep-${level.id}`} className="font-normal">
                        {level.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </fieldset>

              <div>
                <Label htmlFor="entry-notes">{t('FORM_NOTES')}</Label>
                <Textarea
                  id="entry-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t('FORM_NOTES_PLACEHOLDER')}
                  rows={3}
                  maxLength={NOTES_MAX}
                  className="mt-1.5 [overflow-wrap:anywhere]"
                />
                <p className="mt-1 text-end text-xs text-muted-foreground latin">
                  {notes.length}/{NOTES_MAX}
                </p>
              </div>

              <Button type="submit" size="lg" className="h-11 w-full">
                {t('FORM_SAVE')}
              </Button>
            </div>
          </form>

          <div className="rounded-3xl border border-border bg-card p-6">
            <TrackerSummary summary={summary} symptoms={symptoms} windowDays={windowDays} />
          </div>
        </div>
      </Section>

      {/* Printable summary — this is what the visitor takes to the clinic. */}
      <Section id="summary" title={t('LIST_TITLE')}>
        <div className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{t('EXPORT_BODY')}</p>
              {entries.length > 0 && (
                <div className="no-print flex flex-wrap gap-2">
                  <Button variant="outline" size="lg" onClick={() => onOutput('print')}>
                    <Printer aria-hidden />
                    {t('EXPORT_PRINT_BUTTON')}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => onOutput('pdf')}
                    disabled={exporting}
                  >
                    {exporting ? (
                      <Loader2 aria-hidden className="animate-spin" />
                    ) : (
                      <FileText aria-hidden />
                    )}
                    {t('EXPORT_PDF')}
                  </Button>
                  <Button variant="outline" size="lg" onClick={onExport}>
                    <Download aria-hidden />
                    {t('EXPORT_CSV')}
                  </Button>
                  <Button
                    size="lg"
                    onClick={onGenerateTips}
                    disabled={!summary.count || generating}
                  >
                    {generating ? (
                      <Loader2 aria-hidden className="animate-spin" />
                    ) : (
                      <Sparkles aria-hidden />
                    )}
                    {generating ? t('AI_LOADING') : advice ? t('AI_REGENERATE') : t('AI_BUTTON')}
                  </Button>
                </div>
              )}
            </div>

            {entries.length === 0 ? (
              <p className="text-muted-foreground">{t('LIST_EMPTY')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-start text-sm">
                  <caption className="sr-only">{t('LIST_TITLE')}</caption>
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="p-3 text-start font-semibold">
                        {t('LIST_DATE')}
                      </th>
                      <th scope="col" className="p-3 text-start font-semibold">
                        {t('LIST_SYMPTOM')}
                      </th>
                      <th scope="col" className="p-3 text-start font-semibold">
                        {t('LIST_INTENSITY')}
                      </th>
                      <th scope="col" className="p-3 text-start font-semibold">
                        {t('LIST_SLEEP')}
                      </th>
                      <th scope="col" className="p-3 text-start font-semibold">
                        {t('LIST_NOTES')}
                      </th>
                      <th scope="col" className="no-print p-3 text-start font-semibold">
                        <span className="sr-only">{t('LIST_DELETE')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="border-b border-border/70 last:border-0">
                        <td className="p-3 text-start">
                          <span className="latin">{entry.date}</span>
                        </td>
                        <td className="p-3">{symptomLabel(entry)}</td>
                        <td className="p-3">{entry.intensity}/10</td>
                        <td className="p-3">{labelOf(sleepLevels, entry.sleepImpact)}</td>
                        <td className="max-w-xs whitespace-normal p-3 text-foreground/75 [overflow-wrap:anywhere]">
                          {entry.notes || '—'}
                        </td>
                        <td className="no-print p-3">
                          <button
                            type="button"
                            onClick={() => setPendingDelete(entry.id)}
                            aria-label={t('LIST_DELETE_ROW')}
                            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 aria-hidden className="size-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-5 border-t border-border pt-4 text-xs leading-[1.85] text-muted-foreground">
              {t('EXPORT_PRINT_NOTE')}
            </p>
          </div>

          {advice && tips && (
            <div data-ai-tips className="print-block rounded-3xl border border-border bg-card p-6">
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <Sparkles aria-hidden className="size-4 text-primary" />
                {t('AI_TITLE')}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('AI_GENERATED_ON')}{' '}
                <span className="latin">
                  {new Date(advice.generatedAt).toLocaleDateString('en-CA')}
                </span>
              </p>
              {advice.stale && (
                <p
                  role="status"
                  className="no-print mt-3 rounded-xl border border-border bg-muted/60 p-3 text-sm"
                >
                  {t('AI_STALE')}
                </p>
              )}
              <ul className="mt-4 space-y-2 ps-5 leading-[1.85]" style={{ listStyle: 'disc' }}>
                {tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
              <p className="mt-5 border-t border-border pt-4 text-xs leading-[1.85] text-muted-foreground">
                {t('AI_NOTE')}
              </p>
            </div>
          )}
        </div>
      </Section>

      {typeof document !== 'undefined' &&
        createPortal(
          <div className="print-report">
            <table className="w-full text-start text-sm text-black">
              <thead>
                <tr>
                  <th className="p-0 font-normal">
                    <div
                      ref={headRef}
                      className="flex items-center justify-between gap-3 border-b-2 border-[#1f6f69] bg-white pb-3 text-start"
                    >
                      <div className="flex items-center gap-3">
                        <img src="/logo.svg" alt="" className="size-12 rounded-xl" />
                        <div>
                          <p className="text-base font-bold">{tc('BRAND_NAME')}</p>
                          <p className="text-xs text-gray-600">{t('EXPORT_PRINT_TITLE')}</p>
                        </div>
                      </div>
                      <p className="latin text-xs text-gray-600">{today()}</p>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-0">
                    <div ref={bodyRef} className="space-y-5 bg-white pt-4">
                      {summary.count > 0 && (
                        <section>
                          <h3 className="font-semibold">
                            {t('SUMMARY_TITLE')} · <span className="latin">{windowDays} days</span>
                          </h3>
                          <dl className="mt-2 grid grid-cols-4 gap-2">
                            {[
                              [t('SUMMARY_ENTRIES'), String(summary.count)],
                              [t('SUMMARY_AVG_INTENSITY'), `${summary.avgIntensity}/10`],
                              [t('SUMMARY_TOP_SYMPTOM'), labelOf(symptoms, summary.topSymptom)],
                              [t('SUMMARY_SLEEP_AFFECTED'), String(summary.sleepAffected)],
                            ].map(([label, value]) => (
                              <div key={label} className="rounded-lg border border-gray-300 p-2">
                                <dt className="text-xs text-gray-600">{label}</dt>
                                <dd className="font-semibold">{value}</dd>
                              </div>
                            ))}
                          </dl>
                        </section>
                      )}
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="border-b border-gray-400">
                            {[
                              'LIST_DATE',
                              'LIST_SYMPTOM',
                              'LIST_INTENSITY',
                              'LIST_SLEEP',
                              'LIST_NOTES',
                            ].map((key) => (
                              <th key={key} className="p-2 text-start font-semibold">
                                {t(key)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {entries.map((entry) => (
                            <tr key={entry.id} className="border-b border-gray-200">
                              <td className="latin p-2 text-start">{entry.date}</td>
                              <td className="p-2">{symptomLabel(entry)}</td>
                              <td className="p-2">{entry.intensity}/10</td>
                              <td className="p-2">{labelOf(sleepLevels, entry.sleepImpact)}</td>
                              <td className="p-2 [overflow-wrap:anywhere]">{entry.notes || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {includeTips && tips && (
                        <section>
                          <h3 className="font-semibold">{t('AI_TITLE')}</h3>
                          <ul className="mt-2 space-y-1 ps-5" style={{ listStyle: 'disc' }}>
                            {tips.map((tip, index) => (
                              <li key={index}>{tip}</li>
                            ))}
                          </ul>
                          <p className="mt-3 text-xs text-gray-600">{t('AI_NOTE')}</p>
                        </section>
                      )}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>,
          document.body,
        )}

      <Dialog open={choice !== null} onOpenChange={(open) => !open && setChoice(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('PDF_CHOICE_TITLE')}</DialogTitle>
            <DialogDescription>
              {t('PDF_CHOICE_BODY')}
              {advice?.stale && ` ${t('PDF_CHOICE_STALE')}`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => output(choice!, false)}>
              {t('PDF_CHOICE_TABLE_ONLY')}
            </Button>
            <Button onClick={() => output(choice!, true)}>
              <Sparkles aria-hidden />
              {t('PDF_CHOICE_WITH_TIPS')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('LIST_DELETE_CONFIRM_TITLE')}</DialogTitle>
            <DialogDescription>{t('LIST_DELETE_CONFIRM_BODY')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              {t('LIST_DELETE_CANCEL')}
            </Button>
            <Button variant="destructive" onClick={onConfirmDelete}>
              {t('LIST_DELETE')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Section muted>
        <div className="space-y-8">
          <Callout variant="warn" title={t('DISCLAIMER_TITLE')} className="max-w-3xl">
            <ul className="space-y-2 ps-5" style={{ listStyle: 'disc' }}>
              {list<string>('DISCLAIMER_ITEMS').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Callout>
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
              { to: '/management', label: tc('NAV_MANAGEMENT') },
              { to: '/resources', label: tc('NAV_RESOURCES') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}

type Summary = ReturnType<typeof useSymptomLog>['summary'];

function TrackerSummary({
  summary,
  symptoms,
  windowDays,
}: {
  summary: Summary;
  symptoms: Option[];
  windowDays: number;
}) {
  const { t } = useTranslate('tracker');
  const labelOf = (id: string) => symptoms.find((option) => option.id === id)?.label ?? id;

  if (!summary.count) {
    return (
      <>
        <h2 className="text-lg font-semibold">{t('SUMMARY_TITLE')}</h2>
        <p className="mt-4 text-sm text-muted-foreground">{t('SUMMARY_EMPTY')}</p>
      </>
    );
  }

  const maxBar = Math.max(...summary.byDay.map(([, value]) => value), 10);

  return (
    <>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ShieldCheck aria-hidden className="size-4 text-primary" />
        {t('SUMMARY_TITLE')}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground latin">{windowDays} days</p>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        <Stat label={t('SUMMARY_ENTRIES')} value={String(summary.count)} />
        <Stat label={t('SUMMARY_AVG_INTENSITY')} value={`${summary.avgIntensity}/10`} />
        <Stat label={t('SUMMARY_TOP_SYMPTOM')} value={labelOf(summary.topSymptom)} />
        <Stat label={t('SUMMARY_SLEEP_AFFECTED')} value={String(summary.sleepAffected)} />
      </dl>

      <h3 className="mt-6 text-sm font-semibold">{t('SUMMARY_CHART_TITLE')}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{t('SUMMARY_CHART_HINT')}</p>
      <ul className="mt-3 flex h-36 items-end gap-1" aria-hidden>
        {summary.byDay.map(([day, value]) => (
          <li
            key={day}
            className="flex-1 rounded-t bg-primary/75"
            style={{ height: `${(value / maxBar) * 100}%` }}
            title={`${day}: ${value}/10`}
          />
        ))}
      </ul>
      {/* Screen readers get the same data as a sentence, since the bars are decorative. */}
      <p className="sr-only">
        {summary.byDay.map(([day, value]) => `${day}: ${value}/10`).join('، ')}
      </p>

      <h3 className="mt-6 text-sm font-semibold">{t('SUMMARY_DISTRIBUTION_TITLE')}</h3>
      <ul className="mt-3 space-y-2">
        {summary.bySymptom.slice(0, 5).map(([id, count]) => (
          <li key={id} className="flex items-center gap-3 text-sm">
            <span className="w-32 shrink-0 truncate">{labelOf(id)}</span>
            <span className="h-2 grow rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${(count / summary.count) * 100}%` }}
              />
            </span>
            <span className="w-6 shrink-0 text-xs text-muted-foreground">{count}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted/60 p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-primary">{value}</dd>
    </div>
  );
}
