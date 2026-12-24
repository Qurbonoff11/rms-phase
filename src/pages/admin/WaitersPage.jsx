import { supabase } from "../../services/supabase/client";
import { useRows } from "../../hooks/useRows";
import { input, button, ghost, card } from "../../components/common/ui";

const load = () =>
  supabase
    .from("profiles")
    .select("id, username, full_name, is_active, employees(commission_rate)")
    .eq("role", "waiter")
    .order("username");

async function callStaff(body) {
  const { error } = await supabase.functions.invoke("create-waiter", { body });
  if (!error) return {};
  const details = await error.context?.json?.().catch(() => null);
  return {
    error: { message: details?.message ?? "Funksiyaga ulanib bo‘lmadi" },
  };
}

export default function WaitersPage() {
  const { rows, error, act, reload } = useRows(load);
  const remove = async (w) => {
    if (!window.confirm(`${w.username} o‘chirilsinmi?`)) return;
    if (!(await act(callStaff({ action: "delete", id: w.id })))) await reload();
  };
  const submit = (handler) => async (e) => {
    e.preventDefault();
    const form = e.target;
    if (
      (await handler(Object.fromEntries(new FormData(form)))) &&
      !form.dataset.keep
    )
      form.reset();
  };

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Ofitsiantlar</h1>
      <form onSubmit={submit((v) => act(callStaff(v)))} className={card}>
        <input name="username" required placeholder="Login" className={input} />
        <input
          name="fullName"
          required
          placeholder="Ism familiya"
          className={input}
        />
        <input
          name="password"
          type="password"
          minLength="8"
          required
          placeholder="Parol"
          autoComplete="new-password"
          className={input}
        />
        <button className={button}>Qo‘shish</button>
      </form>
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      {rows.map((w) => (
        <form
          key={w.id}
          data-keep="1"
          className={card}
          onSubmit={submit(
            async (v) =>
              (await act(
                supabase
                  .from("profiles")
                  .update({ full_name: v.full_name })
                  .eq("id", w.id),
              )) &&
              act(
                supabase.rpc("set_commission_rate", {
                  p_waiter: w.id,
                  p_rate: v.rate,
                }),
              ),
          )}
        >
          <span className="mr-auto">{w.username}</span>
          <input
            name="full_name"
            defaultValue={w.full_name}
            aria-label="Ism"
            className={input}
          />
          <input
            name="rate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            defaultValue={w.employees?.commission_rate ?? 0}
            aria-label="Komissiya foizi"
            className={`${input} w-24`}
          />
          <span>%</span>
          <button className={button}>Saqlash</button>
          <button
            type="button"
            className={ghost}
            onClick={() =>
              act(
                supabase
                  .from("profiles")
                  .update({ is_active: !w.is_active })
                  .eq("id", w.id),
              )
            }
          >
            {w.is_active ? "Faol" : "Nofaol"}
          </button>
          <button
            type="button"
            className={`${ghost} text-accent`}
            onClick={() => remove(w)}
          >
            O‘chirish
          </button>
        </form>
      ))}
    </div>
  );
}
