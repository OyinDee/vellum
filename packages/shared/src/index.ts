// Shared domain types between the React app, the NestJS API and the realtime service.

export type Role = 'BUYER' | 'SELLER' | 'BOTH';

export type ListingKind = 'TEMPLATE' | 'CODE' | 'ART' | 'AUDIO' | 'EBOOK' | 'FONT' | 'ASSET_PACK';

export type LicenseKind = 'PERSONAL' | 'COMMERCIAL' | 'EXTENDED';

export type OrderStatus =
  | 'PENDING_PAYMENT' // created, awaiting buyer funding
  | 'FUNDS_HELD' // escrow holding the money, seller can deliver
  | 'DELIVERED' // seller marked delivered, buyer inspects
  | 'RELEASED' // buyer released, seller paid
  | 'REFUNDED' // buyer refunded from escrow
  | 'DISPUTED' // dispute opened, admin resolves
  | 'CANCELLED';

export type EscrowEventKind =
  | 'ORDER_CREATED'
  | 'FUNDS_HELD'
  | 'DELIVERED'
  | 'RELEASE_REQUESTED'
  | 'RELEASED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  | 'DISPUTE_OPENED'
  | 'DISPUTE_RESOLVED'
  | 'AUTO_RELEASED'
  | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarColor: string;
  bio: string | null;
  role: Role;
  balanceCents: number;
  createdAt: string;
}

export interface Listing {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  kind: ListingKind;
  priceCents: number;
  coverUrl: string;
  tags: string[];
  license: LicenseKind;
  fileLabel: string;
  ratingAvg: number;
  ratingCount: number;
  salesCount: number;
  featured: boolean;
  createdAt: string;
  seller: Pick<User, 'id' | 'name' | 'handle' | 'avatarColor'>;
}

export interface EscrowEvent {
  id: string;
  orderId: string;
  kind: EscrowEventKind;
  note: string | null;
  createdAt: string;
  actorName: string | null;
}

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  amountCents: number;
  feeCents: number;
  sellerPayoutCents: number;
  license: LicenseKind;
  releaseDueAt: string | null;
  createdAt: string;
  updatedAt: string;
  listing: Pick<Listing, 'id' | 'title' | 'slug' | 'coverUrl' | 'kind' | 'fileLabel'>;
  buyer: Pick<User, 'id' | 'name' | 'handle' | 'avatarColor'>;
  seller: Pick<User, 'id' | 'name' | 'handle' | 'avatarColor'>;
  events: EscrowEvent[];
  review: Review | null;
}

export interface Review {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  author: Pick<User, 'id' | 'name' | 'handle' | 'avatarColor'>;
}

export interface Notification {
  id: string;
  kind: 'ORDER' | 'ESCROW' | 'SYSTEM';
  title: string;
  body: string;
  orderId: string | null;
  read: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const ESCROW_FEE_RATE = 0.05;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Awaiting payment',
  FUNDS_HELD: 'In escrow',
  DELIVERED: 'Delivered',
  RELEASED: 'Released',
  REFUNDED: 'Refunded',
  DISPUTED: 'In dispute',
  CANCELLED: 'Cancelled',
};

export const KIND_LABEL: Record<ListingKind, string> = {
  TEMPLATE: 'Template',
  CODE: 'Code',
  ART: 'Art',
  AUDIO: 'Audio',
  EBOOK: 'Ebook',
  FONT: 'Font',
  ASSET_PACK: 'Asset pack',
};
