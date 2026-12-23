export default function StatCard({ label, value = '—' }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-4 md:p-5">
      <h2 className="text-sm text-muted">{label}</h2>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </article>
  );
}
