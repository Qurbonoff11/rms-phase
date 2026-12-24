import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import { TABLE_STATUS } from "../../constants/labels";
import { input, button, ghost, card } from "../../components/common/ui";

const load = () =>
  supabase
    .from("restaurant_tables")
    .select("*")
    .is("archived_at", null)
    .order("number");

async function archive(id) {
  const res = await supabase
    .from("restaurant_tables")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "available")
    .select("id");
  if (res.error || res.data.length) return res;
  return { error: { message: "Faqat bo‘sh stolni o‘chirish mumkin" } };
}

export default function TablesPage() {
  const { rows, error, act, reload } = useRows(load);
  useLive(reload);
  const add = async (e) => {
    e.preventDefault();
    const form = e.target;
    const values = Object.fromEntries(new FormData(form));
    if (await act(supabase.from("restaurant_tables").insert(values)))
      form.reset();
  };
  const remove = (t) =>
    window.confirm(`${t.number}-stol o‘chirilsinmi?`) && act(archive(t.id));

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Stollar</h1>
      <form onSubmit={add} className={card}>
        <input
          name="number"
          type="number"
          min="1"
          required
          placeholder="Stol raqami"
          className={input}
        />
        <input
          name="seats"
          type="number"
          min="1"
          required
          placeholder="O‘rinlar"
          className={input}
        />
        <button className={button}>Qo‘shish</button>
      </form>
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      {rows.map((t) => (
        <div key={t.id} className={card}>
          <span className="mr-auto">
            {t.number}-stol · {t.seats} o‘rin · {TABLE_STATUS[t.status]}
          </span>
          <button className={ghost} onClick={() => remove(t)}>
            O‘chirish
          </button>
        </div>
      ))}
      {!rows.length && <p className="text-muted">Hozircha stol yo‘q.</p>}
    </div>
  );
}
