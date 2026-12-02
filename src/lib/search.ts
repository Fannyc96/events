// 事件搜尋（純函式）：關鍵字以空白分隔，每個關鍵字都要出現在
// 標題、stakeholder、地點、備註、顯示日期或分類名稱其中之一（不分大小寫）。
import { categoryOf } from './categories';
import type { EventRow } from './types';

function haystack(e: EventRow): string {
  return [e.title, e.stakeholder, e.location, e.note, e.date_label, categoryOf(e.category).name]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function searchEvents(events: EventRow[], query: string): EventRow[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return events
    .filter((e) => {
      const h = haystack(e);
      return terms.every((t) => h.includes(t));
    })
    .sort((a, b) => (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0));
}

/** 全部未來事件：結束日 ≥ 今天 */
export function futureEvents(events: EventRow[], today: string): EventRow[] {
  return events.filter((e) => e.end_date >= today);
}

/** 保留期限：只留結束日在一年內（含未來）的事件。回傳最早保留的結束日，例如今天 2026-12-02 → 2025-12-02 */
export function retentionCutoff(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const dt = new Date(y - 1, m - 1, d);
  // 2/29 往前一年會跑到 3/1，改成 2/28
  if (dt.getMonth() !== m - 1) dt.setDate(0);
  const pad = (n: number) => (n < 10 ? '0' : '') + n;
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

/** 全部事件（含過去一年）：結束日 ≥ 一年前的今天 */
export function pastYearAndFuture(events: EventRow[], today: string): EventRow[] {
  const cutoff = retentionCutoff(today);
  return events.filter((e) => e.end_date >= cutoff);
}
