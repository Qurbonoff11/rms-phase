import { formatMoney } from "../../utils/formatMoney";

export default function BarChart({ title, data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {!data.length && (
        <p className="text-sm text-muted">Hozircha ma’lumot yo‘q.</p>
      )}
      <div className="flex h-44 items-end gap-1 overflow-x-auto">
        {data.map((d) => (
          <div
            key={d.label}
            title={`${d.label}: ${formatMoney(d.value)}`}
            className="flex h-full min-w-8 flex-1 flex-col justify-end text-center"
          >
            <div
              className="rounded-t-lg bg-gradient-to-t from-red-800 to-accent"
              style={{ height: `${(d.value / max) * 85}%` }}
            />
            <span className="mt-1 text-[10px] text-muted">
              {d.label.slice(5)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
