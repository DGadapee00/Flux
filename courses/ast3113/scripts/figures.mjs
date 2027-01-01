#!/usr/bin/env node
/**
 * Draws the figures in the notes, from the same numbers as the labs, into the `<!-- fig:name -->` places.
 *   node scripts/figures.mjs
 */
import fs from 'node:fs';
import { EARTH, MARS, TAU, crossing, place, transfer, where } from '@flux/subjects/physics/planets/orbits.js';

import { hidden } from '@flux/subjects/physics/planets/others.js';
import { pass } from '@flux/subjects/physics/planets/making.js';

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
  tide() {
    const [cx, cy, r] = [150, 76, 40];
    return svg(360, 166, 'Arrows show the Moon pulling the near side of Earth hardest and the far side least, and the bulges that result', `<ellipse cx="${cx}" cy="${cy}" rx="${r + 13}" ry="${r - 4}" fill="none" stroke="${BLUE}" stroke-width="1.8"/>` + dot(cx, cy, r - 8, '#3b5f86') + arrow(cx - r - 20 - 2, cy, cx - r + 0, cy, RED, 2.4) + arrow(cx - 14, cy, cx + 18, cy, RED, 2.4) + arrow(cx + r - 4, cy, cx + r + 42, cy, RED, 2.4) + dot(326, cy, 11, MUTED) + text(326, cy + 28, 'Moon') + text(cx, cy + 60, 'water', BLUE) + text(cx - 86, cy - 44, 'least', RED) + text(cx, cy - 50, 'middling', RED) + text(cx + 78, cy - 24, 'most', RED), 'The red arrows are the Moon’s pull on the far side, the middle and the near side. Take away the middle one, and what is left points outward on both sides.');
  },
  hill() {
    const cy = 78;
    return svg(360, 160, 'A planet with its Hill sphere, a safe orbit at a quarter of it, and the balance points toward and away from the Sun', dot(-4, cy, 30, GOLD) + text(20, cy + 52, 'Sun', MUTED) + ring(214, cy, 60, BLUE, '4 4', 1.6) + ring(214, cy, 30, MUTED, '2 4') + ring(214, cy, 15.4, GREEN, '', 1.6) + dot(214, cy, 6, '#58a0dd') + dot(229.4, cy, 3, T) + dot(154, cy, 3, RED) + dot(274, cy, 3, RED) + text(124, cy - 10, 'balance', RED) + text(304, cy - 10, 'balance', RED) + text(214, cy - 66, 'Hill radius, 1.5 million km', BLUE) + text(314, cy + 66, 'Moon’s orbit', GREEN) + line([[278, cy + 58], [227, cy + 10]], GREEN, 1), 'Earth’s Hill sphere, to scale with the Moon’s orbit. The thin dotted circle is half the Hill radius, about where orbits stop being safe. The Sun is not to scale.');
  },
  layers() {
    const y = 92;
    const bowl = (x, r, h = y) => `<path d="M ${x - r - 5} ${h - 1} Q ${x - r} ${h - 7} ${x - r + 2} ${h} Q ${x} ${h + r * 0.9} ${x + r - 2} ${h} Q ${x + r} ${h - 7} ${x + r + 5} ${h - 1}" fill="#0e0f12" stroke="${MUTED}" stroke-width="1.6"/>`;
    return svg(360, 168, 'A cut through the ground: old hills with many craters on the left, and a lava plain with one crater that has buried older craters on the right', `<rect x="6" y="${y}" width="170" height="52" fill="#4d4842"/><rect x="176" y="${y + 22}" width="178" height="30" fill="#4d4842"/><rect x="176" y="${y}" width="178" height="24" fill="#8c4a35"/>` + [[28, 11], [62, 15], [96, 8], [122, 12], [156, 9]].map(([x, r]) => bowl(x, r)).join('') + [[206, 11], [250, 13], [322, 10]].map(([x, r]) => `<path d="M ${x - r} ${y + 23} Q ${x} ${y + 23 + r * 1.5} ${x + r} ${y + 23}" fill="#8c4a35"/>`).join('') + bowl(284, 9) + text(90, y - 28, 'old hills', T) + text(266, y - 28, 'lava plain', T) + text(266, y + 70, 'older craters, buried', MUTED) + line([[250, y + 58], [250, y + 38]], MUTED, 1), 'Lava covers the craters that were there before. The new floor starts again from none.');
  },
  isochron() {
    const [x0, y0, w] = [64, 142, 220];
    const row = (rise, color, r = 4) => [0.12, 0.4, 0.7, 1].map((u) => dot(x0 + u * w, y0 - 26 - u * rise, r, color)).join('');
    return svg(360, 186, 'Two lines on a graph of strontium against rubidium: flat when the rock is new, tilted when it is old', arrow(x0, y0, x0 + w + 30, y0, MUTED, 1.4) + arrow(x0, y0, x0, 14, MUTED, 1.4) + line([[x0, y0 - 26], [x0 + w + 12, y0 - 26]], BLUE, 1.6, '4 4') + line([[x0, y0 - 26], [x0 + w + 12, y0 - 26 - 78 * (1 + 12 / w)]], GOLD, 2) + row(0, BLUE) + row(78, GOLD) + [0.4, 0.7, 1].map((u) => arrow(x0 + u * w, y0 - 32, x0 + u * w, y0 - 26 - u * 78 + 7, PINK, 1.4)).join('') + text(x0 + w / 2, y0 + 22, 'rubidium-87 ÷ strontium-86', MUTED) + text(x0 + 96, 24, 'strontium-87 ÷ strontium-86', MUTED) + text(322, y0 - 24, 'new', BLUE) + text(322, y0 - 106, 'old', GOLD), 'Each mineral gains strontium-87 in step with its rubidium. So the flat line of the new rock tilts, and stays straight.');
  },
  shadow() {
    const [cx, cy, R, Rc] = [172, 118, 92, 50];
    const at = (deg, r = R) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
    const curve = (deg, dip, color, dash = '') => [1, -1].map((s) => { const [x, y] = at(s * deg); const [a, b] = at((s * deg) / 2, dip); return `<path d="M ${cx} ${cy - R} Q ${a} ${b} ${x} ${y}" fill="none" stroke="${color}" stroke-width="1.7" stroke-dasharray="${dash}"/>`; }).join('');
    const arc2 = (a, b) => { const [x0, y0] = at(a, R + 5); const [x1, y1] = at(b, R + 5); return `<path d="M ${x0} ${y0} A ${R + 5} ${R + 5} 0 0 ${b > a ? 1 : 0} ${x1} ${y1}" fill="none" stroke="${RED}" stroke-width="5"/>`; };
    return svg(360, 236, 'A globe with waves spreading from a quake at the top; rays that miss the core reach 104 degrees, rays through the core land beyond 140 degrees, and a shadow lies between', `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#3a332e"/><circle cx="${cx}" cy="${cy}" r="${Rc}" fill="#a8592c"/>` + curve(60, 66, BLUE) + curve(104, 36, BLUE) + [1, -1].map((s) => line([at(0), at(s * 24, Rc), at(s * 152, Rc), at(s * 168)], BLUE, 1.7)).join('') + arc2(104, 140) + arc2(-104, -140) + dot(cx, cy - R, 5, GOLD) + text(cx, 14, 'quake', GOLD) + text(cx, cy + 6, 'liquid core', T) + text(316, cy + 72, 'shadow', RED) + text(308, cy - 52, 'P waves', BLUE), 'P waves from a quake, drawn by hand. They bend at the core, so no direct ones land between 104° and 140°.');
  },
  lid() {
    const ball = (x, r, hot) => dot(x, 84, r, '#5a4a44') + (hot ? dot(x, 84, hot, '#e8722f') : '');
    return svg(360, 176, 'Three balls of the same age: a small one cold all through, a middle one with a small hot centre, and a large one hot under a thin lid', ball(40, 14, 0) + ball(128, 38, 15) + ball(270, 70, 56) + text(40, 118, 'asteroid', MUTED) + text(128, 142, 'Moon', MUTED) + text(270, 170, 'Earth', MUTED), 'All three are equally old. The lid is about as thick in each, so the small one is all lid. Not to scale.');
  },
  blanket() {
    const g = 150;
    return svg(360, 196, 'Sunlight of one unit reaches the ground; the ground sends up two units of infrared; a layer of gas takes both and sends one unit up and one down', `<rect x="10" y="${g}" width="340" height="16" fill="#5d6e4c"/><rect x="10" y="66" width="340" height="24" fill="#b98a52" opacity="0.55"/>` + arrow(60, 18, 60, g - 3, GOLD, 3) + arrow(160, g - 3, 160, 93, RED, 5) + arrow(236, 92, 236, g - 3, RED, 3) + arrow(292, 64, 292, 18, RED, 3) + text(60, 12, 'sunlight 1', GOLD) + text(160, 82, 'gas', T) + text(292, 12, 'infrared 1', RED) + text(128, 124, '2', RED) + text(256, 124, '1', RED) + text(180, 186, 'ground: takes in 1 + 1, gives off 2', T), 'One full blanket. What goes out at the top must equal the sunlight that comes in.');
  },
  storm() {
    const c = (cx, sgn) => { let d = ''; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.3; const pts = [[66, 0], [44, 0.34], [24, 1.15]].map(([r, t]) => [cx + r * Math.cos(a - sgn * t), 84 + r * Math.sin(a - sgn * t)]); const [[x0, y0], [xm, ym], [x1, y1]] = pts; d += `<path d="M ${x0} ${y0} Q ${xm} ${ym} ${x1} ${y1}" fill="none" stroke="${BLUE}" stroke-width="2"/>` + arrow(x1 + (xm - x1) * 0.25, y1 + (ym - y1) * 0.25, x1, y1, BLUE, 2); } return d; };
    return svg(360, 184, 'Air flows in toward a low and is turned aside: against the clock in the north, with the clock in the south', c(92, 1) + c(268, -1) + text(92, 88, 'low', T) + text(268, 88, 'low', T) + text(92, 176, 'north', MUTED) + text(268, 176, 'south', MUTED), 'Air heads for the low from all sides. In the north each stream is bent to its right, and in the south to its left.');
  },
  knead() {
    const pts = Array.from({ length: 91 }, (_, i) => { const t = (i * TAU) / 90; return [184 + 128 * Math.cos(t), 112 + 90 * Math.sin(t)]; });
    const px = 184 - Math.sqrt(128 ** 2 - 90 ** 2);
    const egg = (x, y, a, b) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${a}" ry="${b}" fill="${BLUE}"/>`;
    return svg(360, 226, 'A moon on an oval orbit, stretched long at its near point and nearly round at its far point', line(pts, MUTED, 1.2, '3 4') + dot(px, 112, 15, '#c9a477') + egg(56, 112, 14, 7) + egg(312, 112, 10.5, 9.5) + text(px, 142, 'planet', T) + text(56, 94, 'long', BLUE) + text(312, 94, 'rounder', BLUE), 'The stretch is largest at the near point and smallest at the far one. It is drawn far too large here, and so is the oval.');
  },
  tails() {
    const [sx, sy, q] = [150, 128, 38];
    const at = (n) => { const r = (2 * q) / (1 + Math.cos(n)); return [sx - r * Math.cos(n), sy - r * Math.sin(n)]; };
    let d = '';
    for (const n of [-1.6, 0, 1.6]) {
      const [x, y] = at(n); const [u, v] = [-Math.cos(n), -Math.sin(n)];
      const [p, w] = [at(n - 0.01), at(n + 0.01)]; const L = Math.hypot(w[0] - p[0], w[1] - p[1]); const [a, b] = [(w[0] - p[0]) / L, (w[1] - p[1]) / L];
      d += `<path d="M ${f1(x)} ${f1(y)} Q ${f1(x + 26 * u)} ${f1(y + 26 * v)} ${f1(x + 42 * u - 22 * a)} ${f1(y + 42 * v - 22 * b)}" fill="none" stroke="${GOLD}" stroke-width="5" opacity="0.75"/>` + line([[x, y], [x + 50 * u, y + 50 * v]], BLUE, 2.2) + dot(x, y, 5);
    }
    return svg(360, 256, 'A comet at three places on its path round the Sun. At each place a straight gas tail points away from the Sun and a dust tail curves beside it', line(Array.from({ length: 61 }, (_, i) => at(-2 + (4 * i) / 60)), MUTED, 1.2, '3 4') + dot(sx, sy, 13, GOLD) + d + text(sx + 20, sy + 4, 'the Sun', T, 'start') + text(300, 118, 'blue: gas', BLUE) + text(300, 136, 'gold: dust', GOLD) + text(176, 224, 'coming in', MUTED, 'start') + text(176, 40, 'going out', MUTED, 'start'), 'The comet comes in at the bottom and goes out at the top. Its tails point away from the Sun all the way.');
  },
  disc() {
    const X = (r) => 40 + (300 * Math.log10(r / 0.3)) / Math.log10(120); const snow = X(2.713);
    const wedge = (a, b, c) => { const h = (x) => 7 + 30 * ((x - 40) / 300); return `<polygon points="${f1(a)},${f1(84 - h(a))} ${f1(b)},${f1(84 - h(b))} ${f1(b)},${f1(84 + h(b))} ${f1(a)},${f1(84 + h(a))}" fill="${c}" opacity="0.5"/>`; };
    const names = [['Mercury', 0.39], ['Earth', 1], ['Mars', 1.52], ['Jupiter', 5.2], ['Saturn', 9.58], ['Neptune', 30.1]];
    return svg(360, 190, 'The disc from the side, with rock inside the snow line at 2.7 AU and rock with ice beyond it. Planets are marked at their distances', wedge(40, snow, '#a8764a') + wedge(snow, 340, '#8fb6d4') + dot(20, 84, 12, GOLD) + line([[snow, 34], [snow, 134]], BLUE, 1.6, '5 4') + text(snow, 24, 'snow line, 2.7 AU', BLUE) + text(100, 88, 'rock', T) + text(264, 88, 'rock and ice', T) + names.map(([n, r], i) => dot(X(r), 140, r > 5 ? 5.5 : 3) + text(X(r), i % 2 ? 176 : 160, n)).join(''), 'The disc from the side. Each step to the right is the same factor in distance.');
  },
  focus() {
    const [cx, cy, R] = [226, 104, 24]; let d = '';
    for (const b of [-3.9, -3.39, -2.4, -1.2, 1.2, 2.4, 3.39, 3.9]) { const q = pass(b, 0.3088, 14); const pts = q.pts.map(([x, y]) => [cx + R * x, cy - R * y]).filter(([x, y]) => x > 4 && x < 356 && y > 4 && y < 204); d += line(pts, q.hit || Math.abs(b) === 3.39 ? RED : MUTED, 1.6); }
    return svg(360, 226, 'Rocks come from the left. Those aimed within 3.4 radii are bent onto the body, and those farther out are bent past it', d + dot(cx, cy, R, '#a88c74') + text(cx, cy + 4, 'body', T) + text(8, 220, 'red: hits. gray: misses.', MUTED, 'start'), 'Rocks at 200 m/s meet a body 500 km in radius. The pull bends in all that are aimed within 3.4 radii.');
  },
  dip() {
    const k = 0.22; const X = (x) => 180 + 82 * x; let d = '';
    for (const x of [-1.9, -0.6, 0.6, 1.9]) d += dot(X(x), 60, 52 * k, '#20222a') + ring(X(x), 60, 52 * k, MUTED, '', 1);
    const pts = Array.from({ length: 121 }, (_, i) => { const x = -2 + (4 * i) / 120; return [X(x), 142 + 780 * hidden(k, Math.abs(x) * (82 / 52))]; });
    return svg(360, 222, 'A planet crosses a star from left to right. Below, the light of the star drops while the planet is in front and then comes back', dot(180, 60, 52, GOLD) + d + arrow(44, 92, 84, 92, MUTED) + line(pts, TEAL, 2.2) + text(20, 136, 'light', MUTED, 'start') + text(180, 202, 'dip', TEAL) + text(330, 212, 'time', MUTED, 'end'), 'The light drops as the planet moves onto the star, stays low while all of it is in front, and comes back.');
  },
  ringlight() {
    return svg(360, 196, 'Starlight passes through the ring of air round a planet. In a clear color it gets through, and in the color a gas blocks it does not', [[92, GOLD, 52, 'clear color'], [268, RED, 66, 'blocked color']].map(([x, c, r, n]) => `<circle cx="${x}" cy="84" r="76" fill="${c}" opacity="0.5"/>` + dot(x, 84, r, '#3a4252') + dot(x, 84, 48, '#15161b') + ring(x, 84, 66, T, '3 4', 1) + text(x, 88, 'planet', T) + text(x, 184, n, c)).join(''), 'The same planet in two colors. Where a gas blocks the light, the air looks solid, and the planet looks larger. The air is drawn far too thick.');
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
