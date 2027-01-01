export const PRINCIPLES = {
  // Unit 1
  modulus: { name: 'Magnitude, distance and dust', statement: 'm − M = 5 log₁₀(d/10 pc) + A. Five magnitudes are 100 times the light.', cue: 'A magnitude seen, one known, and a distance.', family: 'Mapping' },
  census: { name: 'The middle of a crowd', statement: 'The average position of things that circle the center is the center.', cue: 'A count that leans to one side of the sky.', family: 'Mapping' },
  proper: { name: 'Drift, distance and speed', statement: 'v across = 4.74 μd. With the speed along the line of sight it makes a right triangle.', cue: 'An angle per year, or a star that moves.', family: 'Motion' },
  populations: { name: 'Age, orbit and makeup go together', statement: 'Old stars have few heavy elements and tilted orbits. Young ones lie in the disc.', cue: 'Where a star lives, how it moves or what it is made of.', family: 'Mapping' },
  // Unit 2
  reddening: { name: 'Color tells you the dust', statement: 'A_V = 3.1 E(B − V). The color excess gives the magnitudes lost.', cue: 'A star whose color does not fit its lines.', family: 'Gas' },
  stromgren: { name: 'Photons used up', statement: 'Q = (4/3)πR³n²α. Each ionizing photon is matched by one catch.', cue: 'A hot star inside gas.', family: 'Gas' },
  line21: { name: 'The 21 cm line', statement: 'Cold hydrogen shines at 1420.4 MHz. The shift gives its speed.', cue: 'Radio, cold gas, or a frequency near 1420 MHz.', family: 'Gas' },
  pressure: { name: 'Neighbors share a pressure', statement: 'n₁T₁ = n₂T₂ for gases at rest side by side.', cue: 'Two gases in contact, or hot against cold.', family: 'Gas' },
  jeans: { name: 'Gravity against warmth', statement: 'A cloud falls if 2K < |U|, which means M > M_J ∝ T^(3/2) n^(−1/2).', cue: 'A cloud that may or may not fall.', family: 'Gas' },
  // Unit 3
  circle: { name: 'Speed weighs what is inside', statement: 'M(R) = V²R/G, with G = 4.30 × 10⁻⁶ kpc (km/s)² per Sun.', cue: 'A speed and a distance from the center.', family: 'Motion' },
  dark: { name: 'Mass without light', statement: 'The pull needs more mass than the light shows. The rest is dark.', cue: 'A flat rotation curve, or speeds too high for the stars.', family: 'Dark matter' },
  radial: { name: 'Reading speed from inside', statement: 'v = V(R₀/R − 1) sin ℓ in a disc with one speed.', cue: 'A direction in the disc and a radio speed.', family: 'Motion' },
  winding: { name: 'Paint winds, waves last', statement: 'cot i = cot i₀ + Vt/R for paint. A pattern keeps step with stars where V/R = Ω_p.', cue: 'Arms, pitch or a pattern speed.', family: 'Motion' },
  // Unit 4
  crowd: { name: 'How far apart things are', statement: 'With n in each cubic parsec, neighbors are about n^(−1/3) parsecs apart.', cue: 'A number in a volume.', family: 'The center' },
  kepler: { name: 'An orbit weighs the middle', statement: 'M = a³/P², in Suns, AU and years.', cue: 'A path and a time for one lap.', family: 'The center' },
  horizon: { name: 'The size of a black hole', statement: 'r_s = 2GM/c², which is 2.95 km for each Sun.', cue: 'A mass with no light, or a limit on size.', family: 'The center' },
  shadow: { name: 'Light caught by the hole', statement: 'The shadow is 2.6 times as wide as the horizon. Its angle is width over distance.', cue: 'A dark patch, a bright ring, or microarcseconds.', family: 'The center' },
  tide: { name: 'Near side against far side', statement: 'A star is torn at r = R(2M/m)^(1/3).', cue: 'A small body close to a massive one.', family: 'The center' },
  // Unit 5
  sort: { name: 'Shape, color and gas go together', statement: 'Gas makes stars, and young stars are blue. En has n = 10(1 − b/a).', cue: 'A picture, a color or a type.', family: 'Kinds' },
  profile: { name: 'Share of the light', statement: 'Half the light lies inside the half-light radius. A disc holds f = 1 − (1 + x)e^(−x) inside x scale lengths.', cue: 'A size, or light inside a ring.', family: 'Kinds' },
  tully: { name: 'Fast galaxies are powerful', statement: 'W = 2V sin i, and L = 2 × 10¹⁰ (V/200)⁴ Suns.', cue: 'A line width, a tilt, or a spread of speeds.', family: 'Kinds' },
  cepheid: { name: 'A beat gives a power', statement: 'M = −4.0 − 2.4(log P − 1), then m − M = 5 log d − 5 + A.', cue: 'A period and a magnitude.', family: 'Distance' },
  ladder: { name: 'Each step rests on the last', statement: 'Equal brightness: distances differ by 10^(ΔM/5). An error low down moves all above it.', cue: 'Two methods compared, or a standard candle.', family: 'Distance' },
  // Unit 6
  crossing: { name: 'How often galaxies meet', statement: 'Time = distance ÷ speed. One kpc at 1 km/s takes 978 million years.', cue: 'Two galaxies, or a cluster’s width and speed.', family: 'Together' },
  virial: { name: 'A swarm’s speed weighs it', statement: 'M = 5σ²R/G for an even ball that has settled.', cue: 'A spread of speeds and a radius.', family: 'Together' },
  lens: { name: 'Mass bends light', statement: 'θ_E² = (4GM/c²)(D_S − D_L)/(D_L D_S).', cue: 'Arcs, rings or double images.', family: 'Together' },
  friction: { name: 'The wake holds it back', statement: 'T = 1.17 r²V/(ln Λ Gm).', cue: 'A satellite in a dark halo, or a merger.', family: 'Together' },
  // Unit 7
  size: { name: 'A flicker limits the size', statement: 'A source that changes in a time t is no larger than about ct.', cue: 'A time of change, or a point with great power.', family: 'Active galaxies' },
  feed: { name: 'Falling gas shines', statement: 'L = 0.1 Ṁc². One Sun a year gives 1.48 × 10¹² Suns of light.', cue: 'Gas each year, or the light of a quasar.', family: 'Active galaxies' },
  limit: { name: 'Push against pull', statement: 'The most light is 3.28 × 10⁴ Suns for each Sun of mass.', cue: 'A brightness and a black hole’s mass.', family: 'Active galaxies' },
  jet: { name: 'Chasing its own light', statement: 'β_seen = β sin θ/(1 − β cos θ), at most γβ.', cue: 'A blob that seems to outrun light.', family: 'Active galaxies' },
  echo: { name: 'A delay is a size', statement: 'R = c × delay, then M = 4Rv²/G.', cue: 'Two light curves, or clouds with a speed.', family: 'Active galaxies' },
};
