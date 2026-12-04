# Design system

One stylesheet holds the whole visual language: [`apps/web/src/index.css`](../apps/web/src/index.css). Tailwind 4 handles layout utilities; the tokens, component classes and motion live in plain CSS so a colour or radius change is one edit, not a search across files.

## Direction

A printed poster glued onto a working dashboard. Warm paper, ink-black type, one saturated cobalt for action, riso pink and mint as accents. Rounded surfaces and soft layered shadows keep it modern; the flat rules and mono labels keep it from drifting into generic SaaS.

The rule that shapes most decisions: **spend boldness in one place per screen.** The homepage hero is loud, so the shelf below is quiet. The analytics page has one gradient headline, and every card under it is neutral.

## Tokens

### Colour

| Token | Value | Role |
| --- | --- | --- |
| `--color-paper` | `#faf7f0` | Page background |
| `--color-paper-2` | `#f1ebdd` | Inset surfaces, inputs, chips |
| `--color-paper-3` | `#e3dac4` | Deeper wells, hover states |
| `--color-ink` | `#0e0d0b` | Primary text, dark sections |
| `--color-ink-soft` | `#56524a` | Body copy |
| `--color-ink-faint` | `#8b8578` | Metadata, mono labels |
| `--color-line` | `#e4dbc7` | Every border and divider |
| `--color-blue` | `#2438e8` | Primary action, links, focus |
| `--color-blue-ink` | `#101e8f` | Pressed state, deep fill |
| `--color-pink` | `#ff3d7f` | Accent, ticker marks, danger-adjacent emphasis |
| `--color-green` | `#0b8a5f` | Success, released, delivered |
| `--color-amber` | `#c2711a` | Pending, needs action |
| `--color-violet` | `#6d3bff` | Decorative bloom, category accent |
| `--color-red` | `#d92d20` | Errors, disputed, destructive |
| `--color-mint` | `#00dfae` | Secondary accent, chart fill |
| `--color-butter` | `#ffc94a` | Featured badge, highlight |

Contrast: `ink` on `paper` is above 16:1, `ink-soft` on `paper` above 7:1, and the blue on white is above 6:1. Never signal state by colour alone: status badges carry a label, and disputed rows also carry the word.

### Type

| Role | Family | Used for |
| --- | --- | --- |
| Display | Bricolage Grotesque | Headings, prices, big numbers |
| Accent | Instrument Serif italic | One emphasised word per heading |
| Body | Inter | Paragraphs, controls, table cells |
| Mono | JetBrains Mono | Labels, codes, figures, timestamps |

Rules:
- Headlines use `tracking-[-0.04em]` and leading under 1.0; the tightness is the house style.
- Mono labels are uppercase, 9 to 11px, `tracking-[0.14em]`, in `ink-faint`. They label sections and fields, never sentences.
- Body text sits at 80 characters maximum. The hero paragraph is capped at `max-w-md` for that reason.
- Numbers in a column use the mono face so digits line up.

### Space and shape

- Radius: 14px cards (`--radius-card`), full pills for buttons and chips, 3xl for hero panels.
- Shadows: `--shadow-soft` for resting cards, `--shadow-lift` on hover, `--shadow-glow` on the primary button's hover only.
- Sections are separated by whitespace plus a single hairline, never by nested boxes.
- Page gutter is one class, `.page`, capping content at 1200px.

## Components

Defined as classes in `index.css`, consumed by name:

| Class | What it is |
| --- | --- |
| `.card`, `.card-hover` | Rounded paper surface with a soft shadow; `card-hover` lifts on pointer |
| `.btn`, `.btn-primary`, `.btn-ghost` | Pill buttons, 44px minimum height, focus ring included |
| `.tag`, `.tag-active` | Filter chips for categories and facet lists |
| `.mono-label` | The small uppercase section label |
| `.cover` | Image well with rounding, clipping and a 4:3 or 3:4 aspect set by the caller |
| `.mesh` | The layered gradient wash behind heroes and CTA panels |
| `.glass` | Translucent panel used over imagery |
| `.skeleton` | Shimmer placeholder for loading cards and rows |
| `.link-underline` | Animated underline for text links |
| `.reveal`, `.reveal-2` | Staggered entrance for hero and card grids |
| `.marquee`, `.marquee-wrap` | The ticker, pausing on hover |

Component files stay presentational: they take props, render markup, and never reach for the API directly. Data comes from the page.

## Motion

Motion is there to explain, not to decorate:

- Card hover lifts 4px and zooms the cover 1.04 over 400ms.
- The primary button lifts and gains a coloured glow on hover.
- The ticker scrolls continuously and pauses when hovered, so a reader can read it.
- Hero blooms drift on a 20 second cycle, slow enough to read as light rather than animation.
- Cards enter with a 70ms stagger; the hero fades up once.
- Only `transform` and `opacity` are animated. No layout properties, no `transition: all`.

`prefers-reduced-motion: reduce` disables every animation and transition, including the ticker, which becomes static.

## Charts without a library

The analytics page draws its own visuals with divs and CSS gradients:

- Revenue bars are flex children with a percentage height, a gradient fill and a hover tooltip via `title` plus visible label.
- Category mix is a proportional stacked bar with a legend.
- The escrow pipeline is three tinted panels with counts, not a chart.

No chart dependency, no canvas, no layout shift on first paint. At this data scale that is the right trade; if the analytics page grows to sparklines and axes, add a library and remove the hand-rolled version rather than growing both.

## Accessibility floor

- One `h1` per page, ordered headings after it.
- Every control is a `<button>` or a link with an accessible name; icon-only buttons carry `aria-label`.
- `:focus-visible` draws a 2px blue outline on every interactive element, never removed without a replacement.
- Modals trap focus, close on `Escape`, and restore focus to the trigger.
- Images carry `alt`, or `alt=""` with `aria-hidden` when decorative.
- Toasts are `role="status"`, errors are `role="alert"`.
- The layout works down to 360px with no horizontal scroll.

## Adding a screen

1. Use `.page` for the gutter, and start with a `.mono-label` plus an `h2`.
2. Pick one accent from the table and use it once.
3. Cards come from `.card`; do not invent a new surface.
4. Loading states use `.skeleton` in the same shape as the real content.
5. Empty states use the shared `EmptyState` component with an action, never a bare sentence.
6. Check it at 360px, 768px and 1440px before calling it done.
