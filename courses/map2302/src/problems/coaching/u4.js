export default {
  "u4.companion": {
    "hints": [
      "Introduce v=x′ before writing a matrix.",
      "Solve the original equation for v′ and read its two coefficients."
    ]
  },
  "u4.roots": {
    "hints": [
      "Form λ²−tr(A)λ+det(A)=0.",
      "Separate the real part from the imaginary magnitude when the discriminant is negative."
    ]
  },
  "u4.eigenline": {
    "hints": [
      "Substitute the stated eigenvalue into A−λI.",
      "One row fixes the missing coordinate; eigenvector length is arbitrary."
    ]
  },
  "u4.matrix-ivp": {
    "hints": [
      "Use e^(At) times the ordered initial vector.",
      "For repeated roots retain the nilpotent t term; for a complex pair retain rotation."
    ]
  },
  "u4.jordan": {
    "hints": [
      "Split A into rI+N with N²=0.",
      "Then exp(Nt)=I+tN; differentiate the product if rate is requested."
    ]
  },
  "u4.mode-weights": {
    "hints": [
      "Write the initial vector as a linear combination of the two mode vectors.",
      "Add the coordinate equations to eliminate the second weight."
    ]
  },
  "u4.jacobian": {
    "hints": [
      "Differentiate the vector field component by component.",
      "Evaluate at the named equilibrium only after taking derivatives."
    ]
  },
  "u4.prey-equilibrium": {
    "hints": [
      "Set both derivatives equal to zero and factor populations.",
      "For coexistence take positive x,y, then set the other two factors to zero."
    ]
  },
  "u4.cubic-radius": {
    "hints": [
      "Differentiate r²=x²+y².",
      "The rotational terms cancel, leaving a separable radial equation."
    ]
  },
  "u4.cycle-radius": {
    "hints": [
      "Set radial growth to zero to find a positive periodic radius.",
      "For the transient use s=r², which satisfies a logistic equation."
    ]
  },
  "u4.clock-length": {
    "hints": [
      "Convert beats to a complete period first.",
      "Solve T=2π√(L/g) for effective length; do not substitute an overall hardware dimension."
    ]
  },
  "u4.pendulum-period": {
    "hints": [
      "Use the conservative energy integral rather than the linearized equation.",
      "Substitute sin(θ/2)=sin(A/2)sin φ to remove the turning-point singularity."
    ]
  },
  "u4.repeated-basis": {
    "hints": [
      "Solve (A−λI)v=0.",
      "A double root does not promise two eigenvectors."
    ]
  },
  "u4.trace-det": {
    "hints": [
      "Use the sum and product of the eigenvalues.",
      "If roots are complex conjugates, their common real part is half the trace."
    ]
  },
  "u4.zero-roots": {
    "hints": [
      "Compute I+tA when A²=0.",
      "Two matrices can share their eigenvalues and still move points differently."
    ]
  },
  "u4.fundamental": {
    "hints": [
      "What is e^(At) at t=0?",
      "Differentiate Φ(t)C, with C a constant matrix."
    ]
  },
  "u4.chaos-scope": {
    "hints": [
      "Count the variables. A drive that depends on t adds one.",
      "“Can” and “must” are different claims."
    ]
  },
  "u4.clock-model": {
    "hints": [
      "A beat is half of a full swing.",
      "The model has all its mass at one point. A real pendulum does not."
    ]
  }
};
