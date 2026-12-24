import { useCallback } from "react";
import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import StatCard from "../../components/dashboard/StatCard";
import BarChart from "../../components/charts/BarChart";
import { formatMoney } from "../../utils/formatMoney";
import { dayOf, daysAgo, monthStart } from "../../utils/dates";

const loadDays = () =>
  supabase.from("daily_financial_summaries").select("*").order("day");

export default function OwnerDashboard() {
  const days = useRows(loadDays);
  const best = useRows(
    useCallback(
      () => supabase.rpc("report_best_sellers", { p_from: monthStart() }),
      [],
    ),
  );
  const waiters = useRows(
    useCallback(
      () => supabase.rpc("report_waiters", { p_month: monthStart() }),
      [],
    ),
  );
  useLive(days.reload);
  useLive(best.reload);
  useLive(waiters.reload);

  const sum = (list, key) =>
    list.reduce((total, d) => total + Number(d[key]), 0);
  const month = days.rows.filter((d) => d.day >= monthStart());
  const revenueOn = (day) =>
    sum(
      days.rows.filter((d) => d.day === day),
      "revenue",
    );
  const count = sum(month, "orders_count");
  const months = {};
  days.rows.forEach((d) => {
    months[d.day.slice(0, 7)] =
      (months[d.day.slice(0, 7)] || 0) + Number(d.revenue);
  });

  const stats = [
    ["Bugungi tushum", formatMoney(revenueOn(dayOf()))],
    ["Kechagi tushum", formatMoney(revenueOn(daysAgo(1)))],
    ["Oylik tushum", formatMoney(sum(month, "revenue"))],
    ["Oylik buyurtmalar", count],
    ["O‘rtacha chek", formatMoney(count ? sum(month, "revenue") / count : 0)],
    ["Komissiyalar (oy)", formatMoney(sum(month, "commissions"))],
    [
      "Sof tushum (oy)",
      formatMoney(sum(month, "revenue") - sum(month, "commissions")),
    ],
  ];
  const lists = [
    [
      "Ko‘p sotilgan taomlar",
      best.rows.map((b) => [b.name, `${b.quantity} ta`]),
    ],
    [
      "Faol ofitsiantlar",
      waiters.rows
        .filter((w) => w.orders_count)
        .slice(0, 5)
        .map((w) => [w.name, `${w.orders_count} buyurtma`]),
    ],
  ];
  const error = days.error || best.error || waiters.error;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Moliyaviy ko‘rsatkichlar</h1>
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </div>
      <BarChart
        title="Kunlik tushum (30 kun)"
        data={days.rows
          .filter((d) => d.day > daysAgo(30))
          .map((d) => ({ label: d.day, value: Number(d.revenue) }))}
      />
      <BarChart
        title="Oylik tushum (saqlangan 60 kun)"
        data={Object.entries(months).map(([label, value]) => ({
          label,
          value,
        }))}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {lists.map(([title, rows]) => (
          <section
            key={title}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <h2 className="mb-2 font-semibold">{title}</h2>
            {rows.map(([name, value]) => (
              <p
                key={name}
                className="flex justify-between border-b border-line py-2"
              >
                <span>{name}</span>
                <span>{value}</span>
              </p>
            ))}
            {!rows.length && (
              <p className="text-sm text-muted">Hozircha ma’lumot yo‘q.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
