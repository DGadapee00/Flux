export default {
 'phase-portrait':[
 {id:'ph-robot',scenario:'robot',ask:'The robot leans 2.9° with its motor off. Give it a motor that pushes back at p = 16, exactly as hard as gravity pulls. Does it come upright?',apply(s){s.A[2]=0;s.t=1;},watch:[{id:'home',label:'is the lean under 0.1°?',get:c=>Math.abs(c.x)<.1*Math.PI/180}],mode:'bool',expect:{home:false},why:'The pushes cancel, so nothing changes the lean rate. The determinant is 0. It stays leaning until p is larger than 16.'},
 {id:'ph-repeat',scenario:'scalar',ask:'Both eigenvalues are −1 and every direction is a track. Change the top right entry from 0 to 1. The eigenvalues stay −1. Is every direction still a track?',apply(s){s.A[1]=1;},watch:[{id:'complete',label:'every direction a track?',get:c=>c.type==='scalar sink'}],mode:'bool',expect:{complete:false},why:'Now A + I is not zero, and it sends only (1, 0) to zero. One track is left. The other solutions carry a factor t.'},
 ],
 'normal-modes':[
 {id:'nm-mixture',scenario:'roof',ask:'Only the roof is pulled. The floor is let go from its middle. Is only one mode in the motion?',apply(s){s.t=0;},watch:[{id:'single',label:'only one mode?',get:c=>Math.abs(c.slow*c.fast)<1e-12}],mode:'bool',expect:{single:false},why:'The start (0, 30) is 10 × (1, 2) − 10 × (1, −1). Floor 1 starts in the middle because the two modes cancel there, not because they are absent.'},
 {id:'nm-frequency',scenario:'roof',ask:'Pull the roof half as far. What happens to the slow mode’s frequency?',apply(s){s.x20/=2;},watch:[{id:'w1',label:'slow frequency ω₁',get:c=>c.w1}],mode:'dir',expect:{w1:'same'},why:'The masses and stiffnesses set the frequencies. The pull sets only how much of each mode there is.'},
 ],
 linearize:[
 {id:'li-drag',scenario:'drag',ask:'The Jacobian of a pendulum with air drag is a centre: its eigenvalues are ±i√(g/L). Does the true pendulum keep its swing?',apply(s){s.t=s.long;},watch:[{id:'kept',label:'is the energy kept?',get:(c,s)=>Math.abs(c.y*c.y/2+9.80665/s.L*(Math.cos(s.x0)-Math.cos(c.x)))<1e-6}],mode:'bool',expect:{kept:false},why:'Drag c θ′|θ′| has zero slope at rest, so the Jacobian misses it. A centre leaves the full system undecided. Here the drag wins and the swing dies away.'},
 {id:'li-small',scenario:'pendulum',ask:'Let go from 10° in place of 60°. At the same moment, are the true and linear paths further apart or closer?',apply(s){s.x0=Math.PI/18;},watch:[{id:'error',label:'distance between the two',get:c=>c.error}],mode:'dir',expect:{error:'smaller'},why:'The part left out, sin θ − θ, is about −θ³/6. At one sixth of the angle it is about 1/216 as large.'},
 ],
 'clock-pendulum':[
 {id:'cl-start',scenario:'clock',ask:'Start the clock at 5° in place of 1°. Does it settle on a wider swing?',apply(s){s.x0=5*Math.PI/180;s.t=s.long;},watch:[{id:'settles',label:'the swing it settles on',get:c=>c.settles}],mode:'dir',expect:{settles:'same'},why:'A wide swing loses more to friction than the push gives back, so it shrinks. The push and the friction fix the loop. The start does not.'},
 {id:'cl-amplitude',scenario:'large',ask:'This free pendulum swings through 1.2 rad each side. Its small swings take 4 s. Does this one take 4 s too?',apply(s){s.t=4;},watch:[{id:'same',label:'is the period 4 s?',get:c=>Math.abs(c.period-4)<1e-3}],mode:'bool',expect:{same:false},why:'sin θ is less than θ, so the pull on a wide swing is weaker than the linear model says. The swing takes about 4.4 s.'},
 ],
};
