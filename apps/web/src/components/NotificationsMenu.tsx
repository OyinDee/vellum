import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: api.notifications.list,
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const unread = data?.filter((n) => !n.read).length ?? 0;

  const markRead = async () => {
    await api.notifications.readAll();
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-sm border border-[var(--color-line)] text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M8 2a4 4 0 0 0-4 4v2.4L2.8 11h10.4L12 8.4V6a4 4 0 0 0-4-4Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path d="M6.4 12.5a1.7 1.7 0 0 0 3.2 0" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-pink)] px-1 font-mono text-[9px] text-[var(--color-ink)]">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="card absolute right-0 top-11 z-50 w-[min(88vw,360px)] shadow-[var(--shadow-lift)]">
          <div className="flex items-center justify-between border-b border-[var(--color-line)] px-4 py-3">
            <span className="mono-label">Notifications</span>
            <button
              type="button"
              onClick={markRead}
              className="text-[11px] text-[var(--color-ink-soft)] underline-offset-2 hover:text-[var(--color-ink)] hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-[330px] overflow-y-auto">
            {!data && <p className="px-4 py-6 text-xs text-[var(--color-ink-soft)]">Loading…</p>}
            {data?.length === 0 && (
              <p className="px-4 py-8 text-center text-xs text-[var(--color-ink-soft)]">
                No notifications yet.
              </p>
            )}
            {data?.map((n) => (
              <Link
                key={n.id}
                to={n.orderId ? `/orders/${n.orderId}` : '/dashboard'}
                onClick={() => setOpen(false)}
                className={`block border-b border-[var(--color-line)] px-4 py-3 transition last:border-0 hover:bg-[var(--color-paper-2)] ${
                  n.read ? '' : 'bg-[#fdf6f8]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {!n.read && (
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-pink)]" />
                  )}
                  <div>
                    <p className="text-xs font-medium leading-snug">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--color-ink-soft)]">
                      {n.body}
                    </p>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--color-ink-faint)]">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
