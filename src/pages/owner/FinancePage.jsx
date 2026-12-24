import { useCallback, useState } from "react";
import { supabase } from "../../services/supabase/client";
import { useRows } from "../../hooks/useRows";
import { formatMoney } from "../../utils/formatMoney";
import { dayOf } from "../../utils/dates";
import { METHODS } from "../../constants/labels";
import { input, card } from "../../components/common/ui";

export default function FinancePage() {
  const [day, setDay] = useState(dayOf());
  const summary = useRows(
    useCallback(
      () =>
        supabase.from("daily_financial_summaries").select("*").eq("day", day),
      [day],
    ),
  );
  const payments = useRows(
    useCallback(() => {
      const start = new Date(`${day}T00:00:00+05:00`);
      return supabase
        .from("payments")
        .select("*, orders(order_number, table_number)")
        .gte("created_at", start.toISOString())
        .lt("created_at", new Date(start.getTime() + 86400000).toISOString())
        .order("created_at");
    }, [day]),
  );
  const total = summary.rows[0];

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Moliya tarixi</h1>
      <input
        type="date"
        value={day}
        max={dayOf()}
        onChange={(e) => e.target.value && setDay(e.target.value)}
        aria-label="Sana"
        className={input}
      />
      {(summary.error || payments.error) && (
        <p role="alert" className="text-accent">
          {summary.error || payments.error}
        </p>
      )}
      <p className={card}>
        Tushum: {formatMoney(total?.revenue)} · Buyurtmalar:{" "}
        {total?.orders_count ?? 0} · Komissiya:{" "}
        {formatMoney(total?.commissions)}
      </p>
      {payments.rows.map((p) => (
        <div key={p.id} className={card}>
          <span className="mr-auto">
            #{p.orders?.order_number} · {p.orders?.table_number}-stol ·{" "}
            {new Date(p.created_at).toLocaleTimeString("uz-UZ", {
              timeZone: "Asia/Tashkent",
            })}
          </span>
          <span>{METHODS[p.method]}</span>
          <b>{formatMoney(p.amount)}</b>
        </div>
      ))}
      {!payments.rows.length && (
        <p className="text-muted">Bu kunda to‘lov yo‘q.</p>
      )}
    </div>
  );
}
