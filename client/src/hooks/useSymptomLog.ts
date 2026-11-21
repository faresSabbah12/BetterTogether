import { useMemo } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';

export type SymptomEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  symptom: string; // id from tracker.json -> symptoms
  intensity: number; // 1..10
  sleepImpact: string; // id from tracker.json -> sleepLevels
  notes: string;
  customSymptom?: string; // free text, only when symptom === 'other'
};

const STORAGE_KEY = 'bt.symptomLog';
const WINDOW_DAYS = 30;

function daysAgo(iso: string) {
  const then = new Date(`${iso}T00:00:00`).getTime();
  return Math.floor((Date.now() - then) / 86_400_000);
}

/**
 * The symptom tracker's data layer. Everything stays in this browser:
 * no network calls, no identifiers, and a single delete-all.
 */
export function useSymptomLog() {
  const [entries, setEntries, clear] = useLocalStorage<SymptomEntry[]>(STORAGE_KEY, []);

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

  function add(entry: Omit<SymptomEntry, 'id'>) {
    setEntries((previous) => [...previous, { ...entry, id: crypto.randomUUID() }]);
  }

  function remove(id: string) {
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }

  return { entries: sorted, summary, add, remove, clear, windowDays: WINDOW_DAYS };
}

/** Builds a CSV file from the log and hands it to the browser as a download. */
export function downloadCsv(entries: SymptomEntry[], labels: (entry: SymptomEntry) => string[]) {
  const header = ['date', 'symptom', 'intensity', 'sleep_impact', 'notes'];
  const rows = entries.map((entry) =>
    labels(entry)
      .map((cell) => `"${cell.replace(/"/g, '""')}"`)
      .join(','),
  );
  // Byte-order mark so Excel opens the Arabic text as UTF-8.
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + [header.join(','), ...rows].join('\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `symptom-log-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
