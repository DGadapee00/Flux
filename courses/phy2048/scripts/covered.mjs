/** Opens every lab at 1280×800, runs through its scenarios, and fails when a label sits under a panel, two labels touch,
 * raw TeX or computer notation shows, or a formula is clipped. Needs a server: node scripts/covered.mjs http://127.0.0.1:5180 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const { UNITS } = await import('../src/catalog.js');
const base = process.argv[2] || 'http://127.0.0.1:5180';
const b = await chromium.launch(); const jobs = UNITS.flatMap((u) => u.labs.map((l) => [u.id, l])); const out = [];
await Promise.all([0,1,2,3].map(async () => { const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  for (let j; (j = jobs.shift());) { await p.goto('about:blank'); await p.goto(`${base}/#/phy2048/${j[0]}/${j[1]}`); await p.waitForTimeout(1700);
    const n = await p.evaluate(() => document.querySelector('#controls select#scenario, #scenario')?.options.length || 0);
    const bad = { cover: 0, touch: 0, exp: 0, tex: 0, n, clip: 0, ex: '' };
    for (let i = 0; i < Math.max(1, n); i++) {
      if (n) await p.evaluate((i) => { const s = document.querySelector('#scenario'); s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); }, i);
      // A scene fades its labels in and out as they move, so give it time to settle. One marked off is on its way out.
      await p.waitForTimeout(await p.evaluate(() => document.body.classList.contains('scene-lab')) ? 900 : 60);
      const r = await p.evaluate(() => {
        const vis = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.1 && q.width > 1 && q.height > 1; };
        const labs = [...document.querySelectorAll('#label-layer > div')].filter((e) => !e.closest('#controls, #brand, .brand, #eq-panel, #readout, #problems, #notes') && vis(e) && e.dataset.on !== '' && e.textContent.trim());
        const box = labs.map((e) => [e.textContent.trim().slice(0, 18), e.getBoundingClientRect()]);
        const panels = ['#brand', '#eq-panel', '#controls', '#toggles'].map((s) => document.querySelector(s)).filter(Boolean).map((e) => e.getBoundingClientRect());
        const hit = (a, c, m = 0) => a.left < c.right - m && c.left < a.right - m && a.top < c.bottom - m && c.top < a.bottom - m;
        const cov = box.filter(([, q]) => panels.some((c) => hit(q, c, 3))).map((x) => x[0]);
        const t = []; for (let a = 0; a < box.length; a++) for (let c = a + 1; c < box.length; c++) if (hit(box[a][1], box[c][1], 3)) t.push(box[a][0] + '×' + box[c][0]);
        const txt = document.querySelector('#eq-panel')?.innerText || '';
        const clip = [...document.querySelectorAll('#eq-panel .katex')].filter((e) => e.getBoundingClientRect().right > document.querySelector('#eq-panel').getBoundingClientRect().right).length;
        return { nl: box.length, cov, t, exp: (txt.match(/\d(\.\d+)?\s?e-?\s?−?\d+/g) || []).slice(0, 2), tex: /\\[a-z]+/.test(txt), clip };
      });
      if (r.cov.length) { bad.cover++; bad.ex ||= 'under: ' + r.cov.join('|'); } if (r.t.length) { bad.touch++; bad.ex ||= r.t[0]; } if (r.exp.length) bad.exp++; if (r.tex) bad.tex++; if (r.clip) bad.clip++; bad.nl = r.nl;
    }
    out.push([j.join('/'), bad]); } }));
await b.close();
const bad = out.filter(([, v]) => v.cover || v.touch || v.exp || v.tex || v.clip);
for (const [k, v] of bad) console.log(k.padEnd(28), `under a panel ${v.cover}, touching ${v.touch}, notation ${v.exp + v.tex}, clipped ${v.clip} of ${v.n} scenarios. ${v.ex}`);
console.log(`covered: ${out.length} labs, ${bad.length} with a label that cannot be read`);
process.exitCode = bad.length ? 1 : 0;
