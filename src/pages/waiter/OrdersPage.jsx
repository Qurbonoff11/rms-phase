import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import OrderTable from "../../components/orders/OrderTable";
import { ORDER_STATUS } from "../../constants/labels";

const load = () =>
  supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

export default function OrdersPage() {
  const { rows, error, reload } = useRows(load);
  useLive(reload);
  return (
    <>
      <h1 className="mb-3 text-2xl font-bold">Buyurtmalar</h1>
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      <OrderTable
        orders={rows.map((o) => ({
          id: o.id,
          tableNumber: o.table_number,
          number: o.order_number,
          total: o.total,
          statusLabel: ORDER_STATUS[o.status],
        }))}
      />
    </>
  );
}
