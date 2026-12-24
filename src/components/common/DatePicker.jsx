import { useEffect, useRef, useState } from 'react';
import { FiCalendar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { MONTHS } from '../../constants/months';
import { dayOf, daysAgo } from '../../utils/dates';
import { ghost } from './ui';

const pad = (n) => String(n).padStart(2, '0');
const label = (day) => `${Number(day.slice(8))}-${MONTHS[day.slice(5, 7) - 1].toLowerCase()}, ${day.slice(0, 4)}`;

export default function DatePicker({ value, onChange, min, max }) {
  const [isOpen, setOpen] = useState(false);
  const [view, setView] = useState(value.slice(0, 7)); // YYYY-MM
  const root = useRef(null);
  const [year, month] = view.split('-').map(Number);
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();

  useEffect(() => {
    const close = (e) => !root.current.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const toggle = () => { setView(value.slice(0, 7)); setOpen(!isOpen); };
  const pick = (day) => { onChange(day); setOpen(false); };
  const move = (step) => setView(new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 7));

  return (
    <div ref={root} className="relative flex flex-wrap gap-2" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" onClick={toggle} aria-expanded={isOpen} className={`${ghost} flex items-center gap-2`}>
        <FiCalendar aria-hidden className="text-accent" /> {label(value)}
      </button>
      <button type="button" className={ghost} onClick={() => pick(dayOf())}>Bugun</button>
      <button type="button" className={ghost} onClick={() => pick(daysAgo(1))}>Kecha</button>
      {isOpen && (
        <div className="absolute left-0 top-full z-30 mt-2 w-80 max-w-full rounded-3xl border border-line bg-raised p-3 shadow-2xl shadow-black/60">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Oldingi oy" disabled={view <= min.slice(0, 7)} onClick={() => move(-1)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-base disabled:opacity-30"><FiChevronLeft /></button>
            <b>{MONTHS[month - 1]} {year}</b>
            <button type="button" aria-label="Keyingi oy" disabled={view >= max.slice(0, 7)} onClick={() => move(1)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-base disabled:opacity-30"><FiChevronRight /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map((d) => <span key={d} className="py-1 text-xs text-muted">{d}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} />)}
            {Array.from({ length }, (_, i) => {
              const day = `${view}-${pad(i + 1)}`;
              return (
                <button type="button" key={day} disabled={day < min || day > max} onClick={() => pick(day)}
                  className={`aspect-square rounded-xl disabled:opacity-25 ${day === value ? 'bg-red-700 font-bold text-white' : 'enabled:hover:bg-base'} ${day === dayOf() ? 'ring-1 ring-accent' : ''}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
