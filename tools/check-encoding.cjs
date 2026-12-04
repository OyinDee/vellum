const fs = require('fs');
const files = [
  'apps/api/prisma/seed-data.ts',
  'apps/web/index.html',
  'README.md',
];
for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8');
  const bad = [...raw].filter((ch) => ch.charCodeAt(0) > 127);
  const counts = {};
  for (const ch of bad) counts[ch] = (counts[ch] || 0) + 1;
  console.log(f, JSON.stringify(counts));
  const lines = raw.split('\n');
  lines.forEach((l, i) => {
    if ([...l].some((ch) => ch.charCodeAt(0) > 127)) {
      if (i < 6) console.log('  ', i + 1, JSON.stringify(l.slice(0, 90)));
    }
  });
}
