/**
 * Regenerates the README screenshots.
 *
 *   npm run dev            # in one terminal, all three services
 *   npm run screenshots    # in another
 *
 * Uses your installed Chrome through puppeteer-core, so no browser download.
 * Signs in as the demo buyer, sets a 1440x900 viewport at 2x, and writes
 * deterministic PNGs into docs/screenshots.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const WEB = process.env.WEB_URL || 'http://localhost:5173';
const API = process.env.API_URL || 'http://localhost:4000';
const OUT = path.resolve('docs/screenshots');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env.PROGRAMFILES}\\Microsoft\\Edge\\Application\\msedge.exe`,
  `${process.env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const DEMO = { email: 'ada@vellum.market', password: 'password123' };

/** Viewport is 1440x900 at 2x, so images stay sharp on retina displays. */
const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

async function signInToken() {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(DEMO),
  });
  if (!res.ok) throw new Error(`login failed: ${res.status}`);
  const { token } = await res.json();
  return token;
}

/** A delivered order makes the escrow timeline the most interesting. */
async function pickOrder(token, wanted = ['DISPUTED', 'DELIVERED', 'RELEASED']) {
  const res = await fetch(`${API}/api/orders?role=buyer`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`orders failed: ${res.status}`);
  const orders = await res.json();
  for (const status of wanted) {
    const hit = orders.find((o) => o.status === status);
    if (hit) return hit;
  }
  return orders[0];
}

async function findChrome() {
  const { existsSync } = await import('node:fs');
  const found = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');
  return found;
}

const shots = [
  { file: '01-home.png', url: '/', settle: 2400 },
  { file: '02-market.png', url: '/market', settle: 1600 },
  { file: '03-listing.png', url: '/work/marlow-editorial-typeface-1000', settle: 1600 },
  { file: '04-dashboard.png', url: '/dashboard', settle: 1800 },
  { file: '05-order-escrow.png', url: null, settle: 1800 },
  { file: '06-analytics.png', url: '/analytics', settle: 2200 },
  { file: '07-escrow.png', url: '/escrow', settle: 1600 },
];

async function main() {
  await mkdir(OUT, { recursive: true });

  const token = await signInToken();
  const order = await pickOrder(token);
  const executablePath = await findChrome();

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'],
    defaultViewport: VIEWPORT,
  });

  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(30_000);

    // Seed the session before the app boots, so no login form flashes into a shot.
    await page.goto(`${WEB}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((t) => localStorage.setItem('vellum_token', t), token);

    for (const shot of shots) {
      const target = shot.url ?? `/orders/${order.id}`;
      await page.goto(`${WEB}${target}`, { waitUntil: 'networkidle2' });
      await page.evaluate(() => document.fonts.ready);
      await new Promise((r) => setTimeout(r, shot.settle));

      // Kill the caret and hover states that a static capture should not show.
      await page.mouse.move(0, 0);

      const file = path.join(OUT, shot.file);
      await page.screenshot({ path: file, fullPage: false });
      console.log(`saved ${shot.file}  <-  ${target}`);
    }

    console.log(`\n${shots.length} screenshots written to docs/screenshots`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
