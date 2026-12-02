import { useCallback, useEffect, useRef, useState } from 'react';
import { getRunStatus, isRunning, triggerRun, type RunInfo, type RunKind } from '../lib/searchTrigger';

const POLL_MS = 20000;

/** 自動搜尋／網址匯入的狀態：開頁時查一次；執行中每 20 秒查一次，結束時呼叫 onFinished（重新讀事件） */
export function useSearchRun(kind: RunKind, onFinished: () => void, flash: (msg: string, ms?: number) => void) {
  const [run, setRun] = useState<RunInfo | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const wasRunning = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const r = await getRunStatus(kind);
      if (!r.ok) throw new Error(r.message ?? '讀取失敗');
      setRun(r.lastRun);
      setError(null);
      if (wasRunning.current && !isRunning(r.lastRun)) onFinished();
      wasRunning.current = isRunning(r.lastRun);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoaded(true);
    }
  }, [kind, onFinished]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const running = isRunning(run);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(t);
  }, [running, refresh]);

  /** 觸發；成功回傳 true */
  const start = useCallback(async (urls?: string[]): Promise<boolean> => {
    setBusy(true);
    try {
      const r = await triggerRun(kind, urls);
      flash(r.message ?? (r.ok ? '已開始搜尋' : '無法開始搜尋'), 3000);
      if (r.ok) {
        // GitHub 建立 run 需要幾秒，先顯示為排隊中
        wasRunning.current = true;
        setRun({ status: 'queued', conclusion: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), html_url: '' });
        window.setTimeout(() => void refresh(), 5000);
        return true;
      }
      if (r.lastRun) {
        setRun(r.lastRun);
        wasRunning.current = isRunning(r.lastRun);
      }
      return false;
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e), 4000);
      return false;
    } finally {
      setBusy(false);
    }
  }, [kind, flash, refresh]);

  return { run, loaded, error, busy, running, start };
}
