import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/i18n';

// Arabic-Indic digits (٠-٩) -> 0-9, so the box works on an Arabic keyboard too.
const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/**
 * Previous / page box / next, with "Page X of Y" under it. Renders nothing for one page.
 * The box takes a page number on Enter or blur: below 1 -> 1, past the end -> last page.
 */
export function Pagination({
  page,
  pageCount,
  onChange,
  label,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** Accessible name of the nav landmark. */
  label?: string;
}) {
  const { t } = useTranslate();
  const [draft, setDraft] = useState<string | null>(null); // null = show the real page
  const text = draft ?? String(page);
  if (pageCount < 2) return null;

  function commit() {
    const n = parseInt(toLatin(text), 10);
    const next = Number.isNaN(n) ? page : Math.min(Math.max(n, 1), pageCount);
    setDraft(null); // also snaps junk / out-of-range input back
    if (next !== page) onChange(next);
  }

  return (
    <nav aria-label={label ?? t('PAGER_LABEL')} className="mt-4 grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
          {t('PAGER_PREV')}
        </Button>
        <Input
          value={text}
          inputMode="numeric"
          dir="ltr"
          aria-label={t('PAGER_GO_TO')}
          onChange={(event) => setDraft(event.target.value.replace(/[^\d٠-٩]/g, ''))}
          onBlur={commit}
          onKeyDown={(event) => event.key === 'Enter' && commit()}
          className="latin w-16 text-center"
        />
        <Button variant="outline" disabled={page === pageCount} onClick={() => onChange(page + 1)}>
          {t('PAGER_NEXT')}
          <ChevronRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">
        {t('PAGER_PAGE_OF', { page, pages: pageCount })}
      </p>
    </nav>
  );
}
