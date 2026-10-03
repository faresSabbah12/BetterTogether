import { useState } from 'react';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { Callout, PageHero, PrintButton, RelatedPages, Section } from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { downloadCsv, useSymptomLog, type SymptomEntry } from '@/hooks/useSymptomLog';
import { useTranslate } from '@/i18n';

type Option = { id: string; label: string };

const today = () => new Date().toISOString().slice(0, 10);

export default function Tracker() {
  const { t, list } = useTranslate('tracker');
  const { t: tc } = useTranslate('common');
  const { entries, summary, add, remove, clear, windowDays } = useSymptomLog();

  usePageMeta(t('meta.title'), t('meta.description'));

  const symptoms = list<Option>('symptoms');
  const sleepLevels = list<Option>('sleepLevels');

  const [date, setDate] = useState(today);
  const [symptom, setSymptom] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [sleepImpact, setSleepImpact] = useState('none');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');

  const labelOf = (options: Option[], id: string) =>
    options.find((option) => option.id === id)?.label ?? id;

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!symptom || !date) {
      setMessage(t('form.validation'));
      return;
    }
    add({ date, symptom, intensity, sleepImpact, notes: notes.trim() });
    setMessage(t('form.saved'));
    setSymptom('');
    setNotes('');
    setIntensity(5);
    setSleepImpact('none');
  }

  function onDeleteAll() {
    if (window.confirm(t('privacy.deleteConfirm'))) {
      clear();
      setMessage(t('privacy.deleteDone'));
    }
  }

  function onExport() {
    downloadCsv(entries, (entry: SymptomEntry) => [
      entry.date,
      labelOf(symptoms, entry.symptom),
      String(entry.intensity),
      labelOf(sleepLevels, entry.sleepImpact),
      entry.notes,
    ]);
  }

  return (
    <>
      <PageHero
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        lead={t('hero.lead')}
        note={t('hero.note')}
      />

      <Section>
        <Callout variant="good" title={t('privacy.title')} className="max-w-3xl">
          <p>{t('privacy.body')}</p>
          <button
            type="button"
            onClick={onDeleteAll}
            className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
          >
            <Trash2 aria-hidden className="size-3.5" />
            {t('privacy.deleteAll')}
          </button>
        </Callout>
      </Section>

      <Section muted className="no-print">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <form onSubmit={onSubmit} className="rounded-3xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('form.title')}</h2>

            <div className="mt-5 space-y-4">
              <div>
                <Label htmlFor="entry-date">{t('form.date')}</Label>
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
                <Label htmlFor="entry-symptom">{t('form.symptom')}</Label>
                <Select value={symptom} onValueChange={setSymptom}>
                  <SelectTrigger id="entry-symptom" className="mt-1.5 w-full">
                    <SelectValue placeholder={t('form.symptomPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {symptoms.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="entry-intensity">
                  {t('form.intensity')}: <span className="text-primary">{intensity}</span>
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
                  {t('form.intensityHint')}
                </p>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">{t('form.sleepImpact')}</legend>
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
                <Label htmlFor="entry-notes">{t('form.notes')}</Label>
                <Textarea
                  id="entry-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t('form.notesPlaceholder')}
                  rows={3}
                  maxLength={400}
                  className="mt-1.5"
                />
              </div>

              <Button type="submit" size="lg" className="h-11 w-full">
                {t('form.save')}
              </Button>

              <p aria-live="polite" className="min-h-5 text-sm text-accent-foreground">
                {message}
              </p>
            </div>
          </form>

          <div className="rounded-3xl border border-border bg-card p-6">
            <TrackerSummary summary={summary} symptoms={symptoms} windowDays={windowDays} />
          </div>
        </div>
      </Section>

      {/* Printable summary — this is what the visitor takes to the clinic. */}
      <Section id="summary" title={t('summary.title')}>
        <div className="print-block rounded-3xl border border-border bg-card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{t('export.body')}</p>
            <div className="no-print flex gap-2">
              <PrintButton label={t('export.print')} />
              <Button variant="outline" size="lg" onClick={onExport} disabled={!entries.length}>
                <Download aria-hidden />
                {t('export.csv')}
              </Button>
            </div>
          </div>

          <h3 className="hidden text-lg font-semibold print:block">{t('export.printTitle')}</h3>

          {entries.length === 0 ? (
            <p className="text-muted-foreground">{t('list.empty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-start text-sm">
                <caption className="sr-only">{t('list.title')}</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="p-3 text-start font-semibold">
                      {t('list.date')}
                    </th>
                    <th scope="col" className="p-3 text-start font-semibold">
                      {t('list.symptom')}
                    </th>
                    <th scope="col" className="p-3 text-start font-semibold">
                      {t('list.intensity')}
                    </th>
                    <th scope="col" className="p-3 text-start font-semibold">
                      {t('list.sleep')}
                    </th>
                    <th scope="col" className="p-3 text-start font-semibold">
                      {t('list.notes')}
                    </th>
                    <th scope="col" className="no-print p-3 text-start font-semibold">
                      <span className="sr-only">{t('list.delete')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id} className="border-b border-border/70 last:border-0">
                      <td className="latin p-3 text-start">{entry.date}</td>
                      <td className="p-3">{labelOf(symptoms, entry.symptom)}</td>
                      <td className="p-3">{entry.intensity}/10</td>
                      <td className="p-3">{labelOf(sleepLevels, entry.sleepImpact)}</td>
                      <td className="max-w-xs p-3 text-foreground/75">{entry.notes || '—'}</td>
                      <td className="no-print p-3">
                        <button
                          type="button"
                          onClick={() => remove(entry.id)}
                          aria-label={t('list.deleteRow')}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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
            {t('export.printNote')}
          </p>
        </div>
      </Section>

      <Section muted>
        <div className="space-y-8">
          <Callout variant="warn" title={t('disclaimer.title')} className="max-w-3xl">
            <ul className="space-y-2 ps-5" style={{ listStyle: 'disc' }}>
              {list<string>('disclaimer.items').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Callout>
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('nav.symptoms') },
              { to: '/management', label: tc('nav.management') },
              { to: '/resources', label: tc('nav.resources') },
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
        <h2 className="text-lg font-semibold">{t('summary.title')}</h2>
        <p className="mt-4 text-sm text-muted-foreground">{t('summary.empty')}</p>
      </>
    );
  }

  const maxBar = Math.max(...summary.byDay.map(([, value]) => value), 10);

  return (
    <>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ShieldCheck aria-hidden className="size-4 text-primary" />
        {t('summary.title')}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground latin">{windowDays} days</p>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        <Stat label={t('summary.entries')} value={String(summary.count)} />
        <Stat label={t('summary.avgIntensity')} value={`${summary.avgIntensity}/10`} />
        <Stat label={t('summary.topSymptom')} value={labelOf(summary.topSymptom)} />
        <Stat label={t('summary.sleepAffected')} value={String(summary.sleepAffected)} />
      </dl>

      <h3 className="mt-6 text-sm font-semibold">{t('summary.chartTitle')}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{t('summary.chartHint')}</p>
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

      <h3 className="mt-6 text-sm font-semibold">{t('summary.distributionTitle')}</h3>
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
