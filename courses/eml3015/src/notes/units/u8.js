/** Unit 8 notes: open-channel hydraulics, hydraulic jumps, isentropic flow, choking, and shocks. */
export default {
  exam: 'u8',
  title: 'Open-channel and compressible flow',
  chapters: '8.1–8.2',
  file: 'u8-open-compressible.html',
  load: () => import('../content/u8-open-compressible.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Open-channel flow and hydraulic jumps', lab: 'channel', ch: ['8.1'], topics: ['channel'], home: true },
    { id: 's2', n: 2, title: 'Isentropic flow, choking, and normal shocks', lab: 'choked', ch: ['8.2'], topics: ['compressible'], home: true },
    { id: 's3', n: 3, title: 'Formula sheet', lab: null, ch: [] },
  ],
};
