import { useEffect } from "react";
import { supabase } from "../services/supabase/client";

// Reloads when the database changes; RLS decides which events a user receives.
export function useLive(reload) {
  useEffect(() => {
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(reload, 250); // one reload for a burst of changes
    };
    const channel = supabase
      .channel(`live-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public" }, refresh)
      .subscribe((status) => status === "SUBSCRIBED" && refresh());
    // Fallback for phones that slept or lost the connection.
    const fallback = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearTimeout(timer);
      clearInterval(fallback);
      document.removeEventListener("visibilitychange", refresh);
      supabase.removeChannel(channel);
    };
  }, [reload]);
}
