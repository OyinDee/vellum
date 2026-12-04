import { initials } from '../lib/format';

const SIZES = {
  xs: 'h-6 w-6 text-[9px]',
  sm: 'h-8 w-8 text-[10px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-sm',
  xl: 'h-20 w-20 text-base',
};

export function Avatar({
  name,
  color,
  size = 'md',
  ring = false,
}: {
  name: string;
  color: string;
  size?: keyof typeof SIZES;
  ring?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono font-medium uppercase tracking-wide text-white ${
        SIZES[size]
      } ${ring ? 'ring-2 ring-[var(--color-paper)] ring-offset-1 ring-offset-[var(--color-line)]' : ''}`}
      style={{ background: color }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
