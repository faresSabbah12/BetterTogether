import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { trackerApi, type SymptomAdviceDto } from '@/lib/api';
import { notify } from '@/lib/notify';

export type SymptomEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  symptom: string; // id from tracker.json -> symptoms
  intensity: number; // 1..10
  sleepImpact: string; // id from tracker.json -> sleepLevels
  notes: string;
  customSymptom?: string | null; // free text, only when symptom === 'other'
};

const WINDOW_DAYS = 30;

function daysAgo(iso: string) {
  const then = new Date(`${iso}T00:00:00`).getTime();
  return Math.floor((Date.now() - then) / 86_400_000);
}

/**
 * The symptom tracker's data layer. Entries live on the server, per signed-in
 * user (the /tracker route already requires an account).
 */
export function useSymptomLog() {
  const { getToken } = useAuth();
  const [entries, setEntries] = useState<SymptomEntry[]>([]);
  const [advice, setAdvice] = useState<SymptomAdviceDto | null>(null);

  /** Re-reads the saved advice, which also tells us whether it is out of date. */
  const refreshAdvice = useCallback(async () => {
    try {
      setAdvice((await trackerApi(await getToken()).getAdvice()) ?? null);
    } catch {
      /* the advice box is optional: keep what we have */
    }
  }, [getToken]);

  useEffect(() => {
    (async () => {
      try {
        setEntries(await trackerApi(await getToken()).list());
      } catch {
        notify({ kind: 'error', title: 'Could not load your entries.' });
      }
      await refreshAdvice();
    })();
  }, [getToken, refreshAdvice]);

  const sorted = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries],
  );

  const recent = useMemo(
    () => entries.filter((entry) => daysAgo(entry.date) <= WINDOW_DAYS),
    [entries],
  );

  const summary = useMemo(() => {
    if (!recent.length) {
      return {
        count: 0,
        avgIntensity: 0,
        topSymptom: '',
        sleepAffected: 0,
        byDay: [],
        bySymptom: [],
      };
    }

    const counts = new Map<string, number>();
    recent.forEach((entry) => counts.set(entry.symptom, (counts.get(entry.symptom) ?? 0) + 1));

    // Highest intensity recorded per calendar day, oldest first.
    const perDay = new Map<string, number>();
    recent.forEach((entry) =>
      perDay.set(entry.date, Math.max(perDay.get(entry.date) ?? 0, entry.intensity)),
    );

    return {
      count: recent.length,
      avgIntensity:
        Math.round((recent.reduce((sum, e) => sum + e.intensity, 0) / recent.length) * 10) / 10,
      topSymptom: [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0],
      sleepAffected: recent.filter((entry) => entry.sleepImpact !== 'none').length,
      byDay: [...perDay.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      bySymptom: [...counts.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [recent]);

  /** Each action resolves true on success so the caller can toast after the server answers. */
  async function add(entry: Omit<SymptomEntry, 'id'>) {
    try {
      const saved = await trackerApi(await getToken()).add(entry);
      setEntries((previous) => [...previous, saved]);
      void refreshAdvice();
      return true;
    } catch {
      notify({ kind: 'error', title: 'Could not save the entry.' });
      return false;
    }
  }

  async function remove(id: string) {
    try {
      await trackerApi(await getToken()).remove(id);
      setEntries((previous) => previous.filter((entry) => entry.id !== id));
      void refreshAdvice();
      return true;
    } catch {
      notify({ kind: 'error', title: 'Could not delete the entry.' });
      return false;
    }
  }

  async function clear() {
    try {
      await trackerApi(await getToken()).clear();
      setEntries([]);
      setAdvice(null);
      return true;
    } catch {
      notify({ kind: 'error', title: 'Could not delete the entries.' });
      return false;
    }
  }

  /** Writes and saves fresh advice (both languages). Throws on failure. */
  async function generateAdvice() {
    setAdvice(await trackerApi(await getToken()).generateAdvice());
  }

  return {
    entries: sorted,
    summary,
    add,
    remove,
    clear,
    advice,
    generateAdvice,
    windowDays: WINDOW_DAYS,
  };
}

/** Saves `node` as a multi-page A4 PDF. Rendered by the browser itself, so Arabic stays shaped. */
export async function downloadPdf(header: HTMLElement, body: HTMLElement) {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  const opts = { pixelRatio: 2, backgroundColor: '#ffffff' };
  const head = await toCanvas(header, opts);
  const canvas = await toCanvas(body, opts);

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 10;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  const mm = (px: number) => (px * width) / canvas.width;
  const headMm = (head.height * width) / head.width;
  const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2 - headMm;
  const pxPerPage = Math.floor((canvas.width * pageHeight) / width);
  const headUrl = head.toDataURL('image/png');

  // The header is drawn on every page; the body is cut into page-sized slices.
  // ponytail: fixed-height slices, so a table row can split at a page edge.
  for (let y = 0; y < canvas.height; y += pxPerPage) {
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = Math.min(pxPerPage, canvas.height - y);
    slice.getContext('2d')!.drawImage(canvas, 0, -y);
    if (y) pdf.addPage();
    pdf.addImage(headUrl, 'PNG', margin, margin, width, headMm);
    pdf.addImage(
      slice.toDataURL('image/png'),
      'PNG',
      margin,
      margin + headMm,
      width,
      mm(slice.height),
    );
  }
  pdf.save(`symptom-log-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** Builds a CSV file from the log and hands it to the browser as a download. */
export function downloadCsv(
  entries: SymptomEntry[],
  header: string[],
  labels: (entry: SymptomEntry) => string[],
) {
  // Quote every cell; a leading = + - @ would run as a formula in Excel, so prefix a '.
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const rows = [header, ...entries.map(labels)].map((r) => r.map(cell).join(','));
  // Byte-order mark so Excel opens the Arabic text as UTF-8; CRLF is the CSV standard.
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + rows.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `symptom-log-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
