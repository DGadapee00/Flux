/** Unit 6 notes: laminar Poiseuille flow, head loss, pipe networks, pumps, and NPSHa. */
export default {
  exam: 'u6',
  title: 'Internal pipe flow and pumps',
  chapters: '6.1–6.4',
  file: 'u6-pipes.html',
  load: () => import('../content/u6-pipes.html?raw').then((m) => m.default),
  sections: [
    { id: 's1', n: 1, title: 'Laminar Poiseuille flow', lab: 'pipe', ch: ['6.1'], topics: ['poiseuille'], home: true },
    { id: 's2', n: 2, title: 'Darcy-Weisbach head loss and Colebrook', lab: 'headloss', ch: ['6.2'], topics: ['head-loss'], home: true },
    { id: 's3', n: 3, title: 'Parallel pipes and networks', lab: 'network', ch: ['6.3'], topics: ['pipe-network'], home: true },
    { id: 's4', n: 4, title: 'Pump curves, operating point, and NPSHa', lab: 'pump', ch: ['6.4'], topics: ['pump'], home: true },
    { id: 's5', n: 5, title: 'Formula sheet', lab: null, ch: [] },
  ],
};
