# MAP 2302 refactor: the solution is the scene

Status: built. The owner approved it on 21 Dec 2026, and all four stages were done by 22 Dec 2026. The
text below is the design as it was approved.

## Why

The owner likes the labs in PHY 2049. They feel refined, and the picture is the physics. The MAP
labs do not. They draw props, such as a coffee pot with steam and a clock face, and put the maths in
a small graph in the corner. The owner also finds the examples of little use.

A review of the course agrees:

- About 17 of the 74 worked examples involve a real thing. Unit 2 has 3 of 23.
- 11 practice problems reuse an equation that the notes already solved.
- 5 of the 24 labs are one curve with dots that only show two methods agree.
- No MAP lab can be turned in 3D, and 14 hide their motion behind a checkbox.

The trial lab in `courses/map2302/trial/spring/` shows the new look. The owner approved it.

## Goals

1. Every lab meets the standard the trial set.
2. Every chapter has one real situation, used in its notes, its practice and its lab.
3. Everything that teaches nothing is gone from the screen.
4. The course still covers every section on the UNF MAP 2302 schedule.

**Not goals:** new topics, a new practice engine, changes to other courses, or changes to the linking
text between notes sections (`2026-11-26-map2302-story-design.md`), beyond names that change.

**This fails if** a lab turns in 3D for show, a situation is a story pasted on an equation, or exam
practice gets thinner. MAP 2302 exams ask for bare equations too, so some stay.

## Approaches

- **A. One unit at a time, labs and examples together (recommended).** Unit 2 goes first because it is
  the weakest and the trial lab belongs to it. The owner reviews each unit before the next starts. The
  course has two looks until the last unit is done.
- B. All the labs first, then all the examples. The look changes sooner. But examples open in labs, so
  each lab would be wired up twice.
- C. A new course beside the old one. The old one stays whole until the end. But every shared fix would
  be made twice, and saved progress would have to be moved.

## The lab standard

A lab is done when all of these hold.

1. **The solution is the main picture.** It fills the free space. There is no second small graph of the
   same curve.
2. **You act on the thing itself.** You drag the mass, the wheel or the starting point. The sliders are
   for constants.
3. **It moves when it opens.** There is no "Animate" checkbox. Play, pause and quarter speed are there.
   A device set to reduce motion opens it paused.
4. **3D has a job.** The third axis carries a quantity. Turning the scene gives two pictures the course
   teaches by name. A lab with no such axis stays flat.
5. **One colour, one meaning** across the equation, the sliders and the picture.
6. **Live values sit on the picture**, few enough that none overlap at 390 px.
7. **What happens next is shown.** The past is bright and the future is faint. The future redraws as you
   drag.
8. **No props.** An object is drawn only when it is the thing being modelled.
9. **No checking on screen.** RK4 values and "closed form against RK4" dots move to the tests, which
   still run them on every scenario.

Two rules come from the course around the lab:

- **Practice stays blind.** The curve, the future and the live values are on the answer layer, so an
  open problem never shows its own answer.
- **An example opens at its answer.** Opening one sets the starting state, runs to the time in the
  question and pauses there.

## The labs: 24 become 20

"Turn it" names the two flat pictures a 3D lab becomes. Where a lab keeps its id, links to it still
work. A link to a retired lab opens the lab that took over its topic.

### Unit 1: 7 become 6

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Slope field (`slope-field`) | Rebuild. Takes in Euler steps, homogeneous and Bernoulli equations. | Drag the starting point and the solution follows. Euler steps are drawn on the same field. | Flat |
| Harvested fishery (`phase-line`) | Rebuild | Fish stock against time, with the harvest rate as depth. Past the critical harvest, the surface falls away. | Time graph, or equilibria against harvest |
| Heat through a day (`first-order-response`) | Rebuild. Takes in the building and the cooling lab. | Outdoor and indoor temperature as two turning arrows that trace coils in time. | Time graph, or the two arrows with the lag between them |
| Level curves (`exact-substitution`) | Rebuild | The function F as a landscape. A solution walks along it at one height. | The map from above, or the landscape |
| Two tanks (`first-order-models`) | Rebuild around the tanks | Salt in each tank against time. Drag the salt at the start. | Time graph, or tank 2 against tank 1 |
| Skydiver (new) | Split from `first-order-models` | Speed and height against time, with the weight and drag arrows. Drag the moment the parachute opens. | Speed graph, or speed against height |

Retired: `euler` and `coffee`. Cooling is the building's equation with a steady outdoor temperature, so
it becomes a scenario there.

### Unit 2: 7 become 6

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Mass on a spring (`oscillator`) | The trial, moved into the course | As built | Time graph, or phase portrait |
| Machine on a mount (`resonance`) | Rebuild. Takes in variation of parameters. | An unbalanced machine shakes its mount. Motions for many speeds stand side by side. A second mode takes any force and adds up its small pushes. | Time graph, or the resonance curve |
| Car suspension (`suspension`) | Rebuild | The road runs under the wheel and the body rides over it. Drag the bump. | Flat |
| Series circuit (`rlc`) | Rebuild on the spring's scene | Charge and current against time. | Time graph, or phase portrait |
| Pipe wall (`cauchy-euler`) | Rebuild | A cut pipe carrying hot fluid under pressure. Temperature or stress is the height across its wall. | Profile through the wall, or the cut face |
| Rail on ballast (`higher-order`) | Rebuild | A rail bends under a wheel you can drag. Four conditions fix the curve. | Flat |

Retired: `variation`.

The pipe wall suits Cauchy–Euler equations. Its temperature equation \(r^2T''+rT'=0\) has a double root,
which is where the logarithm comes from. Its displacement equation \(r^2u''+ru'-u=0\) has the roots 1 and
\(-1\). Complex roots stay as a method example.

The rail suits higher-order equations. \(EIy''''+ky=0\) has two complex pairs, and it is how real track is
analysed.

### Unit 3: 5 become 4

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Fourier synthesis (`fourier`) | Rebuild | Harmonics stand in a row by frequency, with their sum in front. | The wave in time, or its spectrum |
| Hammer tap (`laplace`) | Rebuild. Takes in the delay and repeat rules. | Tap a structure, or push it from a set time. The response starts there. | Time graph, or phase portrait |
| Memory (`convolution`) | Rebuild | Each moment of input leaves its own fading response. They stand side by side, and their sum is the output. | Output in time, or the weights on the past |
| Radio tuner (`radio-tuner`) | Rebuild | The size of the transfer function as a landscape. Each pole is a peak you can drag. | The poles from above, or the tuning curve |

Retired: `laplace-rules`. The transform rules are algebra, so the notes and practice teach them.

### Unit 4: 5 become 4

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Phase portrait (`phase-portrait`) | Rebuild | Drop points anywhere and they flow. Time is the depth. | Phase portrait, or time graph |
| Two-storey frame (`normal-modes`) | Rebuild | Pull a floor and let go. The motion splits into its two modes. | Floor against floor, or time graph |
| Linearization (`linearize`) | Rebuild around the pendulum and the predators | The true path and the linear one start together and drift apart. | Phase portrait, or time graph |
| Pendulum clock (`clock-pendulum`) | Rebuild. Takes in the limit cycle. | Energy as a landscape over angle and speed. Friction drains it, the clock's push restores it, and every start ends on one loop. | Phase portrait, or time graph |

Retired: `limit-cycle`. The clock's steady swing is a limit cycle, so the idea gets its real example.

## One situation per chapter

| Chapter | Situation |
|---|---|
| 1.1 Solutions and separation | A tank draining through a hole |
| 1.2 Existence, uniqueness, Euler | The same tank: once it is empty, you cannot tell when it emptied |
| 1.3 Linear equations | Dosing a water tank whose volume changes |
| 1.4 Sinusoidal inputs | A building through a day |
| 1.5 Autonomous equations and cooling | A harvested fishery, and a hot steel part cooling in air |
| 1.6 Exact equations and substitutions | Following one temperature across a heated plate |
| 1.7 Tanks and falling bodies | Two tanks in series, and a skydiver |
| 2.1 Roots and initial data | A mass on a spring |
| 2.2 Damping | A door closer, and measuring damping from a ring-down |
| 2.3 Exponential response | A machine mount while the machine starts |
| 2.4 Gain and resonance | A washing machine passing through its spin speeds |
| 2.5 Suspensions and circuits | The cited car spring, and a charged capacitor |
| 2.6 Variation of parameters | The mount under a force recorded in a test |
| 2.7 Cauchy–Euler | Temperature and stress in a pipe wall |
| 2.8 Higher order | A rail under a wheel, and a loaded beam |
| 3.1 Fourier coefficients | The square wave from a switching motor drive |
| 3.2 Convergence and periodic forcing | That drive shaking a mount at its third harmonic |
| 3.3 Steps and impulses | A hammer tap test |
| 3.4 Convolution | A sensor that lags what it measures |
| 3.5 Transform rules | A heater that switches on late and then cycles |
| 3.6 Inverse transforms | A motor started from rest, then loaded |
| 3.7 Transfer functions | The radio-clock tuner |
| 4.1 Systems and eigenvalues | The two tanks again, as one system |
| 4.2 Normal modes | A two-storey frame |
| 4.3 Portraits and matrix exponentials | A balancing robot, falling and held up |
| 4.4 Linearization | A pendulum near its lowest point, and predators and prey |
| 4.5 Limit cycles | A pendulum clock |

Any measured number, such as a rail stiffness or a skydiver's speed, comes from a source that is opened
and read before it is cited. Any other number is labelled as chosen.

## Worked examples

- An example is either a **situation** or a **method** example, and its tag says which.
- A situation example asks something a person would want to know. Its answer says what the number means.
- Each method keeps one bare example, so exam practice stays.
- At least half the examples in each unit are situations.
- The step-by-step shape from November stays.

Unit 2 goes from 23 examples to 22. 14 are situations and 8 are method examples:

| Now | Becomes |
|---|---|
| Two data select two weights | Mass on a spring |
| Extra damping; energy loss | Door closer; ring-down |
| Resonance at a repeated root; polynomial input | Both stay as method examples |
| Periodic response; scaling; growing envelope | The washing machine: steady shake, double the unbalance, no damping |
| Eibach spring, both | Stay |
| Charged capacitor | Stays |
| sec t; \(e^t/t\) | Both stay as method examples |
| An answer left as an integral | The mount under a recorded force |
| Distinct roots; repeated root | Pipe stress; pipe temperature |
| Complex indicial roots; reduction of order | Both stay as method examples |
| Three real roots; annihilator | Both stay as method examples |
| A real root and a complex pair | Rail under a wheel |
| A repeated complex pair | Loaded beam |
| Third order with sec t | Archived |

Unit 1 goes from 23 examples to 24. 12 are situations and 12 are method examples:

| Now | Becomes |
|---|---|
| An integral is an exact solution; a negative branch; the interval | Stay as method examples |
| Finite cumulative growth | How long a tank takes to drain |
| Waiting at zero | The tank is empty: when did it empty? |
| Resolving decay | Stays as a method example |
| A ramp has a lag | A thermometer in warming water |
| A variable coefficient | Stays as a method example |
| Concentration follows current volume | Dosing a tank while it fills |
| A reciprocal phasor; gain and transient | Both stay as method examples |
| Two equilibria can disappear | The fishery, below and above its limit |
| Half the excess; a new ambient | A steel part cooling: indoors, then moved outdoors |
| Doubling initial data | Stays as a method example |
| A potential through the origin | Following one temperature across a plate |
| A factor of x; the ratio y/x; a Bernoulli pole | Stay as method examples |
| Salt passes downstream; a building lags the weather | Two rinse tanks; the building |
| Linear drag from rest | Stays as a method example |
| A skydiver near terminal speed | The skydiver, and a new one: opening the parachute |

Unit 3 goes from 15 examples to 18. 10 are situations and 8 are method examples:

| Now | Becomes |
|---|---|
| A square wave from rotating harmonics | The frequencies inside a motor drive, and a new method example: a sawtooth |
| A corner is not a jump | The current is smoother than the voltage |
| The third harmonic matters | A slow shake that finds the resonance |
| The mass does not teleport | One tap with a hammer |
| A step response takes time | Putting a load on the mount |
| A capacitor remembers an earlier pulse | A probe that is always late, and a new method example: a convolution by hand |
| A transformed RC step | A heater that comes on late |
| Two poles with opposite residues | Stays as a method example |
| Delayed input does not delay existing motion | Stays as a method example, with a new situation: starting a motor, then loading it |
| A critically damped pulse | Stays as a method example |
| Narrow tuning has a transient cost | Sharp tuning is slow tuning |
| The transform of t sin 2t; a power times a decay; a delayed parabola | All stay as method examples |
| A square wave | A heater on a timer |

In practice, `delay-rule` and `periodic` keep their ids, because the skill is the same. They are now a
valve on a pipe and a heater on a timer.

Unit 4 goes from 13 examples to 22. 13 are situations and 9 are method examples:

| Now | Becomes |
|---|---|
| One equation, two coordinates | Stays as a method example, with a new situation: two tanks in one vector |
| Match the direction to the rate | Stays as a method example, with a new situation: what the two tanks have in common at the end |
| One displaced mass excites two modes | The roof is pulled and let go, and a new one: a soft ground floor |
| Unequal masses need unequal mode vectors | Stays as a method example |
| Same roots, different geometry | Stays as a method example, with a new situation: a balancing robot, falling and held up |
| Growth and rotation together | Stays as a method example, with a new situation: a shove at the robot |
| Coexistence and its nearby orbit | Predators and prey near balance |
| The omitted term leaves a measurable difference | Stays as a method example, with a new situation: a pendulum let go from 60° |
| The same centre can conceal repulsion | Stays as a method example, with a new situation: air drag that the Jacobian cannot see |
| Different starts approach one orbit | Stays as a method example, with a new situation: the push that sets the swing |
| A driven pendulum has an extra state | Two shaken pendulums, half a degree apart |
| Large amplitude delays the teaching pendulum | Stays as a method example, with a new situation: what a wider swing costs a clock |
| Damping requires a sustaining input | The weight has run down |

In practice, seven problems keep their ids and move to the frame, the robot, the pendulum and the clock.
Four are new. `clock-length` moves to chapter 4.4, because a clock's length comes from linearizing it.

## Practice

- The 11 repeats are replaced. The new problems ask you to **choose the method** or **write the
  equation** from a description, then solve it. The engine can already mark both.
- The repeats are, in Unit 1, `exact-level`, `factor-solve`, `homogeneous` and `bernoulli`. In Unit 2,
  `vop-secant`, `vop-repeated`, `cauchy-euler`, `reduction` and `annihilator-ivp`. In Unit 3,
  `delay-rule` and `periodic`.
- Each chapter has at least one problem about its own situation.
- Every problem whose answer a lab can show opens that lab. Problems on pure algebra open none.
- The 29 derivations stay.

**Saved progress is kept.** A problem that asks for the same skill in a new setting keeps its id. A
problem that asks for something different gets a new id, so nothing shows as mastered that was not.

## How it is built

- The parts of the trial that repeat move to `courses/map2302/src/scene/`: ruled planes, the past and
  future curve, the camera views, the drag, and the label rules. Each lab supplies its equation, its
  object and its axes.
- MAP keeps the math shell, so the header, Practice, Notes and predictions work as they do now. Any
  shell change is opt-in, so MAC 2311 and MAC 2313 look the same.
- Each lab still gives a closed form and a numeric second method, and `labs-check` still compares them.
- The Unit 1 cooling numbers, now set in a coffee server, move to the steel part.
- Retired labs, examples and problems move to `docs/history/map2302-refactor-2026-12/`. Nothing is
  deleted. The trial folder moves there once its lab is in the course.
- Tests that pin the old lists change with them: the Unit 1 lab list in `spine.test.mjs`, the lab named in
  each `syllabus.js` row, the counts in `scorecard.test.js`, and the rule that every example opens in a
  lab. That last rule becomes: every situation example opens in a lab.
- Every unit still needs one lab about a real device. In Unit 1 the skydiver takes over from the coffee.
- `standard: false` stays. Only the owner changes it.

## Order

1. **Foundation.** Move the shared parts out of the trial. Put Mass on a spring into the course, working
   with Practice, Notes and predictions.
2. **Unit 2.** Labs, examples and practice. Then stop for the owner's review.
3. **Unit 1**, then **Unit 3**, then **Unit 4**, each with the same review stop.
4. **Clean up.** README, provenance, and a last pass over the whole course.

Each stage leaves the course working and is pushed to the working branch. Nothing goes to `main`, which
publishes the site, until the owner says so.

## Checks for each stage

- `npm test`, `npm run build` and `node packages/checks/raw.mjs`.
- `npm run smoke` and the course's browser checks.
- New automatic checks: labels do not overlap at 390 and 1280 px, a problem does not show its answer
  before it is solved, and every UNF section still has notes, a lab and practice.
- Screenshots at 390×844 and 1280×800 in light and dark, each one looked at.
- A lab that cannot hold a steady frame rate on the owner's phone is simplified. The test browser here is
  too slow to judge that, so the owner's review does.

## Left to the builder

The wording, the exact numbers, the camera angles, the scenario lists and the predictions.

## Calls made here, for the owner to check

1. **The coffee server is retired.** The owner chose it on 1 November, along with the suspension, the
   radio tuner and the pendulum clock. The other three stay, without their props.
2. **Three labs stay flat:** the slope field, the suspension and the rail. A third axis would have no job.
3. **About half the examples stay as bare equations at most.** That is for the exams.
4. **Unit 2 goes first**, not Unit 1.
