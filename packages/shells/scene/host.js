/**
 * What a course page needs to run scene labs: the camera rig, the hand, the view buttons over the
 * picture and the scenario chips in Setup. The page still owns its labs, its state and its panels.
 *
 * `current()` gives `{ lab, handle, s }`. `blind()` is true while a problem is unsolved, and then
 * nothing can be dragged. `touched()` runs when a hand takes hold.
 */
import { createGrab } from './grab.js';
import { createRig } from './rig.js';

export function createSceneHost({ canvas, camera, controls, viewBar, current, blind, touched, setScenario, foot }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rig = createRig({
    camera,
    controls,
    foot,
    onView(name) {
      for (const b of viewBar.children) b.setAttribute('aria-pressed', String(b.dataset.view === name));
    },
  });
  viewBar.addEventListener('click', (e) => {
    if (e.target.dataset.view) rig.go(e.target.dataset.view);
  });
  const grab = createGrab({
    camera,
    controls,
    canvas,
    current() {
      const { lab, handle, s } = current();
      const hand = lab?.scene?.hand;
      if (!hand || blind()) return null;
      touched();
      return { hand, handle, s };
    },
  });

  /** A lab with two pictures names its views for the one that is showing. */
  let views = null;
  function enter(lab) {
    document.body.classList.toggle('scene-lab', !!lab?.scene);
    if (lab?.scene) views = null;
    else rig.leave();
  }
  function syncViews(lab, s) {
    const next = typeof lab.scene.views === 'function' ? lab.scene.views(s) : lab.scene.views;
    if (next === views) return;
    views = next;
    const list = Object.entries(views);
    viewBar.innerHTML = list.map(([id, v]) => `<button type="button" data-view="${id}">${v.label}</button>`).join('');
    viewBar.classList.toggle('many', list.length > 1);
    place();
    rig.enter(views);
  }
  /** Centre the view buttons over the space the panels leave. */
  function place() {
    const { free } = rig;
    if (canvas.clientWidth <= 720 || free.right <= 1) {
      viewBar.style.left = '50%';
      return;
    }
    const toggles = document.getElementById('toggles')?.getBoundingClientRect();
    const most = (toggles?.width ? toggles.left : innerWidth) - 10 - viewBar.offsetWidth / 2;
    viewBar.style.left = `${Math.min((free.left + free.right) / 2, most)}px`;
  }

  function fillChips(lab) {
    const box = document.getElementById('scene-chips');
    if (!box) return;
    const chips = lab.scenarios.filter((x) => x.short);
    box.classList.toggle('long', lab.scenarios.some((x) => x.short?.length > 9));
    box.classList.toggle('three', chips.length === 3);
    box.innerHTML = chips.map((x) => `<button type="button" data-scenario="${x.id}">${x.short}</button>`).join('');
    box.addEventListener('click', (e) => {
      if (e.target.dataset.scenario) setScenario(e.target.dataset.scenario);
    });
  }
  function syncChips(s) {
    for (const b of document.querySelectorAll('#scene-chips button')) b.setAttribute('aria-pressed', String(b.dataset.scenario === s.scenarioId && !s.run.touched));
  }

  /** A scenario starts at its release and runs, or waits there when the device asks for less motion. */
  function start(lab, s) {
    if (!s.run) return;
    lab.pace?.(s);
    s.t = s.t0 || 0;
    lab.seek?.(s);
    s.run.playing = !still.matches;
    if (s.run.playing) lab.begin?.(s);
  }

  return { rig, grab, still, enter, syncViews, place, fillChips, syncChips, start };
}
