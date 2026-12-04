import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Notification } from '@shared';
import { tokenStore } from '../lib/api';
import { useToast } from '../components/Toast';

const REALTIME_URL =
  (import.meta.env.VITE_REALTIME_URL as string | undefined) || 'ws://localhost:4100';

/**
 * Connects to the standalone Node realtime service. Every escrow event pushed
 * by the API arrives here, refreshes the affected data, and raises a toast.
 */
export function useRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const retryRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;
    const token = tokenStore.get();
    if (!token) return;

    let socket: WebSocket | null = null;
    let closed = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (closed) return;
      socket = new WebSocket(`${REALTIME_URL}/ws?token=${encodeURIComponent(token)}`);

      socket.onopen = () => {
        retryRef.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            type: string;
            notification?: Notification;
          };
          if (message.type === 'notification' && message.notification) {
            const n = message.notification;
            push({ title: n.title, body: n.body, tone: 'info' });
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['order'] });
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['stats'] });
          }
        } catch {
          /* ignore non-JSON frames */
        }
      };

      socket.onclose = () => {
        if (closed) return;
        const delay = Math.min(15_000, 1000 * 2 ** retryRef.current);
        retryRef.current += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };

      socket.onerror = () => socket?.close();
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, push, queryClient]);
}
