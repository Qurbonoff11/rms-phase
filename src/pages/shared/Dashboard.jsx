import { useCallback } from "react";
import { useSelector } from "react-redux";
import { supabase } from "../../services/supabase/client";
import { useLive } from "../../hooks/useLive";
import { useRows } from "../../hooks/useRows";
import StatCard from "../../components/dashboard/StatCard";
import Section from "../../components/dashboard/Section";
import CategoryStrip from "../../components/menu/CategoryStrip";
import ProductCard from "../../components/menu/ProductCard";
import OrderTable from "../../components/orders/OrderTable";
import { HOME_BY_ROLE } from "../../constants/roles";
import { ORDER_STATUS } from "../../constants/labels";
import { formatMoney } from "../../utils/formatMoney";
import { dayOf } from "../../utils/dates";

const countOf = (table) =>
  supabase.from(table).select("*", { count: "exact", head: true });

async function loadDashboard(section, userId) {
  const isAdmin = section === "admin";
  const orderCount = () =>
    isAdmin ? countOf("orders") : countOf("orders").eq("waiter_id", userId);
  // head: true returns no rows, so the list needs its own query.
  const latest = supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(8);
  const results = await Promise.all([
    supabase
      .from("restaurant_tables")
      .select("status, waiter_id")
      .is("archived_at", null),
    supabase
      .from("menu_categories")
      .select("id, name")
      .is("archived_at", null)
      .order("name"),
    supabase
      .from("menu_items")
      .select("id, name, price, is_available, image_path")
      .is("archived_at", null)
      .order("name"),
    isAdmin ? latest : latest.eq("waiter_id", userId),
    orderCount(),
    orderCount().not("status", "in", "(completed,cancelled)"),
    orderCount().eq("status", "completed"),
    orderCount().gte("created_at", `${dayOf()}T00:00:00+05:00`),
    supabase
      .from("daily_financial_summaries")
      .select("revenue")
      .eq("day", dayOf()),
    countOf("profiles").eq("role", "waiter").eq("is_active", true),
    supabase
      .from("employees")
      .select("commission_rate")
      .eq("profile_id", userId),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) return { error: failed.error };
  const [
    tables,
    categories,
    items,
    recent,
    all,
    active,
    done,
    today,
    summary,
    waiters,
    me,
  ] = results;
  const tableCount = (test) => tables.data.filter(test).length;

  const stats = isAdmin
    ? [
        ["Bugungi tushum", formatMoney(summary.data[0]?.revenue)],
        ["Jami buyurtmalar (60 kun)", all.count],
        ["Band stollar", tableCount((t) => t.status !== "available")],
        [
          "Mavjud / tugagan taomlar",
          `${items.data.filter((i) => i.is_available).length} / ${items.data.filter((i) => !i.is_available).length}`,
        ],
        ["Ofitsiantlar", waiters.count],
        [
          "Kutilayotgan to‘lovlar",
          tableCount((t) => t.status === "waiting_payment"),
        ],
      ]
    : [
        ["Mening stollarim", tableCount((t) => t.waiter_id === userId)],
        ["Faol buyurtmalar", active.count],
        ["Yakunlangan (60 kun)", done.count],
        ["Bugungi buyurtmalar", today.count],
        ["Komissiya foizi", `${me.data[0]?.commission_rate ?? 0}%`],
      ];

  return {
    data: {
      stats,
      categories: categories.data,
      items: items.data,
      orders: recent.data,
    },
  };
}

export default function Dashboard({ section }) {
  const profile = useSelector((state) => state.auth.profile);
  const {
    rows: data,
    error,
    reload,
  } = useRows(
    useCallback(
      () => loadDashboard(section, profile.id),
      [section, profile.id],
    ),
  );
  useLive(reload);
  const base = HOME_BY_ROLE[section];
  const { stats = [], categories = [], items = [], orders = [] } = data;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">
        Salom, {profile.full_name || profile.username}
      </h1>
      {error && (
        <p role="alert" className="mb-3 text-accent">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </div>
      <Section
        title="Kategoriyalar"
        hint="Menyu bo‘limlari"
        to={`${base}/menu`}
      >
        <CategoryStrip categories={categories} />
      </Section>
      <Section title="Taomlar" hint="Menyudan" to={`${base}/menu`}>
        {!items.length && (
          <p className="text-sm text-muted">Hozircha taom yo‘q.</p>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {items.slice(0, 8).map((i) => (
            <ProductCard
              key={i.id}
              product={{
                name: i.name,
                price: i.price,
                isAvailable: i.is_available,
                imageUrl:
                  i.image_path &&
                  supabase.storage
                    .from("menu-images")
                    .getPublicUrl(i.image_path).data.publicUrl,
              }}
            />
          ))}
        </div>
      </Section>
      <Section
        title="Buyurtmalar"
        hint="So‘nggi buyurtmalar"
        to={`${base}/orders`}
      >
        <OrderTable
          orders={orders.map((o) => ({
            id: o.id,
            tableNumber: o.table_number,
            number: o.order_number,
            total: o.total,
            statusLabel: ORDER_STATUS[o.status],
          }))}
        />
      </Section>
    </>
  );
}
