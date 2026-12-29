/**
 * Opens the hub in headless Chrome at 380px, 860px and 1280px.
 * Fails if the page scrolls sideways or past one screen, if a course link is missing or points at the
 * wrong place, if a subject does not bring up its own picture by pointer, tap or keyboard, if the
 * Progress backup did not mount, if a new visitor sees a Continue line, or if a course link, a
 * picture's lab link or the Continue link does not land where it says.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { PLATES, plateHref } from '../src/plates.js';
import { listed, visibleTracks } from '../src/tracks.js';

/** The courses the hub shows a link for. */
const linked = visibleTracks().flatMap(listed).filter((course) => course.href);

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chromeBin = process.env.CHROME || 'google-chrome';
const debugPort = Number(process.env.FLUX_CHROME_PORT || 9333);
const outDir = process.env.FLUX_SMOKE_OUT || '/tmp/flux-smoke';

class Cdp {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.next = 1;
    this.pending = new Map();
    this.handlers = [];
  }

  open() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', () => reject(new Error(`websocket failed for ${this.wsUrl}`)));
      this.ws.addEventListener('message', (event) => {
        const message = JSON.parse(event.data);
        if (message.id && this.pending.has(message.id)) {
          const pending = this.pending.get(message.id);
          this.pending.delete(message.id);
          if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
          else pending.resolve(message.result);
        } else {
          for (const handler of this.handlers) handler(message);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = this.next;
    this.next += 1;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(handler) {
    this.handlers.push(handler);
  }

  off(handler) {
    this.handlers = this.handlers.filter((item) => item !== handler);
  }
}

/**
 * @param {Cdp} page
 * @param {string} url
 */
async function navigate(page, url) {
  const reload = (await evalJson(page, 'location.href')) === url;
  const loaded = new Promise((resolve) => {
    const handler = (message) => {
      if (message.method === 'Page.loadEventFired') {
        page.off(handler);
        resolve();
      }
    };
    page.on(handler);
  });
  await page.send(reload ? 'Page.reload' : 'Page.navigate', reload ? {} : { url });
  await loaded;
  await evalJson(page, 'scrollTo(0, 0)');
}

/**
 * @param {Cdp} page
 * @param {string} expression
 */
async function evalJson(page, expression) {
  // A page that is still navigating can drop an evaluation; try again, a few times only.
  let result;
  for (let attempt = 0; ; attempt += 1) {
    try {
      result = await page.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      break;
    } catch (err) {
      if (attempt >= 4 || !/navigated or closed|context/i.test(String(err.message))) throw err;
      await delay(250);
    }
  }
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || 'page evaluation failed');
  }
  return result.result?.value;
}

/**
 * @param {Cdp} page
 * @param {string} prefix
 */
async function waitForPrefix(page, prefix) {
  const deadline = Date.now() + 20000;
  let href = '';
  while (Date.now() < deadline) {
    href = await evalJson(page, 'location.href');
    if (typeof href === 'string' && href.startsWith(prefix)) return href;
    await delay(200);
  }
  throw new Error(`expected a url starting ${prefix}, last was ${href}`);
}

/**
 * @param {string} url
 */
async function waitJson(url) {
  const deadline = Date.now() + 10000;
  let last = 'not up';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
      last = `HTTP ${response.status}`;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    await delay(100);
  }
  throw new Error(`${url} did not come up (${last})`);
}

/**
 * @param {number} ms
 */
function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * @param {Cdp} page
 */
async function readHub(page) {
  return evalJson(
    page,
    `(() => {
      const tracks = [...document.querySelectorAll('[data-track]')];
      const plate = document.querySelector('#plate').getBoundingClientRect();
      const shown = (el) => el.getClientRects().length > 0;
      return {
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        height: document.documentElement.scrollHeight,
        ids: tracks.map((el) => el.dataset.track),
        on: tracks.filter((el) => el.classList.contains('on')).map((el) => el.dataset.track),
        built: [...document.querySelectorAll('a.course-link')].map((a) => ({ id: a.dataset.course, href: a.href })),
        listed: [...document.querySelectorAll('a.course-link')].filter(shown).length,
        unbuilt: [...document.querySelectorAll('.unbuilt')].map((el) => el.textContent),
        plate: { left: plate.left, top: plate.top, width: plate.width, height: plate.height },
        picture: [...document.querySelectorAll('#plate img.on')].map((img) => ({ src: img.getAttribute('src'), ready: img.complete && img.naturalWidth > 0 })),
        caption: document.querySelector('#plate-caption').textContent,
        opens: document.querySelector('#plate-open').href,
        resume: document.querySelector('#continue').hidden ? null : document.querySelector('#continue').href,
        backup: document.querySelectorAll('#backup button').length,
      };
    })()`,
  );
}

/**
 * Hrefs are absolute in the DOM. A relative href is the platform copy on this hub.
 * @param {string} href
 * @param {string} base
 */
function resolvedHref(href, base) {
  return new URL(href, base).href;
}

/** On a phone or a narrow window the picture is on top and one subject is open. */
const NARROW = 860;

function assertHub(width, height, metrics, hub) {
  if (metrics.scroll > metrics.client + 1) {
    throw new Error(`${width}px scrolls sideways (${metrics.scroll} > ${metrics.client})`);
  }
  if (metrics.height > height + 1) throw new Error(`${width}×${height}: the page is ${metrics.height}px tall, not one screen`);
  if (metrics.backup < 2) throw new Error(`${width}px: the Progress backup did not mount`);
  const ids = visibleTracks().map((track) => track.id);
  if (JSON.stringify(metrics.ids) !== JSON.stringify(ids)) {
    throw new Error(`tracks are ${metrics.ids.join(', ')}`);
  }
  if (width <= NARROW ? metrics.plate.top !== 0 || metrics.plate.left !== 0 : metrics.plate.left < width / 2 || metrics.plate.height !== height) {
    throw new Error(`${width}px: the picture is at ${JSON.stringify(metrics.plate)}`);
  }
  for (const course of linked) {
    const row = metrics.built.find((item) => item.id === course.id);
    const expected = resolvedHref(course.href, hub);
    if (!row || row.href !== expected) {
      throw new Error(`${course.id} link is ${row ? row.href : 'missing'}, expected ${expected}`);
    }
  }
  if (width > NARROW && metrics.listed !== linked.length) throw new Error(`${width}px shows ${metrics.listed} courses`);
  if (metrics.unbuilt.some((text) => !text.includes('not built yet'))) {
    throw new Error('an unbuilt course is missing its label');
  }
}

/** The page shows this subject: its row, its picture, its caption and its link. */
async function assertSubject(page, track, hub) {
  const plate = PLATES[track.id];
  const deadline = Date.now() + 5000;
  let m;
  do {
    m = await readHub(page);
    if (m.on.join() === track.id && m.picture.length === 1 && m.picture[0].ready) break;
    await delay(50);
  } while (Date.now() < deadline);
  const want = { on: track.id, src: plate.src, caption: plate.caption, opens: resolvedHref(plateHref(plate), hub) };
  const got = { on: m.on.join(), src: m.picture[0]?.ready ? m.picture[0].src : null, caption: m.caption, opens: m.opens };
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${track.id} shows ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  return m;
}

/** Moves a real pointer onto a subject's name, or taps it. */
async function point(page, id, press) {
  const at = await evalJson(page, `(() => { const r = document.querySelector('[data-track="${id}"] button').getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; })()`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
  if (!press) return;
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...at });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...at });
}

async function main() {
  const server = await createServer({
    root: siteRoot,
    configFile: path.join(siteRoot, 'vite.config.js'),
    server: { host: '127.0.0.1', port: 5173, strictPort: true, hmr: false },
  });
  await server.listen();

  const userData = `/tmp/flux-hub-chrome-${process.pid}`;
  const chrome = spawn(
    chromeBin,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userData}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    const version = await waitJson(`http://127.0.0.1:${debugPort}/json/version`);
    const browser = new Cdp(version.webSocketDebuggerUrl);
    await browser.open();
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const targets = await waitJson(`http://127.0.0.1:${debugPort}/json/list`);
    const target = targets.find((item) => item.id === targetId);
    if (!target?.webSocketDebuggerUrl) throw new Error('chrome target has no debugger url');

    const page = new Cdp(target.webSocketDebuggerUrl);
    await page.open();
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    fs.mkdirSync(outDir, { recursive: true });
    const hub = 'http://127.0.0.1:5173/';

    for (const [width, height] of [[380, 844], [860, 900], [1280, 800]]) {
      await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
      await navigate(page, hub);
      await evalJson(page, 'document.fonts ? document.fonts.ready : null');
      await delay(250);
      const metrics = await readHub(page);
      if (metrics.resume) throw new Error('a new visitor sees a Continue line');
      assertHub(width, height, metrics, hub);
      const shot = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(outDir, `hub-${width}.png`), Buffer.from(shot.data, 'base64'));
      for (const track of [...visibleTracks()].reverse()) {
        await point(page, track.id, width <= NARROW);
        const m = await assertSubject(page, track, hub);
        assertHub(width, height, m, hub);
        if (width <= NARROW && m.listed !== listed(track).filter((c) => c.href).length) throw new Error(`${width}px: ${track.id} lists ${m.listed} courses`);
      }
      console.log(`${width}×${height}: ${metrics.ids.length} subjects, ${metrics.built.length} courses, every subject brings up its picture`);
    }

    // By keyboard: Tab from the top reaches a subject and changes the picture.
    await navigate(page, hub);
    const keys = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 };
    for (let i = 0; i < 40; i += 1) {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...keys });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...keys });
      if (await evalJson(page, `document.activeElement.closest('[data-track]')?.dataset.track === 'thermal'`)) break;
    }
    await assertSubject(page, visibleTracks().find((track) => track.id === 'thermal'), hub);
    console.log('the keyboard changes the picture');

    for (const course of linked) {
      const prefix = resolvedHref(course.href, hub).replace(/\/$/, '');
      await navigate(page, hub);
      await evalJson(page, `document.querySelector('a.course-link[data-course="${course.id}"]').click()`);
      const landed = await waitForPrefix(page, prefix);
      console.log(`${course.id} → ${landed}`);
    }
    for (const track of visibleTracks()) {
      await navigate(page, hub);
      await point(page, track.id, false);
      await assertSubject(page, track, hub);
      await evalJson(page, `document.querySelector('#plate-open').click()`);
      const landed = await waitForPrefix(page, resolvedHref(plateHref(PLATES[track.id]), hub));
      console.log(`${track.id} picture → ${landed}`);
    }

    // A returning visitor: the newest saved problem names the course and is one click away.
    await navigate(page, hub);
    await evalJson(page, `(() => {
      const save = (id, items) => localStorage.setItem('flux.' + id + '.problems.v1', JSON.stringify({ v: 1, items }));
      save('eml3100', { 'u2.4.series': { box: 1, seen: 1, right: 1, last: 5000, lastSeed: 6 } });
      save('statics', { 'r4.cable-design': { box: 1, seen: 1, right: 0, last: 4000, lastSeed: 2 } });
    })()`);
    await navigate(page, hub);
    const back = await assertSubject(page, visibleTracks().find((track) => track.id === 'thermal'), hub);
    assertHub(1280, 800, back, hub);
    if (back.resume !== `${hub}eml3100/#/?p=u2.4.series&s=6`) throw new Error(`Continue goes to ${back.resume}`);
    await evalJson(page, `document.querySelector('#continue').click()`);
    await waitForPrefix(page, `${hub}eml3100/#/eml3100/energy/balance`);
    const landed = await evalJson(page, 'location.href');
    if (!landed.endsWith('?p=u2.4.series&s=6')) throw new Error(`Continue landed on ${landed}`);
    console.log(`Continue → ${landed}`);
    console.log('smoke ok');
  } finally {
    chrome.kill('SIGKILL');
    await server.close();
    await delay(200);
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

await main();
