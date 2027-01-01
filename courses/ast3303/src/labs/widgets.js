/**
 * Sliders from a list of `{ key, label, min, max, step, log }`. The shell adds a number box to each. With `log` the
 * slider moves by powers of ten and the box shows the value itself.
 */
export const sliders = (list, s) => list.map(({ key, label, min, max, step, log }) => `<label class="field"><span>${label}</span><div class="slider-row"><input type="range" id="sky-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"${log ? ' data-log="1"' : ''} /></div></label>`).join('');

/** The box accepts any number. The lab keeps to the slider's own range. */
export function bindSliders(list, api) {
  for (const { key, min, max } of list) {
    document.getElementById(`sky-${key}`)?.addEventListener('input', (e) => {
      api.slice()[key] = Math.min(max, Math.max(min, Number(e.target.value)));
      api.bump();
    });
  }
}

export function syncSliders(list, s) {
  for (const { key } of list) {
    const el = document.getElementById(`sky-${key}`);
    if (el && Number(el.value) !== s[key]) el.value = s[key];
  }
}

/** A play and pause button for a lab whose state has `anim`. */
export const playButton = (label = 'Pause') => `<button type="button" class="btn" id="sky-play">${label}</button>`;
export function bindPlay(api) {
  const el = document.getElementById('sky-play');
  el?.addEventListener('click', () => { const s = api.slice(); s.anim = !s.anim; api.bump(false); });
}
export function syncPlay(s, label = 'Play') {
  const el = document.getElementById('sky-play');
  const text = s.anim ? 'Pause' : label;
  if (el && el.textContent !== text) el.textContent = text;
}
