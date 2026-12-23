import { useSelector } from 'react-redux';
import { FiMenu, FiSearch } from 'react-icons/fi';

export default function Header({ onOpenMenu }) {
  const profile = useSelector((state) => state.auth.profile);
  const name = profile.full_name || profile.username;
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-base px-4">
      <button onClick={onOpenMenu} aria-label="Menyuni ochish" className="grid h-11 w-11 place-items-center rounded-xl lg:hidden">
        <FiMenu className="h-6 w-6" />
      </button>
      <label className="mx-3 hidden max-w-md flex-1 items-center gap-2 rounded-full border border-line px-4 py-2 sm:flex">
        <span className="sr-only">Qidiruv</span>
        <input disabled placeholder="Taom yoki buyurtma qidirish" className="w-full bg-transparent text-sm" />
        <FiSearch aria-hidden />
      </label>
      <div className="ml-auto flex items-center gap-3">
        <span className="max-w-[10rem] truncate">{name}</span>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-red-700 font-bold text-white">
          {name.charAt(0).toUpperCase()}
        </span>
      </div>
    </header>
  );
}
