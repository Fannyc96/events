import { useState } from 'react';
import { createPortal } from 'react-dom';
import { parseDate, toIso, ymd } from '../lib/dates';
import { ChevronLeft, ChevronRight } from './Icons';

interface Props {
  value: string; // YYYY-MM-DD 或空字串
  onChange: (iso: string) => void;
  today: string;
  ariaLabel: string;
}

const HEADS = ['一', '二', '三', '四', '五', '六', '日'];
const WD = ['日', '一', '二', '三', '四', '五', '六'];

/** 日期欄位：點開是自製月曆（左右換月、週一開頭），取代瀏覽器內建的日期選擇器 */
export function DateField({ value, onChange, today, ariaLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(value || today); // 正在看的月份

  const show = () => {
    setCur(value || today);
    setOpen(true);
  };
  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const label = value ? `${ymd(parseDate(value))}（${WD[parseDate(value).getDay()]}）` : '選擇日期';

  const cd = parseDate(cur);
  const py = cd.getFullYear();
  const pm = cd.getMonth();
  const first = new Date(py, pm, 1);
  const start = new Date(py, pm, 1 - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  // 第 6 列全是下個月時不顯示
  const shown = days.slice(35).every((d) => d.getMonth() !== pm) ? days.slice(0, 35) : days;
  const step = (dir: number) => setCur(toIso(new Date(py, pm + dir, 1)));

  return (
    <>
      <button type="button" className="date-field" aria-label={`${ariaLabel}：${label}`} onClick={show}>
        {label}
      </button>
      {open &&
        createPortal(
          <div className="confirm-backdrop" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
            <div role="dialog" aria-label={ariaLabel} className="date-pop">
              <div className="picker-nav">
                <button type="button" aria-label="上個月" onClick={() => step(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <h2>
                  {py} 年 {pm + 1} 月
                </h2>
                <button type="button" aria-label="下個月" onClick={() => step(1)}>
                  <ChevronRight size={18} />
                </button>
              </div>
              <div className="date-grid">
                {HEADS.map((h) => (
                  <span key={h} className="date-head">
                    {h}
                  </span>
                ))}
                {shown.map((d) => {
                  const iso = toIso(d);
                  const cls = ['date-day', d.getMonth() !== pm && 'other', iso === today && 'today', iso === value && 'selected']
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button key={iso} type="button" className={cls} aria-pressed={iso === value} onClick={() => pick(iso)}>
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
              <div className="picker-actions">
                <button type="button" className="btn-primary" style={{ border: 'none', fontWeight: 700 }} onClick={() => pick(today)}>
                  今天
                </button>
                <button type="button" style={{ border: '1px solid var(--line)', background: 'var(--card)' }} onClick={() => setOpen(false)}>
                  取消
                </button>
              </div>
            </div>
          </div>,
          document.querySelector('.app') ?? document.body,
        )}
    </>
  );
}
