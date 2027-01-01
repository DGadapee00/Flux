/**
 * Sliders and menus from a list. A slider is `{ key, label, min, max, step, log }`. With `log` it moves by
 * powers of ten and its box shows the value itself. A menu is `{ key, label, options: [[value, name]] }`.
 * `when(state)` hides a control that does nothing in the present scenario.
 */
export const knobs = (list, s) => list.map(({ key, label, min, max, step, log, options }) => {
  const field = (body) => `<label class="field" id="k-${key}-field"><span>${label}</span>${body}</label>`;
  if (options) return field(`<select id="k-${key}">${options.map(([v, name]) => `<option value="${v}"${s?.[key] === v ? ' selected' : ''}>${name}</option>`).join('')}</select>`);
  return field(`<div class="slider-row"><input type="range" id="k-${key}" min="${min}" max="${max}" step="${step}" value="${s?.[key] ?? min}"${log ? ' data-log="1"' : ''} /></div>`);
}).join('');

/** The box accepts any number. The lab keeps to the slider's own range. */
export function bindKnobs(list, api) {
  for (const { key, min, max, options } of list) {
    document.getElementById(`k-${key}`)?.addEventListener(options ? 'change' : 'input', (e) => {
      api.slice()[key] = options ? e.target.value : Math.min(max, Math.max(min, Number(e.target.value)));
      api.bump();
    });
  }
}

export function syncKnobs(list, s) {
  for (const { key, when } of list) {
    const el = document.getElementById(`k-${key}`);
    if (el && String(el.value) !== String(s[key])) el.value = s[key];
    const field = document.getElementById(`k-${key}-field`);
    if (field && when) field.hidden = !when(s);
  }
}
