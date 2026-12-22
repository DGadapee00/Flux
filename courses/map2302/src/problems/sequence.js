/**
 * The study path: every chapter, its stages and its problems, in the order they are learned.
 *
 * This is the one place that says which chapter a problem is in. `index.js` puts `ch` on each
 * template from here, and the catalog takes its chapter titles from here. The bank files keep the
 * order the problems were written in.
 *
 * A chapter is one topic. The practice loop counts clean solves by chapter when it fades a worked
 * example, and it mixes in review from earlier chapters only, so a chapter must hold problems that
 * use the same few ideas. The problem check wants 3 to 8.
 *
 * Inside a chapter the stages go from what a thing is, to one method at a time, to combining them.
 * The Practice list prints the stage names. Mixed sets, review and practice exams stay shuffled.
 */
export const CHAPTERS = [
  { ch: '1.1', title: 'Solutions and separation', stages: [
    ['Integrate, then use the initial value', ['u1.accumulate', 'u1.integral']],
    ['Separate the variables', ['u1.separate', 'u1.equilibrium-lost', 'u1.drain-time']],
    ['How far a solution reaches', ['u1.blowup', 'u1.finite-growth']],
    ['Derive the formulas', ['u1.derive-blowup']],
  ] },
  { ch: '1.2', title: 'Existence, uniqueness and Euler steps', stages: [
    ['When one solution is promised', ['u1.uniqueness', 'u1.domain', 'u1.empty-tank']],
    ['Euler’s method by hand', ['u1.euler-three']],
    ['How Euler goes wrong', ['u1.euler-error', 'u1.euler-stability']],
    ['Derive the formulas', ['u1.derive-euler']],
  ] },
  { ch: '1.3', title: 'Linear equations', stages: [
    ['Recognise a linear equation', ['u1.classify', 'u1.linear-superposition']],
    ['The integrating factor', ['u1.affine', 'u1.variable-factor']],
    ['Application: dosing a tank', ['u1.mixing']],
    ['Derive the formulas', ['u1.derive-ramp']],
  ] },
  { ch: '1.4', title: 'Sinusoidal inputs', stages: [
    ['Complex numbers and sinusoids', ['u1.complex-power', 'u1.sinusoid']],
    ['Gain, phase and the transient', ['u1.phase-transient', 'u1.gain', 'u1.day-insulation']],
    ['Derive the formulas', ['u1.derive-gain']],
  ] },
  { ch: '1.5', title: 'Autonomous equations and cooling', stages: [
    ['The phase line', ['u1.phase-stability', 'u1.fishery-quota']],
    ['Newton’s law of cooling', ['u1.cooling-temperature', 'u1.cooling-time']],
    ['Fit the law to data', ['u1.cooling-fit', 'u1.cooling-model']],
    ['Derive the formulas', ['u1.derive-logistic']],
  ] },
  { ch: '1.6', title: 'Exact equations and substitutions', stages: [
    ['Exact equations', ['u1.exact-test', 'u1.exact-level', 'u1.factor-solve']],
    ['Substitutions', ['u1.substitution-kind', 'u1.homogeneous', 'u1.bernoulli']],
    ['Derive the formulas', ['u1.derive-bernoulli']],
  ] },
  { ch: '1.7', title: 'Tanks, buildings and falling bodies', stages: [
    ['Rate in minus rate out', ['u1.two-tanks', 'u1.building']],
    ['Falling with drag', ['u1.drag-sign', 'u1.drag', 'u1.parachute']],
    ['Derive the formulas', ['u1.derive-drag', 'u1.derive-tanks']],
  ] },

  { ch: '2.1', title: 'Characteristic roots and initial data', stages: [
    ['The free oscillator', ['u2.natural-frequency']],
    ['Roots decide the motion', ['u2.regime', 'u2.two-data']],
    ['Solve from the roots', ['u2.real-roots', 'u2.repeated-growth', 'u2.spring-release']],
    ['Derive the formulas', ['u2.derive-two-roots']],
  ] },
  { ch: '2.2', title: 'Damped oscillation', stages: [
    ['Amplitude and envelope', ['u2.initial-amplitude', 'u2.underdamped', 'u2.decay-fit']],
    ['Critical damping', ['u2.door-closer', 'u2.critical', 'u2.critical-fast', 'u2.critical-crossing']],
    ['Derive the formulas', ['u2.derive-decrement']],
  ] },
  { ch: '2.3', title: 'Exponential response and trial solutions', stages: [
    ['Choose the trial', ['u2.trial-form', 'u2.guess-sine']],
    ['Find its coefficients', ['u2.exponential-input', 'u2.polynomial', 'u2.machine-start']],
    ['Derive the formulas', ['u2.derive-response']],
  ] },
  { ch: '2.4', title: 'Gain, phase and resonance', stages: [
    ['Response at one frequency', ['u2.signed-harmonic', 'u2.damped-gain', 'u2.spin-speed']],
    ['Which frequency is which', ['u2.three-frequencies', 'u2.peak-frequency']],
    ['At and near resonance', ['u2.resonance-kind', 'u2.beats']],
    ['Derive the formulas', ['u2.derive-peak']],
  ] },
  { ch: '2.5', title: 'Suspensions and circuits', stages: [
    ['A car suspension', ['u2.real-spring', 'u2.base-input']],
    ['The series RLC circuit', ['u2.rlc-energy', 'u2.rlc-state']],
    ['Derive the formulas', ['u2.derive-rlc']],
  ] },
  { ch: '2.6', title: 'Variation of parameters', stages: [
    ['When to use it', ['u2.method-choice', 'u2.vop-formula']],
    ['Carry it out', ['u2.write-kernel', 'u2.push-response']],
    ['Derive the formulas', ['u2.derive-vop']],
  ] },
  { ch: '2.7', title: 'Cauchy–Euler equations and reduction of order', stages: [
    ['The indicial equation', ['u2.indicial-case', 'u2.wall-profile', 'u2.cauchy-euler']],
    ['A second solution from the first', ['u2.reduction']],
    ['Derive the formulas', ['u2.derive-cauchy']],
  ] },
  { ch: '2.8', title: 'Higher-order equations and annihilators', stages: [
    ['Order n', ['u2.order-count', 'u2.third-order', 'u2.abel', 'u2.rail-wheel']],
    ['Annihilators', ['u2.annihilate', 'u2.annihilator-trial', 'u2.annihilator-ivp']],
    ['Derive the formulas', ['u2.derive-third']],
  ] },

  { ch: '3.1', title: 'Fourier coefficients', stages: [
    ['Period, mean and parity', ['u3.period', 'u3.mean', 'u3.parity']],
    ['Coefficients', ['u3.coefficient', 'u3.drive-filter']],
    ['Derive the formulas', ['u3.derive-coefficient']],
  ] },
  { ch: '3.2', title: 'Convergence and periodic forcing', stages: [
    ['Convergence at jumps', ['u3.jump-value', 'u3.gibbs', 'u3.series-operation']],
    ['A periodic force', ['u3.periodic-resonance', 'u3.mount-harmonic']],
    ['Derive the formulas', ['u3.derive-harmonics']],
  ] },
  { ch: '3.3', title: 'Steps and impulses', stages: [
    ['What an impulse does', ['u3.step-vs-impulse', 'u3.delta-weight', 'u3.soft-hammer']],
    ['Responses from rest', ['u3.impulse-response', 'u3.step-response', 'u3.tap-test']],
    ['Derive the formulas', ['u3.derive-impulse']],
  ] },
  { ch: '3.4', title: 'Convolution', stages: [
    ['What convolution means', ['u3.convolution-unit', 'u3.integration-convolution']],
    ['Convolve an input', ['u3.rc-history', 'u3.sensor-lag', 'u3.sin-convolution']],
    ['Derive the formulas', ['u3.derive-convolution']],
  ] },
  { ch: '3.5', title: 'Transform rules', stages: [
    ['Shift in s', ['u3.transform', 'u3.power-shift']],
    ['Delay in t', ['u3.delay-transform', 'u3.delay-rule']],
    ['More rules', ['u3.t-rule', 'u3.periodic', 'u3.rule-match']],
    ['Derive the formulas', ['u3.derive-pulse']],
  ] },
  { ch: '3.6', title: 'Inverse transforms and initial-value problems', stages: [
    ['Partial fractions', ['u3.residue', 'u3.inverse-poles']],
    ['Solve with a transform', ['u3.first-ivp', 'u3.motor-load', 'u3.initial-pulse', 'u3.heater-cycle']],
    ['Choose the method', ['u3.choose-method']],
    ['Derive the formulas', ['u3.derive-ivp']],
  ] },
  { ch: '3.7', title: 'Transfer functions and poles', stages: [
    ['The transfer function', ['u3.transfer', 'u3.transfer-state']],
    ['Poles and tuning', ['u3.poles', 'u3.radio-tuning', 'u3.ring-poles']],
    ['Derive the formulas', ['u3.derive-transfer']],
  ] },

  { ch: '4.1', title: 'Systems and eigenvalues', stages: [
    ['From an equation to a system', ['u4.companion', 'u4.tank-system']],
    ['Eigenvalues, then eigenvectors', ['u4.roots', 'u4.eigenline']],
    ['Derive the formulas', ['u4.derive-eigen']],
  ] },
  { ch: '4.2', title: 'Normal modes', stages: [
    ['Split a motion into modes', ['u4.mode-weights', 'u4.mode-mixture']],
    ['Find the modes, then the motion', ['u4.mode-frequencies', 'u4.frame-stiffness', 'u4.coupled-state']],
    ['Derive the formulas', ['u4.derive-modes']],
  ] },
  { ch: '4.3', title: 'Phase portraits and matrix exponentials', stages: [
    ['Read the portrait', ['u4.trace-det', 'u4.zero-roots', 'u4.repeated-basis']],
    ['The matrix exponential', ['u4.fundamental', 'u4.exponential-entry', 'u4.jordan', 'u4.matrix-ivp']],
    ['Derive the formulas', ['u4.derive-rotation']],
  ] },
  { ch: '4.4', title: 'Equilibria and linearization', stages: [
    ['Find the equilibria', ['u4.prey-equilibrium']],
    ['Linearize there', ['u4.jacobian', 'u4.saddle-rate', 'u4.prey-cycle', 'u4.clock-length']],
    ['What linearization cannot decide', ['u4.hyperbolic', 'u4.cubic-radius']],
    ['Derive the formulas', ['u4.derive-prey']],
  ] },
  { ch: '4.5', title: 'Limit cycles and the pendulum clock', stages: [
    ['Attracting cycles', ['u4.cycle-vs-centre', 'u4.cycle-radius', 'u4.clock-drive']],
    ['What a plane cannot show', ['u4.chaos-scope']],
    ['Application: a pendulum clock', ['u4.pendulum-period', 'u4.clock-model']],
    ['Derive the formulas', ['u4.derive-cycle', 'u4.derive-rod']],
  ] },
];

export const CHAPTER_ORDER = CHAPTERS.map((c) => c.ch);
export const CHAPTER_TITLES = Object.fromEntries(CHAPTERS.map((c) => [c.ch, c.title]));

/** "1.1–1.7": the chapters of unit n, as the headings print them. */
export const chapterSpan = (n) => {
  const list = CHAPTER_ORDER.filter((ch) => ch.startsWith(`${n}.`));
  return `${list[0]}–${list.at(-1)}`;
};

const PLACE = new Map();
for (const { ch, stages } of CHAPTERS) {
  stages.forEach(([name, ids], index) => {
    for (const id of ids) PLACE.set(id, { ch, rank: PLACE.size, stage: { name, index } });
  });
}

/** The chapter a problem is in, or null for a problem that is not on the path. */
export const chapterOf = (id) => PLACE.get(id)?.ch ?? null;
/** Where a problem sits on the whole path. */
export const sequenceRank = (id) => PLACE.get(id)?.rank ?? Infinity;
/** The stage a problem belongs to: { name, index }. */
export const stageOf = (id) => PLACE.get(id)?.stage ?? null;
