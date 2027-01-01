/** The ideas that decide the problems, in the order the course meets them. */
export const PRINCIPLES = {
  born: { name: 'The area under |ψ|² is a probability', statement: '|ψ|² is a chance per unit length. Add it over a region to get a chance. Over everywhere it gives 1.', cue: 'A chance, a fraction of the runs, or a constant in front of ψ.', family: 'The wave function' },
  average: { name: 'Averages weigh by |ψ|²', statement: 'The average of x is the sum of x times its chance. The spread is √(⟨x²⟩ − ⟨x⟩²).', cue: 'An average over many runs, or a spread.', family: 'The wave function' },
  momentum: { name: 'Momentum is a slope operator', statement: 'p̂ = −iħ d/dx. A state e^(ikx) has the sharp momentum ħk.', cue: 'A momentum or a kinetic energy, and a given ψ.', family: 'The wave function' },
  uncertainty: { name: 'Narrow in x is wide in p', statement: 'Δx Δp ≥ ħ/2, and a Gaussian reaches the limit.', cue: 'A size, and a question about momentum or least energy.', family: 'The wave function' },
  packet: { name: 'A packet moves and spreads', statement: 'It moves at ħk₀/m, and its width grows as σ√(1 + (t/τ)²) with τ = 2mσ²/ħ.', cue: 'A free particle and a time.', family: 'The wave function' },
  box: { name: 'Half waves that fit', statement: 'Between hard walls kL = nπ, so E goes as n²/L².', cue: 'An electron shut in, and a level or a color.', family: 'Bound states' },
  wall: { name: 'The wave must die away outside', statement: 'Past a wall ψ falls as e^(−κx) with κ = √(2m(V₀−E))/ħ. Only some energies allow it on both sides.', cue: 'A well of finite depth, or a place a ball could not go.', family: 'Bound states' },
  kink: { name: 'A spike fixes the jump in slope', statement: 'A delta well holds one state, with κ = mα/ħ² and E = −ħ²κ²/2m.', cue: 'A very narrow attractive spot.', family: 'Bound states' },
  ladder: { name: 'Equal steps of ħω', statement: 'E = (n + ½)ħω, and the length scale is √(ħ/mω).', cue: 'A spring, a vibration, or the bottom of a smooth valley.', family: 'Bound states' },
  beat: { name: 'Two energies beat', statement: 'A mix of two states repeats after h/(E₂−E₁). A measurement gives one energy or the other.', cue: 'A sum of states, and a question about time or chances.', family: 'Bound states' },
  split: { name: 'A barrier splits the level', statement: 'Two equal wells give an even and an odd state. The gap shrinks as e^(−κw).', cue: 'Two equal places and a barrier between.', family: 'Bound states' },
  edge: { name: 'A change of wavelength reflects', statement: 'At an edge R = ((k − q)/(k + q))². The current in equals the current out.', cue: 'A beam and a sudden change in potential.', family: 'Barriers and scattering' },
  through: { name: 'The wave outlasts the wall', statement: 'Inside, ψ falls with κ = √(2m(V−E))/ħ. What is left at the far edge runs on.', cue: 'Energy below the top of a barrier that ends.', family: 'Barriers and scattering' },
  echo: { name: 'Two echoes can cancel', statement: 'Nothing is turned back when qw = nπ: a whole number of half waves across.', cue: 'Full passage, or a chance that goes up and down with energy.', family: 'Barriers and scattering' },
  thick: { name: 'The exponent decides', statement: 'For a thick wall T goes as e^(−2κw).', cue: 'A tiny chance, a ratio of currents, or a tunnelling microscope.', family: 'Barriers and scattering' },
  share: { name: 'A packet averages over its waves', statement: 'Each wave in the packet passes with its own T. The total chance stays 1.', cue: 'One electron that arrives, and a question about where it may be found.', family: 'Barriers and scattering' },
};
