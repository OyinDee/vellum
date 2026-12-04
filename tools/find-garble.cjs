const fs = require('fs');
const path = require('path');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.git') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css|html|md|json|prisma)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = [...walk('apps'), ...walk('packages'), ...walk('services'), 'README.md'];
let total = 0;
for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8');
  if (!raw.includes('\uFFFD')) continue;
  const lines = raw.split('\n');
  lines.forEach((l, i) => {
    if (l.includes('\uFFFD')) {
      total++;
      console.log(`${f}:${i + 1}: ${l.trim().slice(0, 100)}`);
    }
  });
}
console.log('lines with U+FFFD:', total);
