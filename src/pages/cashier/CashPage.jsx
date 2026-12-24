import { useState } from "react";
import { supabase } from "../../../../rms-phase6/src/services/supabase/client";
import { useRows, usePoll } from "../../../../rms-phase6/src/hooks/useRows";
import { formatMoney } from "../../../../rms-phase6/src/utils/formatMoney";
import { METHODS } from "../../constants/labels";
import { input, button } from "../../../../rms-phase6/src/components/common/ui";

const load = () =>
  supabase
    .from("orders")
    .select("*, order_items(*), payments(amount), restaurant_tables(status)")
    .not("status", "in", "(completed,cancelled)")
    .order("created_at");

function Bill({ order, onPay }) {
  const left =
    order.total - order.payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [given, setGiven] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID()); // same key on retry: no double payment
  const [isBusy, setBusy] = useState(false);
  const paying = Number(amount || left);
  const isWaiting = order.restaurant_tables?.status === "waiting_payment";

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`${formatMoney(paying)} qabul qilindimi?`)) return;
    setBusy(true);
    if (
      await onPay({
        p_order: order.id,
        p_amount: paying,
        p_method: method,
        p_key: key,
      })
    ) {
      setKey(crypto.randomUUID());
      setAmount("");
      setGiven("");
    }
    setBusy(false);
  };

  return (
    <form
      onSubmit={submit}
      className={`space-y-2 rounded-2xl border p-4 ${isWaiting ? "border-accent bg-raised" : "border-line bg-surface"}`}
    >
      <h2 className="font-semibold">
        {order.table_number}-stol · #{order.order_number}
        {isWaiting && " · Hisob so‘raldi"}
      </h2>
      {order.order_items.map((i) => (
        <p key={i.id} className="text-sm text-muted">
          {i.quantity} × {i.name}
        </p>
      ))}
      <p className="font-bold">Qoldiq: {formatMoney(left)}</p>
      <input
        type="number"
        min="1"
        max={left}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Summa (bo‘sh = hammasi)"
        className={`${input} w-full`}
      />
      <select
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        aria-label="To‘lov usuli"
        className={`${input} w-full`}
      >
        {Object.entries(METHODS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {method === "cash" && (
        <>
          <input
            type="number"
            min="0"
            value={given}
            onChange={(e) => setGiven(e.target.value)}
            placeholder="Mijoz bergan pul"
            className={`${input} w-full`}
          />
          {Number(given) > paying && (
            <p>Qaytim: {formatMoney(given - paying)}</p>
          )}
        </>
      )}
      <button
        disabled={isBusy}
        className={`${button} w-full disabled:opacity-50`}
      >
        To‘lovni qabul qilish
      </button>
    </form>
  );
}

export default function CashPage() {
  const { rows, error, act, reload } = useRows(load);
  usePoll(reload, 5000);
  return (
    <>
      <h1 className="mb-3 text-2xl font-bold">Kassa</h1>
      {error && (
        <p role="alert" className="mb-3 text-accent">
          {error}
        </p>
      )}
      {!rows.length && <p className="text-muted">Ochiq hisob yo‘q.</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((o) => (
          <Bill
            key={o.id}
            order={o}
            onPay={(args) => act(supabase.rpc("record_payment", args))}
          />
        ))}
      </div>
    </>
  );
}
