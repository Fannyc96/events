import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchEvents, purgeOlderThan } from '../lib/api';
import { todayIso } from '../lib/dates';
import { retentionCutoff } from '../lib/search';
import type { EventRow } from '../lib/types';

export function useEvents() {
  const [all, setAll] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setAll(await fetchEvents());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 開頁時先清掉超過一年的舊事件（失敗不影響顯示），再讀資料
    void purgeOlderThan(retentionCutoff(todayIso()))
      .catch(() => undefined)
      .then(reload);
  }, [reload]);

  const events = useMemo(() => all.filter((e) => e.status === 'approved'), [all]);
  const pending = useMemo(() => all.filter((e) => e.status === 'pending'), [all]);

  return { events, pending, loading, error, reload };
}
