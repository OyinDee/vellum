import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KIND_LABEL } from '@shared';
import type { Listing } from '@shared';
import { api, ApiError } from '../lib/api';
import { money, compactNumber } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { PageHeader, Spinner, ErrorNote } from './_shared';
import { CoverTile } from './_shared';

const KINDS = Object.entries(KIND_LABEL);

const EMPTY_FORM = {
  title: '',
  summary: '',
  description: '',
  kind: 'TEMPLATE',
  price: '',
  tags: '',
  license: 'COMMERCIAL',
  fileLabel: 'deliverable.zip',
  cover: 5,
};

export default function Studio() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { data: listings, isLoading } = useQuery({ queryKey: ['listings', 'mine'], queryFn: api.listings.mine });
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: api.auth.stats });

  if (!user) return null;

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setError('');
    setOpen(true);
  };

  const openEdit = (listing: Listing) => {
    setEditing(listing);
    setForm({
      title: listing.title,
      summary: listing.summary,
      description: listing.description,
      kind: listing.kind,
      price: (listing.priceCents / 100).toFixed(2),
      tags: listing.tags.join(', '),
      license: listing.license,
      fileLabel: listing.fileLabel,
      cover: Number(listing.coverUrl.match(/(\d+)\.svg/)?.[1] ?? 5),
    });
    setError('');
    setOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        title: form.title,
        summary: form.summary,
        description: form.description,
        kind: form.kind,
        priceCents: Math.round(Number(form.price) * 100),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        license: form.license,
        fileLabel: form.fileLabel,
        coverUrl: `/covers/${form.cover}.svg`,
      };
      if (editing) {
        await api.listings.update(editing.id, {
          title: payload.title,
          summary: payload.summary,
          description: payload.description,
          priceCents: payload.priceCents,
          tags: payload.tags,
        });
        push({ title: 'Listing updated', tone: 'success' });
      } else {
        await api.listings.create(payload);
        push({ title: 'Listing published', body: 'It is live in the market now.', tone: 'success' });
      }
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the listing.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (listing: Listing) => {
    if (!window.confirm(`Delete “${listing.title}”? This cannot be undone.`)) return;
    try {
      await api.listings.remove(listing.id);
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
      push({ title: 'Listing deleted', tone: 'info' });
    } catch (err) {
      push({
        title: 'Could not delete',
        body: err instanceof ApiError ? err.message : undefined,
        tone: 'error',
      });
    }
  };

  return (
    <div className="page py-10">
      <PageHeader eyebrow="For makers" title={<>The studio.</>}>
        <div className="flex flex-wrap gap-2">
          <Link to="/analytics" className="btn btn-ghost text-xs">
            View analytics
          </Link>
          <button type="button" onClick={openNew} className="btn btn-primary text-xs">
            + New listing
          </button>
        </div>
      </PageHeader>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Live works', value: String(listings?.length ?? 0), note: 'published', tone: 'var(--color-violet)' },
          {
            label: 'Units sold',
            value: compactNumber(listings?.reduce((s, l) => s + l.salesCount, 0) ?? 0),
            note: 'lifetime',
            tone: 'var(--color-pink)',
          },
          {
            label: 'In escrow',
            value: money(stats?.inEscrowCents ?? 0),
            note: 'awaiting release',
            tone: 'var(--color-blue)',
          },
          {
            label: 'Released',
            value: money(stats?.earnedCents ?? 0),
            note: 'paid out',
            tone: 'var(--color-green)',
          },
        ].map((k) => (
          <div key={k.label} className="card card-hover relative overflow-hidden p-4">
            <div
              className="absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-[0.16] blur-2xl"
              style={{ background: k.tone }}
              aria-hidden="true"
            />
            <p className="mono-label">{k.label}</p>
            <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.03em]">
              {k.value}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--color-ink-soft)]">{k.note}</p>
          </div>
        ))}
      </div>

      {isLoading ? (
        <Spinner label="Loading your work" />
      ) : !listings?.length ? (
        <div className="mt-8">
          <EmptyState
            title="The shelves are empty"
            body="Publish your first work. You will see every sale, its escrow state and its payout here."
            action={
              <button type="button" onClick={openNew} className="btn btn-primary text-xs">
                Create your first listing
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <article key={listing.id} className="card group overflow-hidden p-2.5">
              <Link to={`/work/${listing.slug}`} className="block">
                <div className="cover relative aspect-[16/10]">
                  <img src={listing.coverUrl} alt="" width={640} height={400} loading="lazy" />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] backdrop-blur">
                    {listing.featured ? 'Featured' : 'Live'}
                  </span>
                </div>
              </Link>
              <div className="px-1.5 pb-1 pt-3">
                <Link
                  to={`/work/${listing.slug}`}
                  className="line-clamp-1 font-semibold tracking-[-0.01em] hover:text-[var(--color-blue)]"
                >
                  {listing.title}
                </Link>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--color-ink-faint)]">
                  {KIND_LABEL[listing.kind]} · {listing.license}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-line)] pt-3">
                  <div>
                    <p className="font-mono text-[11px]">{money(listing.priceCents)}</p>
                    <p className="text-[10px] text-[var(--color-ink-faint)]">
                      {listing.salesCount} sold · ★ {listing.ratingAvg.toFixed(1)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(listing)}
                      className="btn btn-ghost h-7 min-h-7 px-2.5 text-[11px]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(listing)}
                      className="btn btn-ghost h-7 min-h-7 px-2.5 text-[11px] text-[var(--color-red)]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit listing' : 'Publish a new work'} width="max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <div>
            <label htmlFor="title" className="mono-label block">Title</label>
            <input
              id="title"
              required
              minLength={4}
              maxLength={90}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="field mt-1.5"
              placeholder="Marlow Editorial Typeface"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kind" className="mono-label block">Craft</label>
              <select
                id="kind"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
                className="field mt-1.5"
                disabled={Boolean(editing)}
              >
                {KINDS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="price" className="mono-label block">Price (USD)</label>
              <input
                id="price"
                required
                type="number"
                min="1"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="field mt-1.5"
                placeholder="49.00"
              />
            </div>
          </div>

          <div>
            <label htmlFor="summary" className="mono-label block">One-line summary</label>
            <input
              id="summary"
              required
              minLength={10}
              maxLength={160}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="field mt-1.5"
              placeholder="What it is, in a sentence someone would repeat."
            />
          </div>

          <div>
            <label htmlFor="description" className="mono-label block">Description</label>
            <textarea
              id="description"
              required
              minLength={40}
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="field mt-1.5 resize-y text-sm"
              placeholder="What is included, how it was made, what it is for. Blank line between paragraphs."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="tags" className="mono-label block">Tags</label>
              <input
                id="tags"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="field mt-1.5 text-sm"
                placeholder="serif, editorial"
              />
            </div>
            <div>
              <label htmlFor="license" className="mono-label block">License</label>
              <select
                id="license"
                value={form.license}
                onChange={(e) => setForm({ ...form, license: e.target.value })}
                className="field mt-1.5 text-sm"
                disabled={Boolean(editing)}
              >
                <option value="PERSONAL">Personal</option>
                <option value="COMMERCIAL">Commercial</option>
                <option value="EXTENDED">Extended</option>
              </select>
            </div>
            <div>
              <label htmlFor="fileLabel" className="mono-label block">Deliverable file</label>
              <input
                id="fileLabel"
                value={form.fileLabel}
                onChange={(e) => setForm({ ...form, fileLabel: e.target.value })}
                className="field mt-1.5 text-sm"
                disabled={Boolean(editing)}
              />
            </div>
          </div>

          {!editing && (
            <div>
              <p className="mono-label">Cover art</p>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setForm({ ...form, cover: i + 1 })}
                    aria-label={`Cover ${i + 1}`}
                    aria-pressed={form.cover === i + 1}
                    className={`border-2 p-0.5 transition ${form.cover === i + 1 ? 'border-[var(--color-ink)]' : 'border-transparent hover:border-[var(--color-line)]'}`}
                  >
                    <CoverTile n={i + 1} className="aspect-square" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && <ErrorNote message={error} />}

          <div className="flex gap-2 border-t border-[var(--color-line)] pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost flex-1 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary flex-1 text-xs">
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
