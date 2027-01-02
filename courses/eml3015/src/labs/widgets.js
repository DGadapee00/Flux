export function slider(id, label, val, min, max, step) {
  return `<label class="field" id="${id}-field"><span>${label}</span><div class="slider-row"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" /></div></label>`;
}

export function bindSlider(id, write, api) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', (e) => {
    write(api.slice(), Number(e.target.value));
    api.bump(false);
  });
}

export function showField(id, on) {
  const el = document.getElementById(`${id}-field`);
  if (el) el.hidden = !on;
}

/**
 * Sliders from a list of `{ key, label, min, max, step, log }`. The shell adds a number box to each.
 */
export const sliders = (list, s) =>
  list
    .map(
      ({ key, label, min, max, step, log }) =>
        `<label class="field" id="lab-${key}-field"><span>${label}</span><div class="slider-row"><input type="range" id="lab-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"${log ? ' data-log="1"' : ''} /></div></label>`,
    )
    .join('');

export function bindSliders(list, api) {
  for (const { key, min, max } of list) {
    document.getElementById(`lab-${key}`)?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      if (!Number.isFinite(v)) return;
      api.slice()[key] = Math.min(max, Math.max(min, v));
      api.bump();
    });
  }
}

export function syncSliders(list, s) {
  for (const { key } of list) {
    const el = document.getElementById(`lab-${key}`);
    if (el && document.activeElement !== el && Number(el.value) !== s[key]) {
      el.value = String(s[key]);
    }
  }
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
