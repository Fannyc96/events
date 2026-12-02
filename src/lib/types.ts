// 對應 seed.sql 的 public.events
export type CategoryId =
  | 'international'
  | 'allied'
  | 'adversary'
  | 'cross_strait'
  | 'defense'
  | 'trade_tech';

export type Precision = 'day' | 'range' | 'approx';
export type Status = 'pending' | 'approved' | 'dismissed';
export type Origin = 'manual' | 'auto' | 'import';
/** week = 雙週：從週一開始的 14 天（這週＋隔週）；month = 月：從週一開始連續 4 週、一欄一週；year = 從 anchor 所在月份起連續 12 個月 */
export type Scale = 'week' | 'month' | 'year';

export interface EventRow {
  id: string;
  category: CategoryId;
  stakeholder: string | null;
  title: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  date_precision: Precision;
  date_label: string;
  confirmed: boolean;
  important: boolean;
  location: string | null;
  note: string | null;
  status: Status;
  origin: Origin;
  source_title: string | null;
  source_url: string | null;
  ai_reason: string | null;
  /** 手動排序（在 +N 清單長按拖曳設定）；數字小的優先，null＝用預設排序 */
  manual_rank?: number | null;
  /** 例行事件（如每週中常會）：排序一律排在其他事件之後 */
  routine?: boolean | null;
  /** 自動搜尋提出的「更新建議」：指向要更新的既有事件 id；null＝新事件 */
  update_of?: string | null;
  created_at?: string;
  updated_at?: string;
}

/** 新增／更新時送給資料庫的欄位 */
export type EventInput = Pick<
  EventRow,
  | 'category'
  | 'stakeholder'
  | 'title'
  | 'start_date'
  | 'end_date'
  | 'date_precision'
  | 'date_label'
  | 'confirmed'
  | 'important'
  | 'location'
  | 'note'
>;
