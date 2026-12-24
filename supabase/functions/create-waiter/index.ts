import { createClient } from 'npm:@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (status: number, message: string) => Response.json({ message }, { status, headers });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const key = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default'];
  const db = createClient(Deno.env.get('SUPABASE_URL')!, key);

  // The caller must be an active admin.
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply(401, 'Qayta kiring');
  const { data: me } = await db.from('profiles').select('role, is_active').eq('id', user.id).single();
  if (me?.role !== 'admin' || !me.is_active) return reply(403, 'Ruxsat yo‘q');

  const { username, fullName, password } = await req.json();
  if (!/^[a-z0-9_]{3,20}$/.test(username ?? '') || (password?.length ?? 0) < 8) {
    return reply(400, 'Login 3–20 belgi (a-z, 0-9, _), parol kamida 8 belgi');
  }
  const { data, error } = await db.auth.admin.createUser({ email: `${username}@rms.local`, password, email_confirm: true });
  if (error) return reply(400, 'Hisob ochilmadi. Login band bo‘lishi mumkin.');
  const { error: updateError } = await db.from('profiles')
    .update({ role: 'waiter', is_active: true, full_name: String(fullName ?? '') }).eq('id', data.user.id);
  return updateError ? reply(500, 'Profil faollashtirilmadi') : reply(200, 'Ofitsiant qo‘shildi');
});
