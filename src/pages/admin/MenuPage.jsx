import { useState } from "react";
import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import { formatMoney } from "../../utils/formatMoney";
import Select from "../../components/common/Select";
import FilePicker from "../../components/common/FilePicker";
import { input, button, ghost, card } from "../../components/common/ui";

const loadCategories = () =>
  supabase
    .from("menu_categories")
    .select("*")
    .is("archived_at", null)
    .order("name");
const loadItems = () =>
  supabase.from("menu_items").select("*").is("archived_at", null).order("name");

async function saveItem(id, { image, ...values }) {
  if (image?.size) {
    const path = `${crypto.randomUUID()}.${image.name.split(".").pop()}`;
    const { error } = await supabase.storage
      .from("menu-images")
      .upload(path, image);
    if (error) return { error };
    values.image_path = path;
  }
  const table = supabase.from("menu_items");
  return id ? table.update(values).eq("id", id) : table.insert(values);
}

export default function MenuPage() {
  const categories = useRows(loadCategories);
  const items = useRows(loadItems);
  useLive(items.reload);
  const [editing, setEditing] = useState(null);
  const [version, setVersion] = useState(0); // remounts the item form to clear it
  const [formError, setFormError] = useState("");

  const submit = (handler) => async (e) => {
    e.preventDefault();
    const form = e.target;
    if (await handler(Object.fromEntries(new FormData(form)))) {
      form.reset();
      setEditing(null);
    }
  };
  const addCategory = submit((v) =>
    categories.act(supabase.from("menu_categories").insert(v)),
  );
  const addItem = submit(async (v) => {
    setFormError(v.category_id ? "" : "Kategoriyani tanlang");
    if (!v.category_id || !(await items.act(saveItem(editing?.id, v))))
      return false;
    setVersion((n) => n + 1);
    return true;
  });
  const archive = (i) =>
    window.confirm(`${i.name} o‘chirilsinmi?`) &&
    items.act(
      supabase
        .from("menu_items")
        .update({ archived_at: new Date().toISOString() })
        .eq("id", i.id),
    );

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Menyu</h1>
      <form onSubmit={addCategory} className={card}>
        <input
          name="name"
          required
          placeholder="Yangi kategoriya"
          className={input}
        />
        <button className={button}>Qo‘shish</button>
        {categories.rows.map((c) => (
          <button
            type="button"
            key={c.id}
            className={ghost}
            aria-label={`${c.name}ni o‘chirish`}
            onClick={() =>
              window.confirm(`${c.name} o‘chirilsinmi?`) &&
              categories.act(supabase.rpc("archive_category", { p_id: c.id }))
            }
          >
            {c.name} ×
          </button>
        ))}
      </form>
      <form
        key={`${editing?.id ?? "new"}-${version}`}
        onSubmit={addItem}
        className={card}
      >
        <Select
          name="category_id"
          placeholder="Kategoriya"
          defaultValue={editing?.category_id}
          options={categories.rows.map((c) => ({ value: c.id, label: c.name }))}
        />
        <input
          name="name"
          required
          placeholder="Nomi"
          defaultValue={editing?.name}
          className={input}
        />
        <input
          name="description"
          placeholder="Tavsif"
          defaultValue={editing?.description}
          className={input}
        />
        <input
          name="price"
          type="number"
          min="0"
          required
          placeholder="Narxi (so‘m)"
          defaultValue={editing?.price}
          className={input}
        />
        <FilePicker name="image" accept="image/jpeg,image/png,image/webp" />
        <button className={button}>
          {editing ? "Saqlash" : "Taom qo‘shish"}
        </button>
        {editing && (
          <button
            type="button"
            className={ghost}
            onClick={() => setEditing(null)}
          >
            Bekor qilish
          </button>
        )}
      </form>
      {(formError || categories.error || items.error) && (
        <p role="alert" className="text-accent">
          {formError || categories.error || items.error}
        </p>
      )}
      {items.rows.map((i) => (
        <div key={i.id} className={card}>
          {i.image_path && (
            <img
              alt=""
              className="h-14 w-14 rounded-xl object-cover"
              src={
                supabase.storage.from("menu-images").getPublicUrl(i.image_path)
                  .data.publicUrl
              }
            />
          )}
          <span className="mr-auto">
            {i.name} · {formatMoney(i.price)}
          </span>
          <button
            className={ghost}
            onClick={() =>
              items.act(
                supabase.rpc("set_menu_availability", {
                  p_item: i.id,
                  p_available: !i.is_available,
                }),
              )
            }
          >
            {i.is_available ? "Mavjud" : "Tugagan"}
          </button>
          <button className={ghost} onClick={() => setEditing(i)}>
            Tahrirlash
          </button>
          <button className={ghost} onClick={() => archive(i)}>
            O‘chirish
          </button>
        </div>
      ))}
      {!items.rows.length && <p className="text-muted">Hozircha taom yo‘q.</p>}
    </div>
  );
}
