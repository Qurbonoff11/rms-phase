import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { MONTHS } from '../../constants/months';
import { monthStart } from '../../utils/dates';

// value: first day of the month, YYYY-MM-01
export default function MonthStepper({ value, onChange }) {
  const [year, month] = value.split('-').map(Number);
  const move = (step) => onChange(new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 10));
  const arrow = 'grid h-11 w-11 place-items-center rounded-xl hover:bg-raised disabled:opacity-30';
  return (
    <div className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface p-1">
      <button type="button" aria-label="Oldingi oy" className={arrow} onClick={() => move(-1)}><FiChevronLeft /></button>
      <b className="min-w-[9rem] text-center">{MONTHS[month - 1]} {year}</b>
      <button type="button" aria-label="Keyingi oy" className={arrow} disabled={value >= monthStart()} onClick={() => move(1)}><FiChevronRight /></button>
    </div>
  );
}
