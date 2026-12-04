import { Link } from 'react-router-dom';
import { PageHeader, ArrowRight } from './_shared';

const FAQS = [
  {
    q: 'When exactly does the creator get paid?',
    a: 'When you release the funds, or three days after delivery if you do nothing. You are told the exact auto-release date on the order page. If you open a dispute before then, the clock stops and nothing moves.',
  },
  {
    q: 'What counts as delivery?',
    a: 'The creator marks the order delivered and the files unlock. For digital work that is immediate. If the files are missing or wrong, do not release — open a dispute instead.',
  },
  {
    q: 'What happens in a dispute?',
    a: 'Funds stay frozen while both sides talk in one place. Either party can settle: refund the buyer, or release to the creator. Nothing is decided silently, and there is no way to move the money without a recorded resolution.',
  },
  {
    q: 'What does Vellum take?',
    a: 'Five percent of the sale, deducted from the creator side when the money is released. Buyers pay the price they see. There are no listing fees, no withdrawal fees and no subscriptions.',
  },
  {
    q: 'Is this real money?',
    a: 'Not in this build. Vellum runs a sandbox ledger: every balance, hold, release and refund is recorded exactly as it would be, but no card is charged. The payment layer is a swappable provider — Stripe or Paystack can be dropped in without changing the escrow logic.',
  },
  {
    q: 'Who owns the work after purchase?',
    a: 'The creator keeps authorship. You receive the rights in the license you bought — personal, commercial or extended. Every released order comes with a license certificate you can download and keep.',
  },
];

export default function Escrow() {
  return (
    <div>
      <div className="page pt-10">
        <PageHeader
          eyebrow="The mechanism"
          title={
            <>
              Trust is a <em className="italic text-[var(--color-blue)]">system</em>, not a feeling.
            </>
          }
        >
          <p className="max-w-xs text-sm leading-relaxed text-[var(--color-ink-soft)]">
            How escrow protects both sides of a digital sale, in plain language.
          </p>
        </PageHeader>
      </div>

      <section className="page mt-14">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="mono-label">01 — The idea</p>
            <h2 className="mt-3 text-4xl leading-[0.98]">
              A purchase is a hold, not a transfer.
            </h2>
          </div>
          <div className="space-y-4 text-[15px] leading-[1.8] text-[var(--color-ink-soft)]">
            <p className="text-[var(--color-ink)]">
              Normally one side has to go first. The buyer pays and hopes the files arrive; the
              creator delivers and hopes the invoice is paid.
            </p>
            <p>
              Escrow removes the leap of faith. The buyer’s money is taken out of their wallet and
              locked — not given to the creator yet. The creator can see it is real, and delivers
              knowing payment already exists. Only when the buyer is satisfied does the money move.
            </p>
            <p>
              Nothing is hidden. Every step is an event on the order, with a timestamp and the name
              of whoever caused it.
            </p>
          </div>
        </div>
      </section>

      <section className="page mt-16">
        <p className="mono-label">02 — The three moves</p>
        <div className="mt-4 grid gap-px border border-[var(--color-line)] bg-[var(--color-line)] md:grid-cols-3">
          {[
            {
              n: '01',
              title: 'Fund',
              time: 'takes a second',
              body: 'The buyer confirms. The amount leaves their wallet and enters escrow for this order alone. The creator is notified that the money is real.',
              note: 'Escrow balance ↑',
            },
            {
              n: '02',
              title: 'Deliver',
              time: 'the creator’s move',
              body: 'The creator marks the work delivered and the files unlock. A three-day inspection window starts; the exact release date is shown to both sides.',
              note: 'Files unlock · clock starts',
            },
            {
              n: '03',
              title: 'Release',
              time: 'the buyer’s call',
              body: 'The buyer releases the funds, or does nothing and escrow releases automatically at the deadline. If something is wrong, they dispute instead and the money stays frozen.',
              note: 'Creator paid · 5% fee',
            },
          ].map((step) => (
            <div key={step.n} className="bg-[#fffdf7] p-6">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-4xl leading-none text-[var(--color-ink-faint)]">
                  {step.n}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
                  {step.time}
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{step.body}</p>
              <p className="mt-4 border-t border-[var(--color-line)] pt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-blue)]">
                {step.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="page mt-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="border border-[var(--color-line)] p-7">
            <p className="mono-label">03 — The money</p>
            <h2 className="mt-3 text-3xl">One fee, when it moves.</h2>
            <dl className="mt-6 divide-y divide-[var(--color-line)]">
              {[
                ['Buyer pays', 'The listed price. Nothing added at checkout.'],
                ['Creator receives', 'Price minus 5% platform fee.'],
                ['Listing fee', 'None. Listing is free.'],
                ['Withdrawal fee', 'None in this build.'],
                ['Refund', 'Full amount back to the buyer’s wallet.'],
              ].map(([term, desc]) => (
                <div key={term} className="flex justify-between gap-6 py-3 text-sm">
                  <dt className="shrink-0 font-medium">{term}</dt>
                  <dd className="text-right text-[var(--color-ink-soft)]">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-[var(--color-ink)] p-7 text-[var(--color-paper)]">
            <p className="mono-label text-[#8f8a7c]">Worked example</p>
            <h2 className="mt-3 text-3xl text-[var(--color-paper)]">A $120 render pack.</h2>
            <ol className="mt-6 space-y-4">
              {[
                ['Buyer funds escrow', '$120.00'],
                ['Creator delivers', 'files unlock'],
                ['Buyer releases', '$114.00 to creator'],
                ['Platform fee', '$6.00'],
              ].map(([label, value], i) => (
                <li key={label} className="flex items-baseline justify-between border-b border-[#3a382f] pb-3">
                  <span className="flex items-baseline gap-3 text-sm text-[#cfc9ba]">
                    <span className="font-mono text-[9px] text-[#8f8a7c]">0{i + 1}</span>
                    {label}
                  </span>
                  <span className="font-mono text-sm">{value}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-xs leading-relaxed text-[#b9b3a3]">
              If the buyer disputes instead of releasing, step 3 and 4 do not happen. The $120 sits
              in escrow until the dispute is resolved.
            </p>
          </div>
        </div>
      </section>

      <section className="page mt-16">
        <p className="mono-label">04 — Questions</p>
        <h2 className="mt-2 text-4xl">The honest FAQ.</h2>
        <div className="mt-6 border-t border-[var(--color-line)]">
          {FAQS.map((item) => (
            <details key={item.q} className="group border-b border-[var(--color-line)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-sm font-medium marker:hidden">
                {item.q}
                <span className="text-[var(--color-ink-faint)] transition group-open:rotate-45" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
              </summary>
              <p className="max-w-2xl pb-5 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="page mt-16">
        <div className="flex flex-col items-start justify-between gap-6 border border-[var(--color-line)] bg-[var(--color-paper-2)] p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-3xl leading-tight">See it work on a real order.</h2>
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
              The demo account has orders in every escrow state.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/market" className="btn btn-primary text-xs">
              Browse the market <ArrowRight />
            </Link>
            <Link to="/signin" className="btn btn-ghost text-xs">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
