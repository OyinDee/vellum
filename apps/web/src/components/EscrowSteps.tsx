import { cx } from '../lib/format';

const STEPS = ['Pay', 'Creator delivers', 'You confirm'];

export function EscrowSteps({ active = -1, compact = false }: { active?: number; compact?: boolean }) {
  return (
    <ol className={cx('flex items-start gap-0', compact ? 'text-[10px]' : 'text-xs')}>
      {STEPS.map((step, i) => {
        const done = i < active;
        const current = i === active;
        return (
          <li key={step} className="flex flex-1 flex-col gap-2">
            <div className="flex items-center">
              <span
                className={cx(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[9px]',
                  done && 'border-[var(--color-green)] bg-[var(--color-green)] text-white',
                  current && 'border-[var(--color-blue)] bg-[var(--color-blue)] text-white',
                  !done && !current && 'border-[var(--color-line)] text-[var(--color-ink-faint)]',
                )}
              >
                {done ? '✓' : i + 1}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={cx('mx-1 h-px flex-1', done ? 'bg-[var(--color-green)]' : 'bg-[var(--color-line)]')}
                />
              )}
            </div>
            <span
              className={cx(
                'leading-snug',
                current ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-soft)]',
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
