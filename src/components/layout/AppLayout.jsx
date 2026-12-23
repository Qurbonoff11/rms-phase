import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, Outlet } from 'react-router-dom';
import { toggleSidebar, closeSidebar } from '../../redux/slices/uiSlice';
import { NAVIGATION } from '../../constants/navigation';
import { HOME_BY_ROLE } from '../../constants/roles';
import NavList from './NavList';
import MobileDrawer from './MobileDrawer';
import Header from './Header';

export default function AppLayout({ section }) {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isSidebarOpen);
  const items = NAVIGATION[section];
  const base = HOME_BY_ROLE[section];
  const close = useCallback(() => dispatch(closeSidebar()), [dispatch]);

  useEffect(() => close, [close]);

  return (
    <div className="min-h-screen md:pl-20 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-20 rounded-r-[2.5rem] bg-surface shadow-xl shadow-black/40 md:block lg:w-64">
        <NavList items={items} base={base} compact />
      </aside>
      <MobileDrawer isOpen={isOpen} onClose={close} items={items} base={base} />
      <Header onOpenMenu={() => dispatch(toggleSidebar())} />
      <main className="mx-auto max-w-7xl p-4 pb-28 md:p-6 md:pb-6">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {items.slice(0, 4).map(({ path, label, icon: Icon }) => (
          <NavLink key={label} to={path ? `${base}/${path}` : base} end={!path}
            className={({ isActive }) => `flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs ${isActive ? 'text-accent' : 'text-muted'}`}>
            <Icon className="h-5 w-5" aria-hidden />
            <span className="max-w-full truncate px-1">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
