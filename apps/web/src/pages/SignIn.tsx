import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './AuthShell';
import { ErrorNote } from './_shared';

export default function SignIn() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, navigate, next]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back."
      subtitle="Sign in to see your orders, your escrow and your wallet."
      footer={
        <>
          No account?{' '}
          <Link to="/signup" className="underline underline-offset-2 hover:text-[var(--color-ink)]">
            Create one
          </Link>
          .
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="email" className="mono-label block">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field mt-1.5"
            placeholder="you@studio.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="mono-label block">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field mt-1.5"
            placeholder="••••••••"
          />
        </div>

        {error && <ErrorNote message={error} />}

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <button
          type="button"
          onClick={() => {
            setEmail('ada@vellum.market');
            setPassword('password123');
          }}
          className="w-full border border-dashed border-[var(--color-line)] px-3 py-2.5 text-left text-[11px] leading-relaxed text-[var(--color-ink-soft)] transition hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.14em]">Demo account</span>
          <br />
          ada@vellum.market · password123 — orders in every escrow state. Click to fill.
        </button>
      </form>
    </AuthShell>
  );
}
