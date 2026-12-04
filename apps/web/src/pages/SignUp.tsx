import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './AuthShell';
import { ErrorNote } from './_shared';

export default function SignUp() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleTouched, setHandleTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!handleTouched && name) {
      setHandle(name.toLowerCase().replace(/[^a-z0-9_]+/g, '').slice(0, 20));
    }
  }, [name, handleTouched]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register({ name, handle, email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Join the market."
      subtitle="One account to buy, sell, and hold money in escrow. New accounts start with $5,000 of sandbox credit to try the whole flow."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/signin" className="underline underline-offset-2 hover:text-[var(--color-ink)]">
            Sign in
          </Link>
          .
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="name" className="mono-label block">Name</label>
          <input
            id="name"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field mt-1.5"
            placeholder="Ada Obi"
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="handle" className="mono-label block">Handle</label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-[var(--color-ink-faint)]">
              @
            </span>
            <input
              id="handle"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-zA-Z0-9_]+"
              value={handle}
              onChange={(e) => {
                setHandleTouched(true);
                setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase());
              }}
              className="field pl-7"
              placeholder="ada"
              aria-describedby="handle-help"
            />
          </div>
          <p id="handle-help" className="mt-1 text-[10px] text-[var(--color-ink-faint)]">
            Letters, numbers and underscores. Your studio lives at /creators/{handle || 'your-handle'}.
          </p>
        </div>
        <div>
          <label htmlFor="email" className="mono-label block">Email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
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
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field mt-1.5"
            placeholder="At least 8 characters"
            aria-describedby="password-help"
          />
          <p id="password-help" className="mt-1 text-[10px] text-[var(--color-ink-faint)]">
            At least 8 characters. Hashed with bcrypt, never stored in plain text.
          </p>
        </div>

        {error && <ErrorNote message={error} />}

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-center text-[10px] leading-relaxed text-[var(--color-ink-faint)]">
          Sandbox environment. No real money, no card details, ever.
        </p>
      </form>
    </AuthShell>
  );
}
