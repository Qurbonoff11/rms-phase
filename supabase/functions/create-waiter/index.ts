import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};
const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
  const db = createClient(Deno.env.get("SUPABASE_URL")!, key);

  // The caller must be an active admin.
  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return reply(401, "Qayta kiring");
  const { data: me } = await db
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();
  if (me?.role !== "admin" || !me.is_active) return reply(403, "Ruxsat yo‘q");

  const { action, id, username, fullName, password } = await req.json();

  if (action === "delete") {
    const { data: target } = await db
      .from("profiles")
      .select("role")
      .eq("id", id)
      .single();
    if (target?.role !== "waiter") return reply(404, "Ofitsiant topilmadi");
    // Waiters with history are kept so financial records stay correct.
    const checks = await Promise.all(
      [
        ["orders", "waiter_id"],
        ["waiter_commissions", "waiter_id"],
        ["salary_periods", "waiter_id"],
        ["menu_availability_logs", "changed_by"],
      ].map(([table, column]) =>
        db
          .from(table)
          .select("*", { count: "exact", head: true })
          .eq(column, id),
      ),
    );
    if (checks.some((c) => c.error))
      return reply(500, "Tarixni tekshirib bo‘lmadi");
    if (checks.some((c) => c.count)) {
      await db.from("profiles").update({ is_active: false }).eq("id", id);
      return reply(
        409,
        "Bu ofitsiantning tarixi bor: o‘chirilmadi, nofaol qilindi.",
      );
    }
    for (const [table, column] of [
      ["employees", "profile_id"],
      ["profiles", "id"],
    ]) {
      const { error } = await db.from(table).delete().eq(column, id);
      if (error) return reply(500, "O‘chirib bo‘lmadi");
    }
    const { error } = await db.auth.admin.deleteUser(id);
    return error ? reply(500, "Login o‘chirilmadi") : reply(200, "O‘chirildi");
  }

  if (
    !/^[a-z0-9_]{3,20}$/.test(username ?? "") ||
    (password?.length ?? 0) < 8
  ) {
    return reply(400, "Login 3–20 belgi (a-z, 0-9, _), parol kamida 8 belgi");
  }
  const { data, error } = await db.auth.admin.createUser({
    email: `${username}@rms.local`,
    password,
    email_confirm: true,
  });
  if (error) return reply(400, "Hisob ochilmadi. Login band bo‘lishi mumkin.");
  const { error: updateError } = await db
    .from("profiles")
    .update({
      role: "waiter",
      is_active: true,
      full_name: String(fullName ?? ""),
    })
    .eq("id", data.user.id);
  return updateError
    ? reply(500, "Profil faollashtirilmadi")
    : reply(200, "Ofitsiant qo‘shildi");
});
