/**
 * Scene labs in a real browser, for any course that hosts them (packages/shells/scene/). It asks what
 * only a scene can get wrong. At 390 and 1280 px, for every scenario of every scene lab:
 *   1. it moves when it opens, and stops when the device asks for reduced motion
 *   2. after a second and at rest, no two labels touch, from any of its views
 *   3. pause stops it, and the page never scrolls sideways
 *   4. when a run ends by itself, the panel shows the values it ended on
 * And once per width: a problem with a lab shows nothing on the answer layer, and a flat lab after a
 * scene lab has its own camera back. Returns `{ labs, seen, fails }`.
 * `SCENES=phase,manometer` checks those labs alone, so a long run can be split.
 */
export async function checkScenes({ browser, base, course, exams, loadLab, problemsForLab }) {
  const only = process.env.SCENES?.split(',');
  const labs = [];
  for (const unit of exams) for (const id of unit.labs) { const lab = await loadLab(id); if (lab.scene) labs.push({ unit: unit.id, id, lab }); }
  const fails = [];
  let seen = 0;

  /** In the page: labels that touch each other or a panel. */
  const touching = () => {
    // A label on its way out fades for a fifth of a second. Only the ones meant to be read count.
    const shown = (e) => e.dataset.on === '1' && e.getClientRects().length && e.textContent.trim();
    const box = (e) => { const r = e.getBoundingClientRect(); return { x0: r.left + 1, x1: r.right - 1, y0: r.top + 2, y1: r.bottom - 2, name: e.textContent.trim().slice(0, 30) }; };
    const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const tags = [...document.querySelectorAll('.tag')].filter(shown).map(box);
    const out = [];
    tags.forEach((a, i) => { for (const b of tags.slice(i + 1)) if (hit(a, b)) out.push(`"${a.name}" touches "${b.name}"`); });
    return { out, count: tags.length };
  };
  /** What moves by itself: the time, a load growing to its full size, or a wheel rolling along. */
  const time = (page) => page.evaluate(() => { const { t, grown, a } = window.__flux.state; return [t, grown, a].join(); });
  /** Runs the lab to its end ten times as fast, then draws the panel afresh. The two must read the same. */
  const lastPanel = (page) => page.evaluate(async () => {
    const { state: { run }, app } = window.__flux;
    if (!run?.playing) return null;
    const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
    const panel = () => [
      ...[...document.querySelectorAll('#lab-controls input[type="range"]')].filter((e) => e.getClientRects().length).map((e) => `${e.id} ${e.value}`),
      ...[...document.querySelectorAll('#eq-live .row')].map((e) => e.textContent),
      document.getElementById('insight-body').textContent,
    ];
    run.rate = 10;
    for (let i = 0; i < 30 && run.playing; i++) await sleep(50);
    if (run.playing) return null;
    await sleep(200);
    const left = panel();
    app.dirty = true;
    await sleep(200);
    const now = panel();
    const at = now.findIndex((x, i) => x !== left[i]);
    return at < 0 ? null : `ends on ${now[at]} and the panel stays at ${left[at]}`;
  });
  const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  async function open(page, hash, id) {
    await page.goto(`${base}#/${course}/${hash}`);
    await page.waitForFunction((want) => window.__flux?.app?.lab?.id === want, id, { timeout: 45000 });
    await page.waitForTimeout(900);
  }

  async function check({ width, unit, id, lab }) {
    const context = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 800 } });
    const page = await context.newPage();
    const say = (m) => fails.push(`${id} at ${width}: ${m}`);
    page.on('pageerror', (e) => say(e.message));
    try {
      await open(page, `${unit}/${id}`, id);
      let answers = 0;
      for (const { id: scenario } of lab.scenarios.filter((x) => x.short)) {
        await page.click(`#scene-chips [data-scenario="${scenario}"]`);
        await page.waitForTimeout(500);
        const play = page.locator('#lab-controls button[id$="play"]:not([id$="replay"])');
        const moves = await play.count();
        const t0 = await time(page);
        await page.waitForTimeout(500);
        if (moves && (await play.innerText()) === 'Pause' && (await time(page)) === t0) say(`${scenario} says it is playing and stands still`);
        if (moves && (await play.innerText()) === 'Pause') await play.click();
        await page.waitForTimeout(250);
        const t1 = await time(page);
        const { out, count } = await page.evaluate(touching);
        if (!count) say(`${scenario} shows no labels`);
        answers += await page.locator('.tag[data-answer][data-on="1"]').count();
        for (const m of out) say(`${scenario}: ${m}`);
        await page.waitForTimeout(150);
        if (moves && (await time(page)) !== t1) say(`${scenario} moves while paused`);
        if (await wide(page)) say(`${scenario} scrolls sideways`);
        // The other ways to look at it. Each has its own labels.
        const views = page.locator('#views [data-view]');
        for (let i = 1; i < (await views.count()); i++) {
          await views.nth(i).click();
          await page.waitForTimeout(900);
          for (const m of (await page.evaluate(touching)).out) say(`${scenario}, ${await views.nth(i).innerText()}: ${m}`);
          seen++;
        }
        if ((await views.count()) > 1) await views.nth(0).click();
        seen++;
        if (width > 500 && moves) {
          await page.click(`#scene-chips [data-scenario="${scenario}"]`);
          const late = await lastPanel(page);
          if (late) say(`${scenario} ${late}`);
        }
      }
      // Without this the blind check below could pass by finding nothing to look at.
      // Some readings come and go: a shock pushes only while the wheel climbs. Watch a run from the start.
      if (!answers) {
        await page.click(`#scene-chips [data-scenario="${lab.scenarios[0].id}"]`);
        await page.waitForSelector('.tag[data-answer][data-on="1"]', { timeout: 6000 }).catch(() => say('no answer label ever shows'));
      }
      const problem = problemsForLab(id).find((p) => p.sim);
      if (problem) {
        await open(page, `${unit}/${id}?p=${problem.id}&s=3`, id);
        await page.waitForSelector('.pb-part');
        await page.waitForTimeout(300);
        const leaks = await page.evaluate(() => {
          const out = [...document.querySelectorAll('.tag[data-answer]')].filter((e) => e.getClientRects().length && Number(getComputedStyle(e).opacity) > 0.05).map((e) => e.textContent);
          const { camera } = window.__flux;
          return { out, layers: camera.layers.mask };
        });
        for (const l of leaks.out) say(`problem ${problem.id} shows the label "${l}"`);
        if (leaks.layers !== 1) say(`problem ${problem.id}: the camera still sees the answer layer (mask ${leaks.layers})`);
      }
    } catch (e) { say(e.message.split('\n')[0]); }
    await context.close();
  }

  async function still({ unit, id, lab }) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    try {
      await open(page, `${unit}/${id}`, id);
      const t = await time(page);
      await page.waitForTimeout(500);
      if ((await time(page)) !== t) fails.push(`${id}: moves although the device asks for reduced motion`);
      // Leave for a lab without a scene, if there is one: its chips and its camera are its own.
      const flat = exams.flatMap((e) => e.labs.map((l) => [e.id, l])).find(([, l]) => !labs.some((s) => s.id === l));
      if (flat) {
        await open(page, flat.join('/'), flat[1]);
        if (await page.evaluate(() => document.body.classList.contains('scene-lab'))) fails.push(`${id}: the scene layout stays on after leaving for ${flat[1]}`);
      }
    } catch (e) { fails.push(`${id}, reduced motion: ${e.message.split('\n')[0]}`); }
    await context.close();
  }

  const run = labs.filter((l) => !only || only.includes(l.id));
  const jobs = [...run.flatMap((l) => [390, 1280].map((width) => () => check({ ...l, width }))), ...run.map((l) => () => still(l))];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
  return { labs: run.length, seen, fails };
}
