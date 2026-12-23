import { useState } from 'react';
import { useSelector } from 'react-redux';
import { signIn } from '../../features/auth/authService';

const field = 'mt-1 w-full rounded-xl border border-line bg-base px-4 py-3';

export default function LoginPage() {
  const profileError = useSelector((state) => state.auth.error);
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      await signIn(form.login, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-bold">Tizimga kirish</h1>
        <label className="block">
          Login yoki email
          <input name="login" value={form.login} onChange={change} autoComplete="username" required className={field} />
        </label>
        <label className="block">
          Parol
          <input name="password" type="password" value={form.password} onChange={change} autoComplete="current-password" required className={field} />
        </label>
        {(error || profileError) && <p role="alert" className="text-accent">{error || profileError}</p>}
        <button disabled={isSending} className="w-full rounded-xl bg-red-700 py-3 font-bold text-white disabled:opacity-60">
          {isSending ? 'Kirilmoqda…' : 'Kirish'}
        </button>
      </form>
    </main>
  );
}
