/** Unit 3 coaching for the problems that came over from unit 2. The others carry their traps in the bank. */
import { D2R, hallPetch, schmidM } from '../bank/u6.js';

export default {
  'u2.5.schmid': {
    traps: {
      s: [
        [($) => ($.ask === 'tau' ? 3 * Math.cos($.phi * D2R) : 1 / Math.cos($.phi * D2R)), 'Both angles count: the shear on the plane is σ cos φ times its area factor, and only cos λ of it lies along the slip direction.'],
        [($) => ($.ask === 'tau' ? 3 / schmidM($) : schmidM($)), 'The Schmid factor turns σ into τ by multiplying: τ_R = mσ. To find the pull, divide the critical shear by m.'],
      ],
    },
  },
  'u2.7.hall-petch': {
    traps: {
      sy: [
        [($) => hallPetch($, 1), 'Put d in metres: k is in MPa√m, so 20 µm is 2 × 10⁻⁵ m.'],
        [($) => hallPetch($, 1e-6, 1), 'The power is −1/2, not −1: σ_y = σ₀ + k/√d.'],
      ],
    },
  },
};
