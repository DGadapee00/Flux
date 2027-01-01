export const PRINCIPLES = {
  sightline: { name: 'Two lines of sight cross at the planet', statement: 'Look at one point from two places. The triangle gives the distance.', cue: 'Directions in the sky, and a distance to find.', family: 'Orbits' },
  synodic: { name: 'Meetings depend on the difference of rates', statement: '1/S = 1/P₁ − 1/P₂.', cue: 'How often two planets line up, or a launch chance.', family: 'Orbits' },
  kepler2: { name: 'Equal areas in equal times', statement: 'Angular momentum is kept, so closer means faster. At the two ends, r₁v₁ = r₂v₂.', cue: 'Two places on one orbit.', family: 'Orbits' },
  kepler3: { name: 'Kepler’s third law', statement: 'P² = a³ round the Sun, in years and AU. In general M = 4π²r³/(GP²).', cue: 'A period and a size, or a mass to weigh.', family: 'Orbits' },
  visviva: { name: 'Speed from energy', statement: 'v² = GM(2/r − 1/a).', cue: 'A speed at a known distance on a known orbit.', family: 'Orbits' },
  transfer: { name: 'Half an ellipse', statement: 'A trip between two circles takes half the period of an ellipse that touches both.', cue: 'A ship that coasts from one planet to another.', family: 'Orbits' },
  escape: { name: 'Escape speed', statement: 'v = √(2GM/r), which is √2 times the circular speed.', cue: 'Something that leaves for good.', family: 'Orbits' },
  tide: { name: 'A tide is a difference of pulls', statement: 'It goes as M/d³, and stretches a body along the line to the thing that pulls.', cue: 'Two sides of one body, or something coming closer.', family: 'Gravity on a body' },
  locking: { name: 'Tides move moons', statement: 'A bulge that runs ahead pushes a moon out. A bulge that lags pulls it in.', cue: 'A spin and an orbit that keep different times.', family: 'Gravity on a body' },
  roche: { name: 'The Roche limit', statement: 'Closer than 2.44 R(ρ_p/ρ_m)^(1/3), a body held only by gravity comes apart.', cue: 'A moon, comet or ring close to a planet.', family: 'Gravity on a body' },
  hill: { name: 'The Hill sphere', statement: 'r_H = a(m/3M)^(1/3). Moons are safe out to about half of it.', cue: 'Two bodies that both want the same moon.', family: 'Gravity on a body' },
  resonance: { name: 'Small pushes in time add up', statement: 'When two years make a simple ratio, meetings fall at the same places.', cue: 'A ratio of periods, a gap or an edge.', family: 'Gravity on a body' },
};
