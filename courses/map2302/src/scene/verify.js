/**
 * The second method for m x″ + c x′ + k x = F(t): step the equation by RK4, and step the energy
 * account beside it. Returns the largest relative gap from the closed form's x and v.
 */
import { integrate } from '@flux/subjects/math/ode.js';

export function checkMotion({ m, c, k, F = () => 0, x0, v0, t }, got, n = 2048) {
  const energy = (x, v) => (m * v * v + k * x * x) / 2;
  // The third entry is what the force puts in less what the damper takes out.
  const { end } = integrate((T, [x, v]) => [v, (F(T) - c * v - k * x) / m, F(T) * v - c * v * v], 0, [x0, v0, 0], t, n);
  const w = Math.sqrt(k / m);
  const size = Math.max(Math.abs(x0), Math.abs(v0) / w, Math.abs(got.x), Math.abs(got.v) / w, 1e-12);
  const E = energy(size, size * w);
  return Math.max(Math.abs(got.x - end[0]) / size, Math.abs(got.v - end[1]) / (size * w), Math.abs(energy(x0, v0) + end[2] - energy(got.x, got.v)) / E);
}
