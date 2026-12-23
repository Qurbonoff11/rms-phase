import { FiShoppingCart } from 'react-icons/fi';

// Phase 6 fills this with the selected table's order.
export default function OrderPanel() {
  return (
    <aside className="flex flex-col rounded-3xl bg-raised p-5 xl:sticky xl:top-24 xl:min-h-[32rem]">
      <h2 className="flex items-center gap-2 font-semibold"><FiShoppingCart aria-hidden /> Buyurtma</h2>
      <p className="my-auto py-10 text-center text-sm text-muted">Stol tanlanmagan.</p>
      <div className="flex justify-between border-t border-dashed border-muted/40 pt-4 font-bold">
        <span>JAMI</span><span>—</span>
      </div>
      <button disabled className="mt-4 rounded-full bg-base py-3 font-semibold disabled:opacity-50">Buyurtmani tasdiqlash</button>
    </aside>
  );
}
