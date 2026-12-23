import { supabase } from '../../services/supabase/client';

const toEmail = (login) => {
  const value = login.trim().toLowerCase();
  return value.includes('@') ? value : `${value}@rms.local`;
};

export async function signIn(login, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: toEmail(login), password });
  if (!error) return;
  throw new Error(
    error.code === 'invalid_credentials'
      ? 'Login yoki parol noto‘g‘ri.'
      : 'Kirib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.',
  );
}

export const signOut = () => supabase.auth.signOut({ scope: 'local' });

export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, role, is_active')
    .eq('id', userId)
    .single();
  if (error) throw new Error('Profilni yuklab bo‘lmadi. Qayta kiring.');
  if (!data.is_active) throw new Error('Hisobingiz faol emas. Administratorga murojaat qiling.');
  return data;
}
