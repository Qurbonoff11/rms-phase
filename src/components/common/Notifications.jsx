import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "../../services/supabase/client";

export default function Notifications({ section }) {
  const userId = useSelector((state) => state.auth.profile.id);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const seen = new Set();
    const timers = [];
    // Notify once per state; forget it when the state ends.
    const watch = (key, isActive, text) => {
      if (!isActive) return seen.delete(key);
      if (seen.has(key)) return false;
      seen.add(key);
      const id = crypto.randomUUID();
      setToasts((list) => [...list, { id, text }]);
      timers.push(
        setTimeout(
          () => setToasts((list) => list.filter((t) => t.id !== id)),
          6000,
        ),
      );
      return true;
    };
    const channel = supabase.channel(`notify-${crypto.randomUUID()}`);
    const onUpdate = (table, handler) =>
      channel.on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table },
        ({ new: row }) => handler(row),
      );

    if (section === "cashier") {
      onUpdate("restaurant_tables", (t) =>
        watch(
          t.id,
          t.status === "waiting_payment",
          `${t.number}-stol hisob so‘radi`,
        ),
      );
    }
    if (section === "waiter") {
      onUpdate(
        "orders",
        (o) =>
          o.waiter_id === userId &&
          watch(
            o.id,
            o.status === "ready",
            `${o.table_number}-stol buyurtmasi tayyor`,
          ),
      );
    }
    if (section === "waiter" || section === "admin") {
      onUpdate("menu_items", (m) =>
        watch(m.id, !m.is_available, `${m.name} tugadi`),
      );
    }
    channel.subscribe();

    return () => {
      timers.forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }, [section, userId]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed right-3 top-20 z-40 space-y-2"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.p
            key={t.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="max-w-xs rounded-2xl border border-accent bg-raised px-4 py-3 shadow-xl shadow-black/50"
          >
            {t.text}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}
