import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Logo, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../store';

const DEMO = { email: 'demo@example.com', password: 'demo1234' };

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const setSession = useAuth((s) => s.setSession);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isLogin = mode === 'login';
  const from = (location.state as { from?: string } | null)?.from || '/app';

  useEffect(() => {
    if (isLogin && params.get('demo') === '1') setForm((f) => ({ ...f, ...DEMO }));
    setError('');
  }, [isLogin, params]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user, token } = isLogin
        ? await api.auth.login({ email: form.email, password: form.password })
        : await api.auth.signup(form);
      setSession(user, token);
      toast.success(isLogin ? `Welcome back, ${user.name.split(' ')[0]}` : 'Account created');
      navigate(from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="flex min-h-full flex-col bg-paper">
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center px-5 sm:px-8">
        <Link to="/"><Logo /></Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-5 pb-20 pt-10 sm:pt-20">
        <div className="w-full max-w-[380px]">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
            {isLogin ? 'Sign in' : 'Create your account'}
          </h1>
          <p className="mt-2 text-[15px] text-ink-muted">
            {isLogin ? 'Pick up where you left off. Your tabs are saved in this browser.' : 'Free to use. Your history and snippets are kept with your account.'}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            {!isLogin && (
              <Field label="Name">
                <input className="field-light" autoComplete="name" value={form.name} onChange={update('name')} placeholder="Ada Lovelace" required />
              </Field>
            )}
            <Field label="Email">
              <input className="field-light" type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="you@company.com" required />
            </Field>
            <Field label="Password" hint={!isLogin ? 'At least 8 characters' : undefined}>
              <input
                className="field-light"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={update('password')}
                required
              />
            </Field>

            {error && (
              <div role="alert" className="rounded-md border border-sev-error/25 bg-sev-error/[0.06] px-3 py-2 text-sm text-[#B4262B]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-paper transition-colors hover:bg-ink-soft disabled:opacity-60"
            >
              {loading && <Spinner />}
              {isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          {isLogin && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, ...DEMO }))}
              className="mt-3 w-full rounded-md border border-dashed border-rule px-3 py-2.5 text-left text-sm text-ink-muted transition-colors hover:border-ink-faint hover:text-ink"
            >
              Just looking? <span className="font-medium text-ink">Fill in the demo account</span>
            </button>
          )}

          <p className="mt-8 text-sm text-ink-muted">
            {isLogin ? 'New here? ' : 'Already have an account? '}
            <Link to={isLogin ? '/signup' : '/login'} className="font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-ink-soft">
        {label}
        {hint && <span className="text-xs font-normal text-ink-faint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
