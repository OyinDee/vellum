/**
 * Vellum cover art generator.
 *
 * Produces 12 deterministic, layered abstracts — gradient fields, blurred
 * blooms, halftone dots, arcs and a type glyph — so every listing has a
 * distinct poster without any network dependency.
 *
 *   node tools/generate-covers.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../apps/web/public/covers');
mkdirSync(outDir, { recursive: true });

const W = 1200;
const H = 900;

// Poster palettes: [field, bloom A, bloom B, ink]. High-chroma but printable.
const PALETTES = [
  ['#1B1AE0', '#7C5CFF', '#FF4D6D', '#0B0B2E'],
  ['#FF5A3C', '#FFB020', '#FF2E7E', '#2A0A0A'],
  ['#009E73', '#5FE0B0', '#1B1AE0', '#052A22'],
  ['#141414', '#FFB020', '#FF4D6D', '#F7F3EA'],
  ['#E8D9FF', '#7C5CFF', '#1B1AE0', '#180A3A'],
  ['#FFE08A', '#FF5A3C', '#FF4D6D', '#2A0A0A'],
  ['#0B0B2E', '#3D3BFF', '#00E0B0', '#EAF6FF'],
  ['#F7F3EA', '#FF4D6D', '#1B1AE0', '#141414'],
  ['#C7F0DE', '#009E73', '#0B0B2E', '#04241C'],
  ['#2A0A0A', '#FF2E7E', '#FFB020', '#FFF1E6'],
  ['#EAF6FF', '#2B7FFF', '#7C5CFF', '#06163A'],
  ['#111111', '#00E0B0', '#FFB020', '#F7F3EA'],
];

const GLYPHS = ['A', 'V', 'M', 'K', 'R', 'T', 'N', 'S', 'B', 'E', 'P', 'G'];

function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** A soft mesh gradient of four radial blooms over a base field. */
function mesh(base, a, b, rand) {
  const blobs = Array.from({ length: 4 }, (_, i) => {
    const cx = Math.round(rand() * W);
    const cy = Math.round(rand() * H);
    const r = Math.round(180 + rand() * 420);
    const color = i % 2 === 0 ? a : b;
    const op = 0.45 + rand() * 0.35;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op.toFixed(2)}" filter="url(#soft)"/>`;
  }).join('');
  return `<rect width="${W}" height="${H}" fill="${base}"/>${blobs}`;
}

function halftone(rand, color) {
  const step = 26 + Math.round(rand() * 10);
  let dots = '';
  for (let y = 0; y < H + step; y += step) {
    for (let x = 0; x < W + step; x += step) {
      const t = (x / W) * 0.8 + (y / H) * 0.2;
      const r = Math.max(0, 3.4 * Math.sin((t + rand() * 0.15) * Math.PI));
      if (r > 0.4) dots += `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}"/>`;
    }
  }
  return `<g fill="${color}" opacity="0.28">${dots}</g>`;
}

function arc(cx, cy, r, stroke, width, rotate) {
  const sweep = 210;
  const start = (rotate * Math.PI) / 180;
  const end = start + (sweep * Math.PI) / 180;
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 1 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="0.9"/>`;
}

function cover(n) {
  const rand = rng(n * 37 + 11);
  const [base, bloomA, bloomB, ink] = PALETTES[(n - 1) % PALETTES.length];
  const glyph = GLYPHS[(n - 1) % GLYPHS.length];
  const variant = (n - 1) % 4;

  const cx = 300 + rand() * 600;
  const cy = 260 + rand() * 380;

  const shapes =
    variant === 0
      ? `${arc(cx, cy, 250, ink, 74, 12)}${arc(cx + 40, cy + 30, 150, base, 40, 200)}`
      : variant === 1
        ? `<rect x="${cx - 300}" y="${cy - 220}" width="560" height="460" fill="${ink}" opacity="0.92" transform="rotate(-8 ${cx} ${cy})"/>
           <circle cx="${cx + 120}" cy="${cy + 40}" r="130" fill="${bloomA}" opacity="0.95"/>`
        : variant === 2
          ? `${Array.from({ length: 7 }, (_, i) => {
              const w = 60 + i * 12;
              return `<rect x="${120 + i * 130}" y="${H - 180 - w * 2.2}" width="${w}" height="${w * 2.2}" fill="${i % 2 ? ink : bloomA}" opacity="${(0.85 - i * 0.06).toFixed(2)}"/>`;
            }).join('')}`
          : `<circle cx="${cx}" cy="${cy}" r="240" fill="none" stroke="${ink}" stroke-width="3" opacity="0.55"/>
             <circle cx="${cx}" cy="${cy}" r="160" fill="${bloomB}" opacity="0.9"/>
             <circle cx="${cx}" cy="${cy}" r="52" fill="${base}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
  <defs>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="90"/>
    </filter>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${base}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${base}" stop-opacity="0.55"/>
    </linearGradient>
  </defs>

  ${mesh(base, bloomA, bloomB, rand)}
  ${halftone(rand, ink)}
  ${shapes}

  <text x="64" y="${H - 70}" font-family="Georgia, 'Times New Roman', serif" font-size="300" fill="${ink}" opacity="0.92">${glyph}</text>
  <text x="70" y="86" font-family="'Courier New', monospace" font-size="22" letter-spacing="6" fill="${ink}" opacity="0.7">VELLUM / ${String(n).padStart(2, '0')}</text>
  <rect width="${W}" height="${H}" fill="url(#fade)"/>
  <rect width="${W}" height="${H}" fill="#000" opacity="0.06" filter="url(#grain)"/>
</svg>`;
}

for (let n = 1; n <= 12; n++) {
  writeFileSync(resolve(outDir, `${n}.svg`), cover(n));
}

console.log(`Wrote 12 covers to ${outDir}`);
