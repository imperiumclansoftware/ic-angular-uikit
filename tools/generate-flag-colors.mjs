// Génère projects/ic-angular-uikit/src/lib/theme-builder/flag-colors.ts : couleurs principales de chaque drapeau
// (flag-icons, MIT) avec leur part de surface, mesurées en rendant le SVG dans Chromium puis en comptant les pixels.
// Usage (outil de développement, ponctuel) : PLAYWRIGHT_CORE=/chemin/playwright-core/index.mjs node tools/generate-flag-colors.mjs
import http from 'node:http';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const flagsDir = join(root, 'node_modules/flag-icons/flags/4x3');
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
const codes = JSON.parse(readFileSync(join(root, 'node_modules/flag-icons/country.json'), 'utf8'))
  .filter((c) => c.iso || c.code === 'xk')
  .map((c) => c.code);

const server = http
  .createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end('<!doctype html><canvas id="c" width="160" height="120"></canvas>');
    }
    const name = (req.url ?? '').replace(/^\/flags\//, '');
    if (!/^[a-z-]+\.svg$/.test(name) || !readdirSync(flagsDir).includes(name)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': 'image/svg+xml' });
    res.end(readFileSync(join(flagsDir, name)));
  })
  .listen(0);
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/`);

const result = {};
for (const code of codes) {
  result[code.toUpperCase()] = await page.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, 160, 120);
    ctx.drawImage(img, 0, 0, 160, 120);
    const { data } = ctx.getImageData(0, 0, 160, 120);
    // Regroupement des pixels proches (les bords anticrénelés rejoignent la couleur la plus proche).
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      const key = (data[i] >> 3) * 1024 + (data[i + 1] >> 3) * 32 + (data[i + 2] >> 3);
      const b = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
      b.r += data[i];
      b.g += data[i + 1];
      b.b += data[i + 2];
      b.n++;
      buckets.set(key, b);
    }
    const total = [...buckets.values()].reduce((s, b) => s + b.n, 0);
    const clusters = [];
    for (const b of [...buckets.values()].sort((x, y) => y.n - x.n)) {
      const c = { r: b.r / b.n, g: b.g / b.n, b: b.b / b.n };
      const near = clusters.find((k) => Math.hypot(k.r - c.r, k.g - c.g, k.b - c.b) < 56);
      if (near) {
        near.n += b.n;
      } else clusters.push({ ...c, n: b.n });
    }
    const hex = (v) => Math.round(v).toString(16).padStart(2, '0');
    return clusters
      .filter((k) => k.n / total >= 0.025)
      .slice(0, 5)
      .map((k) => [`#${hex(k.r)}${hex(k.g)}${hex(k.b)}`, Math.round((k.n / total) * 100)]);
  }, `/flags/${code}.svg`);
}
await browser.close();
server.close();

const lines = Object.entries(result)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([code, colors]) => `  ${code}: [${colors.map(([h, p]) => `['${h}', ${p}]`).join(', ')}],`);
writeFileSync(
  join(root, 'projects/ic-angular-uikit/src/lib/theme-builder/flag-colors.ts'),
  `// Généré par tools/generate-flag-colors.mjs depuis flag-icons (MIT, https://github.com/lipis/flag-icons) :
// couleurs principales de chaque drapeau et part de surface (%), mesurées sur le rendu du SVG 4:3.

/** Couleurs d'un drapeau : \`[couleur, part en %]\`, de la plus étendue à la moins étendue. */
export type UiFlagColors = readonly (readonly [string, number])[];

/** Couleurs des drapeaux par code ISO 3166-1 alpha-2. */
export const UI_FLAG_COLORS: Readonly<Record<string, UiFlagColors>> = {
${lines.join('\n')}
};
`,
);
console.log(`${lines.length} drapeaux`);
