import { useState } from "react";
import { useSelector } from "react-redux";
import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import { formatMoney } from "../../utils/formatMoney";
import { ORDER_STATUS, TABLE_STATUS } from "../../constants/labels";
import { input, button, ghost, card } from "../../components/common/ui";

const loadTables = () =>
  supabase
    .from("restaurant_tables")
    .select("*")
    .is("archived_at", null)
    .order("number");
const loadOrders = () =>
  supabase
    .from("orders")
    .select("*, order_items(*)")
    .not("status", "in", "(completed,cancelled)");
const loadMenu = () =>
  supabase
    .from("menu_items")
    .select("*")
    .eq("is_available", true)
    .is("archived_at", null)
    .order("name");

export default function TablesPage() {
  const profile = useSelector((state) => state.auth.profile);
  const tables = useRows(loadTables);
  const orders = useRows(loadOrders);
  const menu = useRows(loadMenu);
  const [tableId, setTableId] = useState(null);
  const [cart, setCart] = useState({});
  const [note, setNote] = useState("");
  const [isBusy, setBusy] = useState(false);
  useLive(tables.reload);
  useLive(orders.reload);
  useLive(menu.reload);

  const table = tables.rows.find((t) => t.id === tableId);
  const order = orders.rows.find((o) => o.table_id === tableId);
  const isMine =
    !order || order.waiter_id === profile.id || profile.role === "admin";
  const lines = menu.rows.filter((m) => cart[m.id]);
  const cartTotal = lines.reduce((sum, m) => sum + m.price * cart[m.id], 0); // preview only

  const select = (id) => {
    setTableId(id);
    setCart({});
    setNote("");
  };
  const change = (id, step) =>
    setCart((c) => ({
      ...c,
      [id]: Math.min(100, Math.max(0, (c[id] || 0) + step)),
    }));
  const run = async (request) => {
    setBusy(true);
    const ok = await orders.act(request);
    await tables.reload();
    setBusy(false);
    return ok;
  };
  const submit = async () => {
    const p_items = lines.map((m) => ({
      menu_item_id: m.id,
      quantity: cart[m.id],
      note: note || null,
    }));
    const ok = await run(
      order
        ? supabase.rpc("add_order_items", { p_order: order.id, p_items })
        : supabase.rpc("create_order", { p_table: tableId, p_items }),
    );
    if (ok) {
      setCart({});
      setNote("");
    }
  };
  const setStatus = (p_status) =>
    run(supabase.rpc("set_order_status", { p_order: order.id, p_status }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Stollar</h1>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {tables.rows.map((t) => (
          <button
            key={t.id}
            onClick={() => select(t.id)}
            className={`min-h-20 rounded-2xl border-2 p-2 ${t.id === tableId ? "border-accent" : "border-transparent"} ${t.status === "available" ? "bg-surface" : "bg-raised"}`}
          >
            <b className="block text-xl">{t.number}</b>
            <span className="text-xs text-muted">{TABLE_STATUS[t.status]}</span>
          </button>
        ))}
      </div>
      {orders.error && (
        <p role="alert" className="text-accent">
          {orders.error}
        </p>
      )}
      {table && (
        <>
          <h2 className="text-lg font-semibold">{table.number}-stol</h2>
          {order && (
            <div className="space-y-2 rounded-2xl bg-raised p-4">
              <p>
                #{order.order_number} · {ORDER_STATUS[order.status]}
              </p>
              {order.order_items.map((i) => (
                <p key={i.id} className="text-sm">
                  {i.quantity} × {i.name}
                  {i.note && ` (${i.note})`}
                </p>
              ))}
              <p className="font-bold">{formatMoney(order.total)}</p>
              {isMine ? (
                <div className="flex flex-wrap gap-2">
                  {["preparing", "ready", "served"].map((s) => (
                    <button
                      key={s}
                      disabled={isBusy}
                      className={ghost}
                      onClick={() => setStatus(s)}
                    >
                      {ORDER_STATUS[s]}
                    </button>
                  ))}
                  <button
                    disabled={isBusy}
                    className={button}
                    onClick={() => setStatus("bill")}
                  >
                    Hisob
                  </button>
                  {order.status === "new" && (
                    <button
                      disabled={isBusy}
                      className={ghost}
                      onClick={() =>
                        window.confirm("Buyurtma bekor qilinsinmi?") &&
                        setStatus("cancelled")
                      }
                    >
                      Bekor qilish
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  Bu boshqa ofitsiantning buyurtmasi.
                </p>
              )}
            </div>
          )}
          {isMine && (
            <>
              {menu.rows.map((m) => (
                <div key={m.id} className={card}>
                  <span className="mr-auto">
                    {m.name} · {formatMoney(m.price)}
                  </span>
                  <button
                    className={ghost}
                    aria-label={`${m.name} kamaytirish`}
                    onClick={() => change(m.id, -1)}
                  >
                    −
                  </button>
                  <b className="w-6 text-center">{cart[m.id] || 0}</b>
                  <button
                    className={ghost}
                    aria-label={`${m.name} qo‘shish`}
                    onClick={() => change(m.id, 1)}
                  >
                    +
                  </button>
                </div>
              ))}
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Izoh (masalan: achchiqsiz)"
                className={`${input} w-full`}
              />
              <button
                disabled={!lines.length || isBusy}
                onClick={submit}
                className={`${button} sticky bottom-20 w-full disabled:opacity-50 md:bottom-4`}
              >
                {order ? "Qo‘shish" : "Buyurtma berish"} ·{" "}
                {formatMoney(cartTotal)}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
