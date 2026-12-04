import type {
  AuthResponse,
  Listing,
  Notification,
  Order,
  Paginated,
  Review,
  User,
} from '@shared';

const BASE = '/api';
const TOKEN_KEY = 'vellum_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Cannot reach the Vellum API. Is it running on port 4000?', 0);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!res.ok) {
    const b = body as { message?: string | string[] } | null;
    const message = Array.isArray(b?.message)
      ? b.message[0]
      : b?.message || 'That request failed.';
    if (res.status === 401 && token) {
      tokenStore.clear();
    }
    throw new ApiError(message, res.status);
  }

  return body as T;
}

const get = <T>(path: string) => request<T>(path);
const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
const patch = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
const del = <T>(path: string) => request<T>(path, { method: 'DELETE' });

export interface ListingDetail extends Listing {
  seller: Listing['seller'] & { bio: string | null; createdAt: string; _count: { listings: number } };
  reviews: Review[];
}

export interface CreatorProfile {
  id: string;
  name: string;
  handle: string;
  avatarColor: string;
  bio: string | null;
  createdAt: string;
  listings: Listing[];
  stats: { works: number; sales: number; rating: number; reviews: number };
}

export interface CreatorSummary {
  id: string;
  name: string;
  handle: string;
  avatarColor: string;
  bio: string | null;
  works: number;
  sales: number;
  rating: number;
}

export interface OrderWithDirection extends Order {
  direction: 'sale' | 'purchase';
}

export interface WalletEntry {
  id: string;
  kind: string;
  amountCents: number;
  memo: string;
  orderId: string | null;
  createdAt: string;
}

export interface Wallet {
  balanceCents: number;
  entries: WalletEntry[];
}

export interface DashboardStats {
  sales: number;
  purchases: number;
  inEscrowCents: number;
  earnedCents: number;
  walletCents: number;
}

export const api = {
  auth: {
    register: (body: { name: string; handle: string; email: string; password: string }) =>
      post<AuthResponse>('/auth/register', body),
    login: (body: { email: string; password: string }) => post<AuthResponse>('/auth/login', body),
    me: () => get<User>('/auth/me'),
    update: (body: { name?: string; bio?: string }) => patch<User>('/auth/me', body),
    stats: () => get<DashboardStats>('/auth/me/stats'),
  },
  listings: {
    list: (params: Record<string, string | number | undefined>) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '' && v !== 'all') qs.set(k, String(v));
      });
      return get<Paginated<Listing>>(`/listings?${qs.toString()}`);
    },
    featured: () => get<Listing[]>('/listings/featured'),
    detail: (slug: string) => get<ListingDetail>(`/listings/${slug}`),
    mine: () => get<Listing[]>('/listings/mine'),
    create: (body: Record<string, unknown>) => post<Listing>('/listings', body),
    update: (id: string, body: Record<string, unknown>) => patch<Listing>(`/listings/${id}`, body),
    remove: (id: string) => del<{ ok: boolean }>(`/listings/${id}`),
    review: (body: { orderId: string; rating: number; body: string }) =>
      post<Review>('/listings/reviews', body),
  },
  creators: {
    top: () => get<CreatorSummary[]>('/creators'),
    profile: (handle: string) => get<CreatorProfile>(`/creators/${handle}`),
  },
  orders: {
    list: (role?: 'buyer' | 'seller') =>
      get<OrderWithDirection[]>(`/orders${role ? `?role=${role}` : ''}`),
    detail: (id: string) => get<Order>(`/orders/${id}`),
    create: (listingId: string, license: string) => post<Order>('/orders', { listingId, license }),
    pay: (id: string) => post<Order>(`/orders/${id}/pay`),
    deliver: (id: string) => post<Order>(`/orders/${id}/deliver`),
    release: (id: string) => post<Order>(`/orders/${id}/release`),
    refund: (id: string) => post<Order>(`/orders/${id}/refund`),
    dispute: (id: string, note: string) => post<Order>(`/orders/${id}/dispute`, { note }),
    resolve: (id: string, resolution: 'REFUND' | 'RELEASE', note?: string) =>
      post<Order>(`/orders/${id}/resolve`, { resolution, note }),
    cancel: (id: string) => post<Order>(`/orders/${id}/cancel`),
    downloadUrl: (id: string) => `${BASE}/orders/${id}/download`,
  },
  wallet: {
    get: () => get<Wallet>('/wallet'),
    topUp: (amountCents: number) => post<{ balanceCents: number }>('/wallet/topup', { amountCents }),
  },
  notifications: {
    list: () => get<Notification[]>('/notifications'),
    readAll: () => post<{ ok: boolean }>('/notifications/read'),
  },
  analytics: {
    seller: () => get<unknown>('/analytics/seller'),
  },
};

/** Download a file through fetch so the Authorization header is included. */
export async function downloadOrderFile(orderId: string, filename: string) {
  const token = tokenStore.get();
  const res = await fetch(api.orders.downloadUrl(orderId), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiError('Could not download the file.', res.status);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
