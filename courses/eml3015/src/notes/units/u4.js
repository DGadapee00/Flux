/** Unit 4 notes: Euler across bends, Bernoulli EGL/HGL, cavitation, and flow meters. */
export default {
  exam: 'u4',
  title: 'Bernoulli, energy line, and flow measurement',
  chapters: '4.1–4.3',
  file: 'u4-bernoulli.html',
  load: () => import('../content/u4-bernoulli.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Euler’s equation across a bend', lab: 'bend', ch: ['4.1'], topics: ['euler'], home: true },
    { id: 's2', n: 2, title: 'Bernoulli, EGL/HGL, and cavitation', lab: 'bernoulli', ch: ['4.2'], topics: ['bernoulli'], home: true },
    { id: 's3', n: 3, title: 'Flow measurement: Venturi, orifice, and Pitot', lab: 'flowmeter', ch: ['4.3'], topics: ['flowmeter'], home: true },
    { id: 's4', n: 4, title: 'Formula sheet', lab: null, ch: [] },
  ],
};
