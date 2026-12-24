import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import { formatMoney } from "../../utils/formatMoney";
import { ghost, card } from "../../components/common/ui";

const load = () =>
  supabase.from("menu_items").select("*").is("archived_at", null).order("name");

export default function MenuPage() {
  const { rows, error, act, reload } = useRows(load);
  useLive(reload);
  const toggle = (item) => {
    const reason = item.is_available
      ? window.prompt("Sababi (ixtiyoriy):", "")
      : "";
    if (reason === null) return;
    act(
      supabase.rpc("set_menu_availability", {
        p_item: item.id,
        p_available: !item.is_available,
        p_reason: reason || null,
      }),
    );
  };
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Menyu</h1>
      {error && (
        <p role="alert" className="text-accent">
          {error}
        </p>
      )}
      {rows.map((i) => (
        <div key={i.id} className={card}>
          {i.image_path && (
            <img
              alt=""
              className="h-16 w-16 rounded-xl object-cover"
              src={
                supabase.storage.from("menu-images").getPublicUrl(i.image_path)
                  .data.publicUrl
              }
            />
          )}
          <div className="mr-auto">
            <p>
              {i.name} · {formatMoney(i.price)}
            </p>
            <p className="text-sm text-muted">{i.description}</p>
          </div>
          <button
            className={`${ghost} ${i.is_available ? "text-green-400" : "text-accent"}`}
            onClick={() => toggle(i)}
          >
            {i.is_available ? "Mavjud" : "Tugagan"}
          </button>
        </div>
      ))}
    </div>
  );
}
