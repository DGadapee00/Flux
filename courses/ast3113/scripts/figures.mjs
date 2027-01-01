#!/usr/bin/env node
/**
 * Draws the figures in the notes, from the same numbers as the labs, into the `<!-- fig:name -->` places.
 *   node scripts/figures.mjs
 */
import fs from 'node:fs';
import { EARTH, MARS, TAU, crossing, place, transfer, where } from '@flux/subjects/physics/planets/orbits.js';

const f1 = (x) => Number(x.toFixed(1));
const T = 'var(--text)';
const MUTED = 'var(--text-muted)';
const [BLUE, GOLD, RED, TEAL, GREEN] = ['blue', 'gold', 'red', 'teal', 'green'].map((c) => `var(--${c})`);
const PINK = '#d147bd';
const line = (pts, c = T, w = 1.6, dash = '', fill = 'none') => `<polyline points="${pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const dot = (x, y, r, c = T) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}"/>`;
const ring = (x, y, r, c = MUTED, dash = '3 4', w = 1.2) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const text = (x, y, s, c = MUTED, a = 'middle') => `<text x="${f1(x)}" y="${f1(y)}" fill="${c}" text-anchor="${a}" paint-order="stroke" stroke="#0e0f12" stroke-width="3">${s}</text>`;
const arrow = (x0, y0, x1, y1, c = T, w = 1.8) => { const L = Math.hypot(x1 - x0, y1 - y0); const [u, v] = [(x1 - x0) / L, (y1 - y0) / L]; return line([[x0, y0], [x1 - 6 * u, y1 - 6 * v]], c, w) + `<polygon points="${f1(x1)},${f1(y1)} ${f1(x1 - 8 * u - 3.6 * v)},${f1(y1 - 8 * v + 3.6 * u)} ${f1(x1 - 8 * u + 3.6 * v)},${f1(y1 - 8 * v - 3.6 * u)}" fill="${c}"/>`; };
const svg = (w, h, label, body, caption) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg><figcaption>${caption}</figcaption>`;
const arc = (cx, cy, r, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; });

export const FIGURES = {
  sight() {
    const k = 78; const [cx, cy] = [180, 138];
    const at = ([x, y]) => [cx + k * x, cy - k * y];
    const day = 300;
    const mars = where(MARS, day);
    const places = [where(EARTH, day), where(EARTH, day + 686.98)];
    const orbit = Array.from({ length: 91 }, (_, i) => at(where(MARS, (i * 686.98) / 90)));
    const [a, b, m] = [...places, crossing(places[0], [mars[0] - places[0][0], mars[1] - places[0][1]], places[1], [mars[0] - places[1][0], mars[1] - places[1][1]])].map(at);
    return svg(360, 276, 'Earth at two places, 687 days apart, with a line of sight from each. The lines cross at Mars.', ring(cx, cy, k, BLUE) + line(orbit, MUTED, 1.2, '3 4') + line([a, m], TEAL) + line([b, m], GOLD) + dot(cx, cy, 7, GOLD) + text(cx, cy + 22, 'Sun') + dot(...a, 5, BLUE) + dot(...b, 5, BLUE) + dot(...m, 6, RED) + text(a[0], a[1] - 11, 'Earth, 1st night', BLUE) + text(b[0], b[1] + 20, 'Earth, 687 days later', BLUE) + text(m[0] + 10, m[1] - 10, 'Mars', RED), 'Mars is back at the same point. Earth is not. The two lines of sight cross at Mars.');
  },
  ellipse() {
    const a = 118; const e = 0.5; const [cx, cy] = [180, 110]; const b = a * Math.sqrt(1 - e * e); const sun = cx + a * e;
    return svg(360, 248, 'An ellipse with the Sun at one focus, its semi-major axis a, its closest distance and its farthest distance', line(Array.from({ length: 121 }, (_, i) => [cx + a * Math.cos((TAU * i) / 120), cy - b * Math.sin((TAU * i) / 120)]), T, 1.8) + line([[cx - a, cy], [cx + a, cy]], MUTED, 1, '3 3') + dot(sun, cy, 7, GOLD) + text(sun, cy - 14, 'Sun') + dot(cx, cy, 2.5, MUTED) + text(cx - 4, cy + 18, 'middle') + line([[cx - a, cy + b + 12], [cx, cy + b + 12]], BLUE) + text(cx - a / 2, cy + b + 2 + 26, 'a', BLUE) + line([[cx, cy + b + 12], [sun, cy + b + 12]], RED) + text(cx + (a * e) / 2, cy + b + 28, 'ae', RED) + text((sun + cx + a) / 2 + 2, cy + 20, 'a(1 − e)', TEAL) + text(cx - a * 0.55, cy - 10, 'a(1 + e) from the Sun', TEAL), 'Half the long axis is a. The Sun is ae from the middle. This one has e = 0.5. Mars’s e is 0.09, and the eye would call it a circle.');
  },
  trip() {
    const k = 76; const [cx, cy] = [180, 128]; const t = transfer({ r2: 1.5237 }); const p = (2 * 1.5237) / 2.5237;
    const pts = Array.from({ length: 61 }, (_, i) => { const th = (i * Math.PI) / 60; const r = p / (1 + t.e * Math.cos(th)); return [cx + k * r * Math.cos(th), cy - k * r * Math.sin(th)]; });
    const g = (t.lead * Math.PI) / 180; const R = 1.5237 * k;
    return svg(360, 262, 'Half an ellipse from Earth’s orbit to Mars’s orbit, with Mars 44 degrees ahead at launch', ring(cx, cy, k, BLUE) + ring(cx, cy, R, RED) + line(pts, T, 2.2) + dot(cx, cy, 7, GOLD) + dot(cx + k, cy, 5, BLUE) + text(cx + k + 9, cy + 18, 'leave Earth', BLUE, 'start').replace('start', 'middle') + dot(cx - R, cy, 6, RED) + text(cx - R + 12, cy + 20, 'arrive, day 259', RED, 'start') + ring(cx + R * Math.cos(g), cy - R * Math.sin(g), 6, RED, '') + text(cx + R * Math.cos(g) + 8, cy - R * Math.sin(g) - 10, 'Mars at launch', RED) + line(arc(cx, cy, 34, 0, g, 12), MUTED, 1.2) + line([[cx, cy], [cx + R * Math.cos(g), cy - R * Math.sin(g)]], MUTED, 1, '2 3') + text(cx + 48, cy - 12, '44°'), 'The ship coasts half way round. Mars must start 44° ahead, so that both arrive together.');
  },
};

const dir = new URL('../src/notes/content/', import.meta.url);
let drawn = 0;
for (const file of fs.readdirSync(dir)) {
  const url = new URL(file, dir);
  const html = fs.readFileSync(url, 'utf8').replace(/<!-- fig:(\w+) -->[\s\S]*?<!-- \/fig -->/g, (all, name) => { if (!FIGURES[name]) throw new Error(`no figure called ${name}`); drawn++; return `<!-- fig:${name} -->${FIGURES[name]()}<!-- /fig -->`; });
  fs.writeFileSync(url, html);
}
console.log(`figures: ${drawn} drawn`);
