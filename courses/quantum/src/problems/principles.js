/** The ideas that decide the problems, in the order the course meets them. */
export const PRINCIPLES = {
  born: { name: 'The area under |ψ|² is a probability', statement: '|ψ|² is a chance per unit length. Add it over a region to get a chance. Over everywhere it gives 1.', cue: 'A chance, a fraction of the runs, or a constant in front of ψ.', family: 'The wave function' },
  average: { name: 'Averages weigh by |ψ|²', statement: 'The average of x is the sum of x times its chance. The spread is √(⟨x²⟩ − ⟨x⟩²).', cue: 'An average over many runs, or a spread.', family: 'The wave function' },
  momentum: { name: 'Momentum is a slope operator', statement: 'p̂ = −iħ d/dx. A state e^(ikx) has the sharp momentum ħk.', cue: 'A momentum or a kinetic energy, and a given ψ.', family: 'The wave function' },
  uncertainty: { name: 'Narrow in x is wide in p', statement: 'Δx Δp ≥ ħ/2, and a Gaussian reaches the limit.', cue: 'A size, and a question about momentum or least energy.', family: 'The wave function' },
  packet: { name: 'A packet moves and spreads', statement: 'It moves at ħk₀/m, and its width grows as σ√(1 + (t/τ)²) with τ = 2mσ²/ħ.', cue: 'A free particle and a time.', family: 'The wave function' },
};
