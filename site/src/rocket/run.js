import { FLANGE as F } from '@flux/subjects/design/flange.js';

/** The proof and leak test: [share of the time, psi, cold 0 to 1]. */
export const RUN = [[0, 0, 0], [0.16, 0, 0.8], [0.22, 250, 0.8], [0.3, 250, 0.8], [0.36, 500, 0.8], [0.44, 500, 0.8], [0.51, 750, 0.8], [0.7, 750, 0.8], [0.76, 500, 0.8], [0.93, 500, 0.8], [1, 0, 0.75]];
export const chartX = (t) => 56 + t * 680;
export function testAt(t) {
  const i = Math.max(1, RUN.findIndex(([at]) => at >= t));
  const [a, b] = [RUN[i - 1], RUN[i]];
  const s = (t - a[0]) / (b[0] - a[0]);
  const psi = a[1] + s * (b[1] - a[1]);
  const cold = a[2] + s * (b[2] - a[2]);
  const [name, what] = t <= 0.16 ? ['Chill.', 'Liquid nitrogen brings it down to −320 °F, colder than it will fly.']
    : t < 0.51 ? ['Raise.', 'The pressure goes up in steps, with everyone out of the room.']
      : t <= 0.7 ? ['Proof.', `${F.proofFactor} times the most it sees in use, held for five minutes.`]
        : t <= 0.93 ? ['Leak check.', `Back to ${F.maximum} psi. A detector sniffs for helium round the seal.`]
          : ['Vent.', 'The pressure comes off before anyone walks in.'];
  return { psi, cold, name, what };
}
