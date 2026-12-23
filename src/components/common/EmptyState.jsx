export default function EmptyState({ title, text }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-8 text-center">
      <h2 className="font-bold">{title}</h2>
      <p className="mt-2 text-muted">{text}</p>
    </div>
  );
}
