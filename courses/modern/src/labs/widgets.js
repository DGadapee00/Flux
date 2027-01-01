/**
 * Controls from a list. `{ key, label, min, max, step, log }` is a slider, and the shell adds a number box to it. With
 * `log` the slider moves by powers of ten and the box shows the value itself. `{ key, label, options }` is a choice.
 */
export const sliders = (list, s) => list.map(({ key, label, min, max, step, log, options }) => (options
  ? `<label class="field"><span>${label}</span><select id="mod-${key}">${options.map(([v, name]) => `<option value="${v}"${v === s[key] ? ' selected' : ''}>${name}</option>`).join('')}</select></label>`
  : `<label class="field"><span>${label}</span><div class="slider-row"><input type="range" id="mod-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"${log ? ' data-log="1"' : ''} /></div></label>`)).join('');

/** The box accepts any number. The lab keeps to the slider's own range. */
export function bindSliders(list, api) {
  for (const { key, min, max, step, options } of list) {
    document.getElementById(`mod-${key}`)?.addEventListener('input', (e) => {
      const s = api.slice();
      if (options) { const pick = options.find(([v]) => String(v) === e.target.value); if (pick) s[key] = pick[0]; } else {
        const v = Math.min(max, Math.max(min, Number(e.target.value)));
        s[key] = step >= 1 ? Math.round(v) : v;
      }
      api.bump();
    });
  }
}
export function syncSliders(list, s) {
  for (const { key } of list) {
    const el = document.getElementById(`mod-${key}`);
    if (el && el.value !== String(s[key])) el.value = s[key];
  }
}
