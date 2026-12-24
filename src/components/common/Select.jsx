import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
import { input } from './ui';

export default function Select({ name, options, value, defaultValue = '', onChange, placeholder, label }) {
  const [inner, setInner] = useState(defaultValue);
  const [isOpen, setOpen] = useState(false);
  const root = useRef(null);
  const current = value ?? inner;
  const selected = options.find((o) => o.value === current);

  useEffect(() => {
    const close = (e) => !root.current.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const pick = (next) => { setInner(next); onChange?.(next); setOpen(false); };

  return (
    <div ref={root} className="relative min-w-[12rem]" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {name && <input type="hidden" name={name} value={current} />}
      <button type="button" aria-label={label ?? placeholder} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}
        className={`${input} flex w-full items-center justify-between gap-3 text-left`}>
        <span className={selected ? '' : 'text-muted'}>{selected?.label ?? placeholder}</span>
        <FiChevronDown aria-hidden className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <ul className="absolute z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl border border-line bg-raised p-1 shadow-xl shadow-black/60">
          {options.map((o) => (
            <li key={o.value}>
              <button type="button" onClick={() => pick(o.value)}
                className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left hover:bg-base ${o.value === current ? 'text-accent' : ''}`}>
                {o.label}{o.value === current && <FiCheck aria-hidden />}
              </button>
            </li>
          ))}
          {!options.length && <li className="p-3 text-sm text-muted">Ro‘yxat bo‘sh</li>}
        </ul>
      )}
    </div>
  );
}
