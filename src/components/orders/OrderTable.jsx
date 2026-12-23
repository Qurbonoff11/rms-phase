import { formatMoney } from '../../utils/formatMoney';

export default function OrderTable({ orders }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-raised">
          <tr>{['Stol', 'Buyurtma', 'Summa', 'Holat'].map((h) => <th key={h} className="px-3 py-3 font-medium first:rounded-l-xl last:rounded-r-xl">{h}</th>)}</tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-line">
              <td className="px-3 py-3">{o.tableNumber}</td>
              <td className="px-3 py-3">#{o.number}</td>
              <td className="px-3 py-3">{formatMoney(o.total)}</td>
              <td className="px-3 py-3"><span className="rounded-full bg-raised px-3 py-1">{o.statusLabel}</span></td>
            </tr>
          ))}
          {!orders.length && <tr><td colSpan={4} className="py-6 text-center text-muted">Hozircha buyurtma yo‘q.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
