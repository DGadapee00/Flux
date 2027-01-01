const P = (name, statement, cue, family) => ({ name, statement, cue, family });
export const PRINCIPLES = {
  postulate: P('The two postulates', 'Physics is the same in every coasting frame, and light goes at c in all of them.', 'Someone asks what a crew notices in their own ship.', 'Relativity'),
  dilation: P('Moving clocks run slow', 'Δt = γΔτ. Proper time is read on one clock that is at both events.', 'One clock and two events, or a lifetime in flight.', 'Relativity'),
  contraction: P('Moving lengths shrink', 'L = L₀/γ along the motion, and nothing across it.', 'The length of something that passes you.', 'Relativity'),
  simultaneity: P('“At the same time” depends on the frame', 'Events together in one frame are γvL/c² apart in another. The one ahead comes first.', 'Two events far apart, and the words “at once”.', 'Relativity'),
  lorentz: P('The Lorentz transformation', 'x′ = γ(x − vt) and t′ = γ(t − vx/c²).', 'One event and two observers.', 'Relativity'),
  interval: P('The interval is the same for all', 's² = (ct)² − x². Its sign says whether one event can cause the other.', 'Two events, and a question about order or cause.', 'Relativity'),
  twins: P('The straight path takes the most time', 'Add Δt/γ along each path. The one that turns back ages less.', 'A trip out and back.', 'Relativity'),
  addspeeds: P('Speeds do not add plainly', 'w = (u + v)/(1 + uv/c²). It never passes c.', 'Something is fired from, or seen from, a fast thing.', 'Relativity'),
  doppler: P('The Doppler shift of light', 'λ seen over λ sent is √((1 + β)/(1 − β)) for a source that leaves.', 'A moving lamp, or signals at a steady rate.', 'Relativity'),
  momentum: P('Momentum is γmv', 'It has no upper limit, though the speed does.', 'A fast particle in a magnet or a crash.', 'Momentum and energy'),
  energy: P('E² = (pc)² + (mc²)²', 'E = γmc² = K + mc², and v/c = pc/E.', 'Two of energy, momentum, mass and speed are known.', 'Momentum and energy'),
  massenergy: P('Mass is energy at rest', 'ΔE = Δm c², for energy of any kind.', 'Something gives off energy, or falls apart.', 'Momentum and energy'),
  invariant: P('The mass of a system', 'M² = E² − p², with the totals of all the parts.', 'A collision that makes something, or a lump that forms.', 'Momentum and energy'),
};
