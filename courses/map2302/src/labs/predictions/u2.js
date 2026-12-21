export default {
 oscillator:[
 {id:'os-over',scenario:'critical',ask:'Double the damping c from 8 to 16 for the same release from rest. Half a second later, how much displacement is left?',apply(s){s.c=16;},watch:[{id:'x',label:'displacement left at 0.5 s',get:c=>c.x}],mode:'dir',expect:{x:'bigger'},why:'Extra damping creates a slow real mode. For this release it leaves more displacement half a second later. More damping is not always a faster return.'},
 {id:'os-cross',scenario:'critical',ask:'Throw the critically damped mass at −2 m/s from 25 cm. Has it crossed the middle half a second later?',apply(s){s.v0=-2;},watch:[{id:'cross',label:'is x(0.5)<0?',get:c=>c.x<0}],mode:'bool',expect:{cross:true},why:'Here x=(0.25−t)e^(−4t). It crosses zero at t=0.25 s. Critical damping stops repeated swings. It does not forbid one crossing.'},
 ],
 resonance:[
 {id:'re-fast',scenario:'damped',ask:'The mount’s natural frequency is 25 rad/s. Speed the drive up from 15 to 50 rad/s with a push of the same strength. What happens to the settled size of the shake?',apply(s){s.w=50;},watch:[{id:'A',label:'settled size',get:c=>c.amplitude}],mode:'dir',expect:{A:'smaller'},why:'Far above ω₀ the mass cannot follow the push. At 50 rad/s it moves less than it does at 15. A soft mount puts ω₀ well below the running speed for this reason.'},
 {id:'re-peak',scenario:'damped',ask:'Raise the damping c from 320 to 1600 N s/m. Is the worst speed still 25 rad/s, the natural frequency?',apply(s){s.c=1600;},watch:[{id:'atNatural',label:'is the peak within 1% of ω₀?',get:c=>Math.abs(c.peakFrequency/c.wn-1)<0.01}],mode:'bool',expect:{atNatural:false},why:'The peak sits at √(k/m−c²/(2m²)). At c=1600 that is 17.7 rad/s. With c above 2263 there is no peak at all.'},
 ],
 suspension:[
 {id:'su-relative',scenario:'bump',ask:'Double the prescribed bump height from 0.05 to 0.10 m in the linear model. Does body displacement double at the same time?',apply(s){s.B*=2;},watch:[{id:'x',label:'body displacement',get:c=>c.x}],mode:'factor',expect:{x:2},why:'With zero initial data, both k r and c r′ double. Linearity doubles the full transient, not only a steady amplitude. The model still omits bump stops and nonlinear shock force.'},
 {id:'su-ground',scenario:'washboard',ask:'For the periodic road scenario, is body motion guaranteed to remain below the road amplitude?',apply(s){s.w=Math.sqrt(s.k/s.m);},watch:[{id:'small',label:'is the sampled body position below the road amplitude?',get:(c,s)=>Math.abs(c.x)<s.B}],mode:'bool',expect:{small:false},why:'Near the body mode, base excitation can amplify motion. Isolation is frequency dependent. A stiffer spring or weaker damper does not guarantee a smoother ride.'},
 ],
 rlc:[
 {id:'rl-charge',scenario:'ring',ask:'At the initial instant, the capacitor is charged and current is zero. Is its stored electric energy zero?',apply(s){s.t=0;},watch:[{id:'empty',label:'is the stored energy zero?',get:c=>c.energy<1e-14}],mode:'bool',expect:{empty:false},why:'Zero current says q′=0 at that instant. Capacitor energy q²/(2C) is positive when q is nonzero.'},
 {id:'rl-frequency',scenario:'ring',ask:'Increase R from 40 to 100 Ω while L and C stay fixed. What happens to the undamped natural frequency?',apply(s){s.R=100;},watch:[{id:'wn',label:'ωn=1/√(LC)',get:c=>c.wn}],mode:'dir',expect:{wn:'same'},why:'R changes damping and the damped oscillation frequency. The undamped natural frequency depends only on L and C.'},
 ],
 variation:[
  {id:'vp-edge',scenario:'secant',ask:'Move t from 1.2 to 1.5, closer to π/2 where sec t blows up. What happens to y?',apply(s){s.t=1.5;},watch:[{id:'y',label:'y(t)',get:c=>c.y}],mode:'dir',expect:{y:'bigger'},why:'y=cos t ln(cos t)+t sin t. The first term tends to zero and the second to π/2 as t→π/2, so y rises toward about 1.57, even though the forcing is unbounded.'},
  {id:'vp-wronskian',scenario:'repeated',ask:'Move t from 2 to 3. What happens to the Wronskian of eᵗ and teᵗ?',apply(s){s.t=3;},watch:[{id:'W',label:'Wronskian W',get:c=>c.W}],mode:'dir',expect:{W:'bigger'},why:'W=e^(2t) grows. It is never zero, which is why the two functions stay independent and the formulas for u₁′ and u₂′ never divide by zero.'},
 ],
 'cauchy-euler':[
  {id:'ce-middle',scenario:'heat',ask:'The inside is at 300 °C and the outside at 60 °C. Look at the middle of the wall, r = 60 mm. Is it cooler than 180 °C, the average?',apply(s){s.r=0.06;},watch:[{id:'cool',label:'is T(60 mm) below 180 °C?',get:c=>c.T<180}],mode:'bool',expect:{cool:true},why:'T falls with ln r, which drops fastest near the inside. In the middle the wall is at about 160 °C. A flat wall would be at 180.'},
  {id:'ce-thick',scenario:'stress',ask:'Double the outside radius to 160 mm at the same pressure. Does the stress at the inside face halve?',apply(s){s.b=0.16;s.r=0.04;},watch:[{id:'half',label:'is it half of 66.7 MPa or less?',get:c=>c.hoop<=33.4e6}],mode:'bool',expect:{half:false},why:'The inside stress is p(b²+a²)/(b²−a²). It goes from 66.7 to 45.3 MPa. However thick the wall, it cannot fall below the pressure itself.'},
 ],
 'higher-order':[
  {id:'ho-second',scenario:'wheel',ask:'Put a second wheel with the same load 2.8 m from the first. Does the rail under the first wheel sink further?',apply(s){s.gap=2.8;},watch:[{id:'sink',label:'rail under the first wheel',get:c=>c.sink}],mode:'dir',expect:{sink:'smaller'},why:'One wheel lifts the rail a little at βx=π, which is 2.8 m away here. The equation is linear, so the two bends add, and the second wheel’s lift takes some of the sink away.'},
  {id:'ho-reach',scenario:'wheel',ask:'Pack the ballast 16 times stiffer. What happens to the reach 1/β of the bend?',apply(s){s.k*=16;},watch:[{id:'reach',label:'reach 1/β',get:c=>c.reach}],mode:'factor',expect:{reach:0.5},why:'β is a fourth root: β⁴=k/(4EI). Sixteen times the stiffness doubles β, so the bend reaches half as far.'},
 ],
};
