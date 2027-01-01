/**
 * Sliders from a list of `{ key, label, min, max, step, log }`. The shell adds a number box to each. With `log` the
 * slider moves by powers of ten and the box shows the value itself.
 */
export const sliders = (list, s) => list.map(({ key, label, min, max, step, log, unit }) => `<label class="field"><span>${label}</span><div class="slider-row"><input type="range" id="cosmo-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"${log ? ` data-log="${unit || 1}"` : ''} /></div></label>`).join('');

/** The box accepts any number. The lab keeps to the slider's own range. */
export function bindSliders(list, api) {
  for (const { key, min, max } of list) {
    document.getElementById(`cosmo-${key}`)?.addEventListener('input', (e) => {
      api.slice()[key] = Math.min(max, Math.max(min, Number(e.target.value)));
      api.bump();
    });
  }
}

export function syncSliders(list, s) {
  for (const { key } of list) {
    const el = document.getElementById(`cosmo-${key}`);
    if (el && Number(el.value) !== s[key]) el.value = s[key];
  }
}
