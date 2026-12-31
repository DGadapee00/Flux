/**
 * Captures the hub's lab pictures into site/public/plates/. Run it when a lab in `src/plates.js`
 * changes its look:
 *   npm run build && npm run preview -w @flux/site
 *   node site/scripts/plates.mjs [subject ...]
 * Each picture is the lab's scene with the panels hidden, cropped square and faded into black.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { PLATES, plateHref } from '../src/plates.js';

/** Playwright is not a dependency of this repo. Install it globally, or set NODE_PATH. */
const { chromium } = createRequire(import.meta.url)('playwright');

const base = process.env.HUB_URL || 'http://127.0.0.1:4173/';
const out = path.resolve(import.meta.dirname, '../public/plates');
/** The square to keep, in the capture's pixels (1200×900 at 1.5). It may reach past the edge. */
const CROP = {
  physics: [275, 0, 1350],
  astronomy: [275, -150, 1340],
  math: [373, 94, 1182],
  mechanics: [133, -308, 1718],
  thermal: [410, 205, 1022],
  projects: [0, 0, 1000],
  circuits: [490, -110, 900],
};
/** The lab's second plot starts here. Everything below it is left out. */
const FLOOR = { circuits: 656 };
const SIZE = 1100;

/** Runs in the page: crop, drop the panel tint to the page's black, and fade the edges. */
async function frame({ png, box: [x, y, side], size, tint, floor }) {
  const img = new Image();
  img.src = png;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const black = '#0b0c0e';
  g.fillStyle = black;
  g.fillRect(0, 0, size, size);
  const k = size / side;
  g.drawImage(img, -x * k, -y * k, img.width * k, img.height * k);
  if (floor) g.fillRect(0, (floor - y) * k, size, size);
  if (tint) {
    const d = g.getImageData(0, 0, size, size);
    for (let i = 0; i < d.data.length; i += 4) {
      if (Math.max(d.data[i], d.data[i + 1], d.data[i + 2]) < tint) d.data.set([11, 12, 14], i);
    }
    g.putImageData(d, 0, 0);
  }
  for (const [x0, y0, x1, y1] of [[0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]]) {
    const e = 0.1;
    const s = [x0, y0, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e].map((v) => v * size);
    const fade = g.createLinearGradient(...s);
    fade.addColorStop(0, black);
    fade.addColorStop(0.3, black);
    fade.addColorStop(1, 'rgba(11, 12, 14, 0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, size, size);
  }
  return c.toDataURL('image/jpeg', 0.84);
}

const only = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(out, { recursive: true });
await Promise.all(Object.entries(PLATES).filter(([id]) => !only.length || only.includes(id)).map(async ([id, plate]) => {
  const stats = id === 'stats';
  const joint = id === 'projects';
  const page = await browser.newPage({ viewport: stats ? { width: 1000, height: 1000 } : { width: 1200, height: 900 }, deviceScaleFactor: 1.5, colorScheme: 'dark', reducedMotion: joint ? 'reduce' : null });
  await page.goto(new URL(plateHref(plate), base).href);
  await page.waitForTimeout(5000);
  await page.evaluate(() => document.querySelector('#btn-explore')?.click());
  await page.waitForTimeout(1500);
  if (!stats) await page.addStyleTag({ content: '.hud, .hud *, #notes-grip { visibility: hidden !important; transition: none !important; } .label-layer, .label-layer * { visibility: visible !important; }' });
  if (joint) {
    await page.addStyleTag({ content: '.hero canvas { position: fixed; z-index: 9; inset: 0; width: 667px !important; height: 667px !important; background: #0b0c0e; } .tags { display: none; }' });
    await page.locator('#apart').fill('0.55');
    await page.waitForTimeout(1500);
  }
  const area = stats ? await page.locator('main svg, main canvas').first().boundingBox() : null;
  const png = `data:image/png;base64,${(await page.screenshot(area ? { clip: area } : {})).toString('base64')}`;
  const box = area ? [-0.06 * area.width * 1.5, (area.height - area.width) * 0.75 - 0.06 * area.width * 1.5, area.width * 1.5 * 1.12] : CROP[id];
  const jpg = await page.evaluate(frame, { png, box, size: SIZE, tint: stats || id === 'circuits' || id === 'astronomy' ? 34 : 0, floor: FLOOR[id] });
  fs.writeFileSync(path.join(out, `${id}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
  console.log(id, page.url());
  await page.close();
}));
await browser.close();
