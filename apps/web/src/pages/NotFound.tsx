import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <p className="mono-label">Error 404</p>
      <h1 className="mt-4 text-[clamp(4rem,12vw,9rem)] leading-none">Lost.</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--color-ink-soft)]">
        This page is not on the shelf. It may have been moved, or it never existed.
      </p>
      <div className="mt-8 flex gap-2">
        <Link to="/" className="btn btn-primary text-xs">
          Back home
        </Link>
        <Link to="/market" className="btn btn-ghost text-xs">
          Browse the market
        </Link>
      </div>
    </div>
  );
}
