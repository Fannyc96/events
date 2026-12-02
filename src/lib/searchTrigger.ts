// 呼叫 Supabase Edge Function「trigger-search」：查詢／觸發自動搜尋或網址匯入（GitHub Actions）
// kind = 'search'（自動搜尋）| 'urls'（從網址整理事件）
import { anonKey, CONFIG_ERROR, url } from './supabase';

export interface RunInfo {
  status: string; // queued | in_progress | completed
  conclusion: string | null; // success | failure | cancelled ...
  created_at: string;
  updated_at: string;
  html_url: string;
}

export interface TriggerResponse {
  ok: boolean;
  message?: string;
  lastRun: RunInfo | null;
}

export type RunKind = 'search' | 'urls';

async function call(method: 'GET' | 'POST', kind: RunKind, urls?: string[]): Promise<TriggerResponse> {
  if (!url || !anonKey) throw new Error(CONFIG_ERROR);
  let res: Response;
  try {
    res =
      method === 'GET'
        ? await fetch(`${url}/functions/v1/trigger-search?kind=${kind}`, { headers: { apikey: anonKey } })
        : await fetch(`${url}/functions/v1/trigger-search`, {
            method: 'POST',
            headers: { apikey: anonKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind, urls }),
          });
  } catch {
    throw new Error('連不到搜尋服務（Edge Function 可能還沒部署）');
  }
  const body = (await res.json().catch(() => null)) as TriggerResponse | null;
  if (!body) throw new Error(`搜尋服務回應錯誤（${res.status}）`);
  return body;
}

export const getRunStatus = (kind: RunKind) => call('GET', kind);
export const triggerRun = (kind: RunKind, urls?: string[]) => call('POST', kind, urls);

export const isRunning = (r: RunInfo | null) => !!r && r.status !== 'completed';

function hm(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 狀態的顯示文字 */
export function statusText(r: RunInfo | null, kind: RunKind = 'search'): string {
  const name = kind === 'urls' ? '網址匯入' : '搜尋';
  if (!r) return kind === 'urls' ? '貼上新聞網址，自動整理成待審核事件' : '還沒有搜尋紀錄';
  if (isRunning(r)) return `${name}中…（${hm(r.created_at)} 開始，約 ${kind === 'urls' ? '2–5' : '5–10'} 分鐘）`;
  if (r.conclusion === 'success') return `上次${name}：${hm(r.updated_at)} 完成`;
  if (r.conclusion === 'cancelled') return `上次${name}已取消（${hm(r.updated_at)}）`;
  return `上次${name}失敗（${hm(r.updated_at)}）`;
}
