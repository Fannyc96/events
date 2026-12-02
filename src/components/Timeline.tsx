import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../lib/categories';
import { buildColumns, type Window } from '../lib/dates';
import { layoutLane } from '../lib/layout';
import type { EventRow } from '../lib/types';
import { LaneRow } from './LaneRow';

interface Props {
  win: Window;
  today: string;
  events: EventRow[];
  onOpenEvent: (id: string) => void;
  onOpenList: (title: string, ids: string[], reorderable?: boolean) => void;
}

const LABEL_W = 30;
const PAD = 4;
const GAP = 4;
const DESKTOP_MIN_WIDTH = 768;

export function Timeline({ win, today, events, onOpenEvent, onOpenList }: Props) {
  const cols = useMemo(() => buildColumns(win, today), [win, today]);
  const n = cols.length;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewW, setViewW] = useState(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setViewW(el.clientWidth));
    ro.observe(el);
    setViewW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  // 電腦版（可視寬 ≥ 768px）：雙週、年都剛好填滿螢幕寬度，不左右捲動；手機每欄 104px、左右捲動
  // 月視圖只有 4 欄，手機也直接填滿
  const fitScreen = viewW >= DESKTOP_MIN_WIDTH || win.scale === 'month';
  const gridW = fitScreen ? Math.floor(viewW - LABEL_W) : n * 104;
  const cw = (gridW - PAD * 2 - (n - 1) * GAP) / n; // 實際每欄內容寬
  const todayIdx = cols.findIndex((c) => c.today);
  const todayLeft = todayIdx >= 0 ? LABEL_W + PAD + todayIdx * (cw + GAP) : -1;
  // 只有雙週標出今天那一欄；月、年不標（但年面板仍會自動捲到今天附近）
  const markToday = win.scale === 'week';

  const gridStyle = { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` };

  const lanes = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        cat,
        layout: layoutLane(
          events.filter((e) => e.category === cat.id),
          win,
          n,
        ),
      })),
    [events, win, n],
  );

  // 雙週：每 7 欄之間畫一條淡灰分隔線（這週｜隔週）
  const weekLines =
    win.scale === 'week' ? Array.from({ length: n / 7 - 1 }, (_, i) => LABEL_W + PAD + (i + 1) * 7 * (cw + GAP) - GAP / 2) : [];

  // 切換範圍或日期時：雙週從週一（最左邊）開始；年視圖捲到今天的前一欄，今天不在範圍內就捲到最左邊
  const key = `${win.scale}|${win.start.getTime()}`;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = win.scale === 'year' && todayLeft >= 0 ? Math.max(0, todayLeft - LABEL_W - (cw + GAP)) : 0;
  }, [key]);

  return (
    <div className="tl-scroll" ref={scrollRef}>
      <div className="tl-inner" style={{ width: LABEL_W + gridW }}>
        <div className="tl-head">
          <div className="tl-corner" />
          <div className="tl-head-grid" style={gridStyle}>
            {cols.map((c, i) => (
              <div key={i} className={`tl-head-cell${markToday && c.today ? ' today' : c.weekend ? ' weekend' : ''}`}>
                <span className="tl-head-top">{c.top}</span>
                {c.sub && <span className="tl-head-sub">{c.sub}</span>}
              </div>
            ))}
          </div>
          {weekLines.map((x) => (
            <div key={x} aria-hidden="true" className="week-divider" style={{ left: x }} />
          ))}
        </div>
        <div className="tl-lanes">
          {lanes.map(({ cat, layout }) => (
            <LaneRow
              key={cat.id}
              cat={cat}
              layout={layout}
              cols={cols}
              scale={win.scale}
              gridStyle={gridStyle}
              onOpenEvent={onOpenEvent}
              onOpenList={onOpenList}
            />
          ))}
        </div>
        {weekLines.map((x) => (
          <div key={x} aria-hidden="true" className="week-divider" style={{ left: x }} />
        ))}
        {markToday && todayLeft >= 0 && <div aria-hidden="true" className="today-col" style={{ left: todayLeft, width: cw }} />}
      </div>
    </div>
  );
}
