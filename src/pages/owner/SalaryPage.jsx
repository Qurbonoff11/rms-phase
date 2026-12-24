import { useCallback, useState } from "react";
import { supabase } from "../../services/supabase/client";
import { useRows } from "../../hooks/useRows";
import { formatMoney } from "../../utils/formatMoney";
import { dayOf, monthStart } from "../../utils/dates";
import { input, button, ghost, card } from "../../components/common/ui";

const STATUS = {
  unpaid: "To‘lanmagan",
  partially_paid: "Qisman to‘langan",
  paid: "To‘langan",
};

function Details({ waiter, month }) {
  const orders = useRows(
    useCallback(
      () =>
        supabase
          .from("waiter_commissions")
          .select("*")
          .eq("waiter_id", waiter.waiter_id)
          .eq("period_month", month)
          .order("created_at", { ascending: false }),
      [waiter.waiter_id, month],
    ),
  );
  const paid = useRows(
    useCallback(
      () =>
        supabase
          .from("salary_payments")
          .select("*, profiles(username), salary_periods!inner(waiter_id)")
          .eq("salary_periods.waiter_id", waiter.waiter_id)
          .order("paid_at", { ascending: false }),
      [waiter.waiter_id, waiter.amount_paid],
    ),
  );
  const days = {};
  orders.rows.forEach((o) => {
    const d = dayOf(new Date(o.created_at));
    days[d] = (days[d] || 0) + Number(o.base_amount);
  });

  return (
    <div className="w-full space-y-1 text-sm">
      <h3 className="font-semibold">Kunlik savdo</h3>
      {Object.entries(days).map(([d, v]) => (
        <p key={d}>
          {d}: {formatMoney(v)}
        </p>
      ))}
      <h3 className="pt-2 font-semibold">Buyurtmalar</h3>
      {orders.rows.map((o) => (
        <p key={o.id}>
          #{o.order_number} · {formatMoney(o.base_amount)} · {o.rate}% ={" "}
          {formatMoney(o.amount)}
        </p>
      ))}
      <h3 className="pt-2 font-semibold">To‘lovlar tarixi</h3>
      {paid.rows.map((p) => (
        <p key={p.id}>
          {dayOf(new Date(p.paid_at))} · {formatMoney(p.amount)} ·{" "}
          {p.profiles?.username}
        </p>
      ))}
      {(orders.error || paid.error) && (
        <p role="alert" className="text-accent">
          {orders.error || paid.error}
        </p>
      )}
    </div>
  );
}

function Waiter({ waiter: w, month, act }) {
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState(w.rate);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [isOpen, setOpen] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const left = w.amount_due - w.amount_paid;

  const pay = async (e) => {
    e.preventDefault();
    if (!window.confirm(`${w.name}: ${formatMoney(amount)} to‘landimi?`))
      return;
    setBusy(true);
    if (
      await act(
        supabase.rpc("pay_salary", {
          p_period: w.period_id,
          p_amount: Number(amount),
          p_key: key,
        }),
      )
    ) {
      setKey(crypto.randomUUID());
      setAmount("");
    }
    setBusy(false);
  };

  return (
    <article className={card}>
      <div className="w-full">
        <b>{w.name}</b> · {STATUS[w.status]}
        <p className="text-sm text-muted">
          {w.orders_count} buyurtma · savdo {formatMoney(w.sales)}
        </p>
        <p className="text-sm">
          Hisoblangan {formatMoney(w.amount_due)} · to‘langan{" "}
          {formatMoney(w.amount_paid)} · qoldiq {formatMoney(left)}
        </p>
      </div>
      <input
        type="number"
        min="0"
        max="100"
        step="0.01"
        value={rate}
        onChange={(e) => setRate(e.target.value)}
        aria-label="Komissiya foizi"
        className={`${input} w-24`}
      />
      <button
        className={ghost}
        onClick={() =>
          rate !== "" &&
          act(
            supabase.rpc("set_commission_rate", {
              p_waiter: w.waiter_id,
              p_rate: Number(rate),
            }),
          )
        }
      >
        % saqlash
      </button>
      {left > 0 && (
        <form onSubmit={pay} className="flex flex-wrap gap-2">
          <input
            type="number"
            min="1"
            max={left}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Summa"
            className={input}
          />
          <button disabled={isBusy} className={button}>
            To‘lash
          </button>
        </form>
      )}
      <button className={ghost} onClick={() => setOpen(!isOpen)}>
        {isOpen ? "Yopish" : "Batafsil"}
      </button>
      {isOpen && <Details waiter={w} month={month} />}
    </article>
  );
}

export default function SalaryPage() {
  const [month, setMonth] = useState(monthStart());
  const { rows, error, act } = useRows(
    useCallback(
      () => supabase.rpc("report_waiters", { p_month: month }),
      [month],
    ),
  );
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Ofitsiantlar va oylik</h1>
      <input
        type="month"
        value={month.slice(0, 7)}
        onChange={(e) => e.target.value && setMonth(`${e.target.value}-01`)}
        aria-label="Oy"
        className={input}
      />
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      {rows.map((w) => (
        <Waiter
          key={`${w.waiter_id}-${month}`}
          waiter={w}
          month={month}
          act={act}
        />
      ))}
    </div>
  );
}
