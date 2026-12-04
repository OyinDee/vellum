export const PASSWORD = 'password123';

export const USERS = [
  { name: 'Ada Obi', handle: 'ada', email: 'ada@vellum.market', bio: 'Product designer collecting type and templates. Building a studio in Lagos.', color: '#C2410C' },
  { name: 'Mara Voss', handle: 'maravoss', email: 'mara@vellum.market', bio: 'Type designer in Rotterdam. Small fonts with long tails.', color: '#4338CA' },
  { name: 'Kenji Sato', handle: 'kenjisato', email: 'kenji@vellum.market', bio: 'Backend engineer. I ship blueprints, not slides.', color: '#0F766E' },
  { name: 'Ines Duarte', handle: 'inesmakes', email: 'ines@vellum.market', bio: 'Illustrator and iconographer in Lisbon. Ink, gouache, and a very old scanner.', color: '#BE123C' },
  { name: 'Tobias Reed', handle: 'tobiasreed', email: 'tobias@vellum.market', bio: 'Sound designer. Tape hiss is a feature.', color: '#7C2D12' },
  { name: 'Nadia Haddad', handle: 'nadiahaddad', email: 'nadia@vellum.market', bio: 'Interface designer. I make templates that feel like products, not themes.', color: '#0369A1' },
  { name: 'Leo Park', handle: 'leopark', email: 'leo@vellum.market', bio: 'Indie founder.', color: '#15803D' },
  { name: 'Priya Nair', handle: 'priyanair', email: 'priya@vellum.market', bio: 'Creative director.', color: '#6D28D9' },
];

export const LISTINGS = [
  {
    title: 'Marlow Editorial Typeface',
    summary: 'A high-contrast serif for covers, long reads, and anything that needs a spine.',
    description:
      'Marlow is a five-weight editorial serif drawn for print and screen. The display cuts carry tight spacing and sharp bracketed serifs; the text cuts open up for long-form reading. Includes variable font, static OTFs, and a specimen PDF.\n\nWhat you get\n- 5 weights + matching italics\n- Variable font (wght 300-800)\n- Latin Extended, ligatures, oldstyle figures\n- Web font license for one product\n\nDrawn over eighteen months, tested on five magazines and one very stubborn book jacket.',
    kind: 'FONT', priceCents: 8900, seller: 'maravoss', license: 'COMMERCIAL',
    tags: ['serif', 'editorial', 'variable'], featured: true, fileLabel: 'marlow-typeface.zip',
    ratingBase: 4.9, ratingCountBase: 214, salesBase: 486, cover: 1,
  },
  {
    title: 'Alto — Portfolio Template for Astro',
    summary: 'A quiet, fast portfolio that gets out of the work’s way. Ships as clean Astro + Tailwind.',
    description:
      'Alto is a portfolio for people who would rather show the work than explain it. Static-first Astro build, zero client JavaScript by default, a case-study layout that reads like a magazine, and a project index that stays fast at 200 entries.\n\nIncludes\n- Astro 5 + Tailwind source\n- MDX case studies and a project grid\n- Dark and light themes\n- Deploy configs for Vercel, Netlify and Cloudflare Pages\n- Written setup guide, no video to sit through',
    kind: 'TEMPLATE', priceCents: 4900, seller: 'nadiahaddad', license: 'COMMERCIAL',
    tags: ['astro', 'portfolio', 'tailwind'], featured: true, fileLabel: 'alto-astro-template.zip',
    ratingBase: 4.8, ratingCountBase: 96, salesBase: 312, cover: 2,
  },
  {
    title: 'Relay — Realtime Notifications Kit',
    summary: 'Drop-in WebSocket notifications with presence, read state, and a React hook.',
    description:
      'Relay is the notification layer you keep rewriting. A small WebSocket server, a typed publish API, presence channels, and a React hook that handles reconnects and optimistic read state.\n\nBuilt for\n- Node 20+ with no framework lock-in\n- Redis or in-memory fan-out\n- JWT-authenticated channels\n- 480 lines of documented TypeScript\n\nIncludes the NestJS module and the React client used in this very marketplace.',
    kind: 'CODE', priceCents: 12900, seller: 'kenjisato', license: 'EXTENDED',
    tags: ['websockets', 'react', 'nestjs'], featured: true, fileLabel: 'relay-notifications.zip',
    ratingBase: 4.9, ratingCountBase: 61, salesBase: 148, cover: 3,
  },
  {
    title: 'Quiet Grid — Poster Series',
    summary: 'Twelve risograph-inspired posters, 50×70cm, print-ready and layered.',
    description:
      'Twelve posters built on a single grid and a stubbornly small palette. Each file is layered, CMYK-ready at 300dpi, and sized at 50×70cm with bleed. Use them as prints, covers, or the wall behind your next video call.\n\nIncludes PDF, layered TIFF, and 4000px PNG of each poster.',
    kind: 'ART', priceCents: 3900, seller: 'inesmakes', license: 'PERSONAL',
    tags: ['poster', 'risograph', 'print'], featured: false, fileLabel: 'quiet-grid-posters.zip',
    ratingBase: 4.7, ratingCountBase: 44, salesBase: 129, cover: 4,
  },
  {
    title: 'Lowland — Ambient Sample Library',
    summary: '2.4GB of field recordings, tape loops and slow pads, tagged for your DAW.',
    description:
      'Lowland was recorded across three winters: rain on a tin roof in Galway, a ferry engine at half speed, a church organ played with the power off. Everything is 48kHz/24-bit, key-labelled where it has a key, and organised into pads, textures, loops and one-shots.\n\n- 412 files, 2.4GB\n- WAV + Ableton rack\n- Royalty-free for commercial releases',
    kind: 'AUDIO', priceCents: 7500, seller: 'tobiasreed', license: 'COMMERCIAL',
    tags: ['ambient', 'samples', 'ableton'], featured: true, fileLabel: 'lowland-samples.zip',
    ratingBase: 4.8, ratingCountBase: 73, salesBase: 201, cover: 5,
  },
  {
    title: 'Ledger — Finance Dashboard UI Kit',
    summary: 'A dense, grown-up dashboard kit for fintech products. 42 screens, light and dark.',
    description:
      'Ledger is a dashboard kit for teams who need tables, not hero sections. Forty-two screens covering accounts, transfers, reconciliation, settings and empty states, built on a token system you can retheme in an afternoon.\n\nFigma source with auto-layout, variables, and a documented component library.',
    kind: 'TEMPLATE', priceCents: 11000, seller: 'nadiahaddad', license: 'COMMERCIAL',
    tags: ['figma', 'fintech', 'dashboard'], featured: false, fileLabel: 'ledger-ui-kit.fig',
    ratingBase: 4.6, ratingCountBase: 38, salesBase: 87, cover: 6,
  },
  {
    title: 'Ferro — 420 Line Icons',
    summary: 'A single-weight icon set with a 24px grid, drawn for interfaces that ship.',
    description:
      'Ferro is 420 icons on a strict 24px grid, one weight, round joins, and no cute metaphors. Every icon is available as SVG, React component, and Figma component with a consistent 2px stroke.\n\nIncludes a searchable index page and a guide to extending the set.',
    kind: 'ASSET_PACK', priceCents: 5900, seller: 'inesmakes', license: 'COMMERCIAL',
    tags: ['icons', 'svg', 'figma'], featured: false, fileLabel: 'ferro-icons.zip',
    ratingBase: 4.9, ratingCountBase: 122, salesBase: 358, cover: 7,
  },
  {
    title: 'Harbor — NestJS Auth Blueprint',
    summary: 'Production-shaped JWT auth: refresh rotation, roles, guards, tests.',
    description:
      'Harbor is the auth module I copy into every NestJS project and then improve. JWT access tokens, rotating refresh tokens stored hashed, role and ownership guards, rate limiting, and 38 tests that actually run.\n\nPrisma schema, Docker compose for Postgres and Redis, and a security notes document explaining every decision.',
    kind: 'CODE', priceCents: 9900, seller: 'kenjisato', license: 'EXTENDED',
    tags: ['nestjs', 'auth', 'jwt'], featured: false, fileLabel: 'harbor-auth.zip',
    ratingBase: 4.7, ratingCountBase: 57, salesBase: 194, cover: 8,
  },
  {
    title: 'The Small Studio Handbook',
    summary: 'A 180-page field guide to running a two-person design studio without burning out.',
    description:
      'Everything I wish someone had told me in year one: pricing, contracts, saying no, the calendar, and how to keep a studio small on purpose. Written from eight years of invoices and mistakes.\n\nPDF + EPUB, 180 pages, with templates for proposals, SOWs and a rate card.',
    kind: 'EBOOK', priceCents: 2900, seller: 'nadiahaddad', license: 'PERSONAL',
    tags: ['studio', 'business', 'freelance'], featured: false, fileLabel: 'small-studio-handbook.epub',
    ratingBase: 4.8, ratingCountBase: 89, salesBase: 264, cover: 9,
  },
  {
    title: 'Nightshift — Lo-fi Drum Pack',
    summary: '84 dusty drum loops and one-shots, recorded to tape and back.',
    description:
      'Drums from a borrowed MPC, a broken tape deck, and a room with bad acoustics that turned out to be good. 84 loops at 70–96 BPM, plus 120 one-shots, all trimmed and tagged.\n\n24-bit WAV, royalty-free.',
    kind: 'AUDIO', priceCents: 4500, seller: 'tobiasreed', license: 'COMMERCIAL',
    tags: ['drums', 'lo-fi', 'hiphop'], featured: false, fileLabel: 'nightshift-drums.zip',
    ratingBase: 4.6, ratingCountBase: 31, salesBase: 98, cover: 10,
  },
  {
    title: 'Atlas — 3D Abstract Renders',
    summary: '24 large-format abstract renders for covers, decks, and everything in between.',
    description:
      'Twenty-four renders at 6000px, made in Blender with a consistent lighting setup. Soft bodies, brushed metal, and a lot of patience. Commercial use included.\n\nPNG and EXR, plus the Blender scene file for two of the pieces.',
    kind: 'ART', priceCents: 12000, seller: 'inesmakes', license: 'COMMERCIAL',
    tags: ['3d', 'abstract', 'blender'], featured: false, fileLabel: 'atlas-renders.zip',
    ratingBase: 4.9, ratingCountBase: 26, salesBase: 63, cover: 11,
  },
  {
    title: 'Slate — Documentation Theme',
    summary: 'A calm docs theme for Astro Starlight with search, versioning and a sidebar that behaves.',
    description:
      'Slate is a documentation theme built on Starlight. Full-text search, versioned docs, callouts that do not shout, and a sidebar that remembers where you were.\n\nIncludes the theme source, a content style guide, and deploy configs.',
    kind: 'TEMPLATE', priceCents: 3900, seller: 'nadiahaddad', license: 'COMMERCIAL',
    tags: ['docs', 'astro', 'starlight'], featured: false, fileLabel: 'slate-docs-theme.zip',
    ratingBase: 4.7, ratingCountBase: 42, salesBase: 156, cover: 12,
  },
  {
    title: 'Praxis — Design System Starter',
    summary: 'Tokens, primitives and docs wired together so your design system survives contact.',
    description:
      'Praxis is a design system starter with the boring parts done: tokens in JSON, a Tailwind preset, React primitives with accessible states, Storybook docs, and a change process written down.\n\nBuilt for teams of two to twenty who are tired of rebuilding buttons.',
    kind: 'CODE', priceCents: 14900, seller: 'kenjisato', license: 'EXTENDED',
    tags: ['design-system', 'react', 'tokens'], featured: false, fileLabel: 'praxis-design-system.zip',
    ratingBase: 4.8, ratingCountBase: 19, salesBase: 41, cover: 1,
  },
  {
    title: 'Botanica — Gouache Brush Set',
    summary: '38 hand-made gouache brushes for Procreate, scanned from real paint.',
    description:
      'Thirty-eight brushes built from scans of real gouache on cold-press paper: flat washes, dry edges, and a blender that behaves like a damp brush. For Procreate 5+.\n\nIncludes a short PDF on layering and a colour palette taken from the paint box.',
    kind: 'ASSET_PACK', priceCents: 3500, seller: 'inesmakes', license: 'PERSONAL',
    tags: ['procreate', 'brushes', 'gouache'], featured: false, fileLabel: 'botanica-brushes.zip',
    ratingBase: 4.8, ratingCountBase: 67, salesBase: 233, cover: 2,
  },
  {
    title: 'Grain — 35mm Film Texture Pack',
    summary: 'Forty scanned film textures, dust and halation included, ready to blend.',
    description:
      'Scanned from a fridge full of expired stock: Portra grain, Tri-X push, and the odd roll of film that survived a car boot in Lagos.\n\n- 40 textures at 6000px\n- Negative, positive and halation layers\n- Blend-mode guide for Photoshop and Affinity\n- Royalty-free for client work',
    kind: 'ASSET_PACK', priceCents: 3400, seller: 'ada', license: 'COMMERCIAL',
    tags: ['film', 'grain', 'texture'], featured: true, fileLabel: 'grain-film-pack.zip',
    ratingBase: 4.9, ratingCountBase: 41, salesBase: 168, cover: 6,
  },
  {
    title: 'Ledger — Case Study Kit',
    summary: 'The Figma and Notion kit I use to write product case studies that get read.',
    description:
      'Every case study I ship starts in this file: a narrative outline, a metrics table, and layouts for the three screen sizes a hiring manager actually looks at.\n\n- Notion outline with prompts\n- Figma file with 12 layouts\n- Before/after and metrics blocks\n- Two worked examples',
    kind: 'TEMPLATE', priceCents: 5900, seller: 'ada', license: 'COMMERCIAL',
    tags: ['figma', 'notion', 'portfolio'], featured: false, fileLabel: 'ledger-case-study-kit.zip',
    ratingBase: 4.7, ratingCountBase: 33, salesBase: 96, cover: 9,
  },
];

export const ORDERS = [
  { listing: 0, buyer: 'ada', status: 'RELEASED', days: 24, license: 'COMMERCIAL', review: { rating: 5, body: 'The text cuts are doing real work in a 90-page report right now. Worth every cent.' } },
  { listing: 1, buyer: 'ada', status: 'DELIVERED', days: 2, license: 'COMMERCIAL' },
  { listing: 2, buyer: 'ada', status: 'FUNDS_HELD', days: 1, license: 'EXTENDED' },
  { listing: 3, buyer: 'ada', status: 'DISPUTED', days: 6, license: 'PERSONAL' },
  { listing: 4, buyer: 'ada', status: 'PENDING_PAYMENT', days: 0, license: 'COMMERCIAL' },
  { listing: 6, buyer: 'leopark', status: 'RELEASED', days: 18, license: 'COMMERCIAL', review: { rating: 5, body: 'Replaced three icon packs. The grid discipline is obvious the moment you use it.' } },
  { listing: 7, buyer: 'priyanair', status: 'RELEASED', days: 31, license: 'EXTENDED', review: { rating: 4, body: 'Solid blueprint. I disagree with one guard pattern but the tests make it easy to change.' } },
  { listing: 5, buyer: 'priyanair', status: 'DELIVERED', days: 4, license: 'COMMERCIAL' },
  { listing: 9, buyer: 'leopark', status: 'FUNDS_HELD', days: 3, license: 'COMMERCIAL' },
  { listing: 10, buyer: 'priyanair', status: 'REFUNDED', days: 12, license: 'COMMERCIAL' },
  { listing: 11, buyer: 'leopark', status: 'RELEASED', days: 9, license: 'COMMERCIAL', review: { rating: 5, body: 'Shipped our docs in a weekend. The sidebar alone is worth it.' } },
  { listing: 8, buyer: 'leopark', status: 'RELEASED', days: 40, license: 'PERSONAL', review: { rating: 5, body: 'Read it twice. The rate card template paid for itself in a week.' } },
  { listing: 13, buyer: 'priyanair', status: 'DELIVERED', days: 1, license: 'PERSONAL' },
  { listing: 0, buyer: 'priyanair', status: 'RELEASED', days: 15, license: 'EXTENDED', review: { rating: 5, body: 'Marlow at display size is stunning. The specimen is a nice touch.' } },

  // Ada's own storefront — keeps the seller analytics view populated on the demo login.
  { listing: 14, buyer: 'maravoss', status: 'RELEASED', days: 74, license: 'COMMERCIAL', review: { rating: 5, body: 'The halation layer saved a whole shoot. Grain is real, not a filter.' } },
  { listing: 14, buyer: 'priyanair', status: 'RELEASED', days: 51, license: 'COMMERCIAL', review: { rating: 5, body: 'Used it across a campaign. Renders clean at billboard size.' } },
  { listing: 15, buyer: 'kenjisato', status: 'RELEASED', days: 33, license: 'COMMERCIAL', review: { rating: 4, body: 'Structured my write-up in an afternoon. Notion outline is the real value.' } },
  { listing: 14, buyer: 'leopark', status: 'RELEASED', days: 12, license: 'EXTENDED', review: { rating: 5, body: 'Best grain pack I have bought. The blend guide is genuinely useful.' } },
  { listing: 15, buyer: 'leopark', status: 'RELEASED', days: 4, license: 'COMMERCIAL' },
  { listing: 15, buyer: 'inesmakes', status: 'DELIVERED', days: 2, license: 'COMMERCIAL' },
  { listing: 14, buyer: 'priyanair', status: 'FUNDS_HELD', days: 1, license: 'PERSONAL' },
  { listing: 15, buyer: 'maravoss', status: 'DISPUTED', days: 5, license: 'PERSONAL' },
];
