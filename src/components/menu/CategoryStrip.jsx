export default function CategoryStrip({ categories }) {
  if (!categories.length) return <p className="text-sm text-muted">Hozircha kategoriya yo‘q.</p>;
  return (
    <ul className="flex gap-3 overflow-x-auto pb-2">
      {categories.map((c) => (
        <li key={c.id} className="w-20 shrink-0 text-center text-xs">
          <img src={c.imageUrl} alt="" className="mx-auto mb-2 h-16 w-16 rounded-full bg-raised object-cover" />
          {c.name}
        </li>
      ))}
    </ul>
  );
}
