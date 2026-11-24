import { useCallback, useEffect, useState } from 'react';

const storeFor = (area: string) => (area === 'session' ? sessionStorage : localStorage);

/**
 * State that survives a reload, stored only in this browser.
 * `area: 'session'` keeps it for this tab only — gone when the tab closes.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  area: 'local' | 'session' = 'local',
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = storeFor(area).getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      storeFor(area).setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked or full — keep working in memory */
    }
  }, [key, value, area]);

  const remove = useCallback(() => {
    try {
      storeFor(area).removeItem(key);
    } catch {
      /* ignore */
    }
    setValue(initialValue);
  }, [key, initialValue, area]);

  return [value, setValue, remove] as const;
}
