import { NavLink } from 'react-router-dom';
import { FiLogOut } from 'react-icons/fi';
import { signOut } from '../../features/auth/authService';

const row = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-3';

export default function NavList({ items, base, compact, onNavigate }) {
  const label = compact ? 'sr-only lg:not-sr-only' : '';
  return (
    <nav className="flex h-full flex-col gap-1 overflow-y-auto p-3">
      {items.map(({ path, label: text, icon: Icon }) => (
        <NavLink key={text} to={path ? `${base}/${path}` : base} end={!path} onClick={onNavigate} title={text}
          className={({ isActive }) => `${row} ${isActive ? 'bg-base font-semibold text-accent shadow-md shadow-black/40' : 'text-muted hover:text-ink'}`}>
          <Icon className="h-5 w-5 shrink-0" aria-hidden />
          <span className={label}>{text}</span>
        </NavLink>
      ))}
      <button onClick={signOut} title="Chiqish" className={`${row} mt-auto text-muted hover:text-ink`}>
        <FiLogOut className="h-5 w-5 shrink-0" aria-hidden />
        <span className={label}>Chiqish</span>
      </button>
    </nav>
  );
}
