export default function CategoryStrip({ categories }) {
  if (!categories.length)
    return <p className="text-sm text-muted">Hozircha kategoriya yo‘q.</p>;
  return (
    <ul className="flex gap-3 overflow-x-auto pb-2">
      {categories.map((c) => (
        <li key={c.id} className="w-20 shrink-0 text-center text-xs">
          <span
            aria-hidden
            className="mx-auto mb-2 grid h-16 w-16 place-items-center rounded-full bg-raised text-xl font-bold text-accent"
          >
            {c.name.charAt(0).toUpperCase()}
          </span>
          {c.name}
        </li>
      ))}
    </ul>
  );
}
