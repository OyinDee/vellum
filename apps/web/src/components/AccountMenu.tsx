import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { User } from '@shared';
import { Avatar } from './Avatar';
import { useAuth } from '../context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

const LINKS = [
  { to: '/dashboard', label: 'Purchases & sales' },
  { to: '/studio', label: 'Studio — my work' },
  { to: '/wallet', label: 'Wallet' },
];

export function AccountMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-sm p-0.5 transition hover:opacity-80"
      >
        <Avatar name={user.name} color={user.avatarColor} size="sm" />
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {open && (
        <div className="card absolute right-0 top-11 z-50 w-56 shadow-[var(--shadow-lift)]">
          <div className="border-b border-[var(--color-line)] px-4 py-3">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate font-mono text-[10px] text-[var(--color-ink-soft)]">
              @{user.handle}
            </p>
          </div>
          <div className="py-1">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm text-[var(--color-ink-soft)] transition hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="border-t border-[var(--color-line)] py-1">
            <button
              type="button"
              onClick={() => {
                logout();
                queryClient.clear();
                setOpen(false);
                navigate('/');
              }}
              className="block w-full px-4 py-2 text-left text-sm text-[var(--color-ink-soft)] transition hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
