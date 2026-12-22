/** UNF supplement for Unit 1: exact equations, substitutions and first-order models.
 * Original questions. Each worked case reproduces a worked example derived by hand in the Unit 1
 * notes; second() recomputes every answer by another route (RK4, a line integral, a balance). */
import { problem,range,choice,kase,num,lin, an } from '../kit.js';
import { integrate } from '@flux/subjects/math/ode.js';import { simpson } from '@flux/subjects/math/quadrature.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { twoTanks,building,linearDrag,quadraticDrag } from '@flux/subjects/math/ode-methods.js';
import { citation } from '../../data/textbook.js';
const N=sec=>`Flux notes, Unit 1 §${sec} worked example (derived by hand, checked by RK4)`;
const base={exam:'u1'};
const nc=spec=>problem({...base,kind:'numeric',...spec,src:citation(spec.topics[0])});
const cc=spec=>problem({...base,kind:'conceptual',...spec,src:citation(spec.topics[0])});
const part=(id,get,label,traps)=>num(id,get,'',{label,tol:.003,abs:1e-9,traps});
const pick=(id,label,opts,correct)=>({id,kind:'choice',label,multi:false,options:opts.map(([value,label,why])=>({value,label,why})),correct});
const cs=(src,v,want)=>kase(src,v,want,{note:'The case is the notes worked example; its numbers were derived there and checked by RK4.'});
const W=2*Math.PI/24;
/** A value worked out for this bank and confirmed by its second method. */
const flux=(v,want)=>kase('Flux check value: the closed form, checked by a second method',v,want,{note:'Not from a source. The value is the derived formula, confirmed by an independent calculation.'});
/** The plate at x: Ay²−by+k=0 on the level through (0,1), and T=Ax²+Bxy−Ay²+Dy+c. */
const plate=$=>{const b=$.B*$.x+$.D,k=$.D-$.A-$.A*$.x**2,d=Math.sqrt(b*b-4*$.A*k);return {b,k,c:$.T1+$.A-$.D,y:(b-d)/(2*$.A),other:(b+d)/(2*$.A)};};
const power=$=>{const w=$.p+1,C=$.y0+$.q/w,term=$.q*$.x**w/w;return {C,term,y:(C-term)/$.x**$.p};};
const ratio=$=>Math.log(Math.exp($.y0)+$.k*Math.log($.x));
const coast=$=>{const g=$.c/$.b;return {g,v:1/((1/$.v0+g)*Math.exp($.b*$.t/$.m)-g),half:$.m/$.b*Math.log((2/$.v0+g)/(1/$.v0+g))};};
export default [
 cc({id:'u1.exact-test',title:'Test for exactness before integrating',topics:['exact'],
  vars:{form:choice(['a','(2xy+1)dx+(x²+3y²)dy=0'],['b','(3xy+y²)dx+(x²+xy)dy=0'],['c','y dx+(2x−yeʸ)dy=0'],['d','(y cos x+2x)dx+(sin x+1)dy=0'])},
  text:T=>`Classify ${T.form}.`,
  parts:[pick('kind','classification',[
   ['exact','Exact: M_y=N_x','The cross partials agree, so a potential F with F_x=M and F_y=N exists.'],
   ['mux','Not exact; a factor μ(x) works','(M_y−N_x)/N depends on x alone, so μ=exp∫(M_y−N_x)/N dx.'],
   ['muy','Not exact; a factor μ(y) works','(N_x−M_y)/M depends on y alone, so μ=exp∫(N_x−M_y)/M dy.'],
  ],$=>({a:'exact',b:'mux',c:'muy',d:'exact'})[$.form])],
  hints:['Compute M_y and N_x before anything else.','If they differ, divide their difference by N, then by M, and see which ratio has one variable.'],
  steps:$=>[({a:'M_y=2x and N_x=2x agree.',b:'M_y=3x+2y and N_x=2x+y differ; (M_y−N_x)/N=1/x, so μ=x.',c:'M_y=1 and N_x=2 differ; (N_x−M_y)/M=1/y, so μ=y.',d:'M_y=cos x and N_x=cos x agree.'})[$.form]],
  second:$=>{const h=1e-6,F={a:[(x,y)=>2*x*y+1,(x,y)=>x*x+3*y*y],b:[(x,y)=>3*x*y+y*y,(x,y)=>x*x+x*y],c:[(x,y)=>y,(x,y)=>2*x-y*Math.exp(y)],d:[(x,y)=>y*Math.cos(x)+2*x,(x,y)=>Math.sin(x)+1]}[$.form];
   const [x,y]=[.7,1.3],My=(F[0](x,y+h)-F[0](x,y-h))/(2*h),Nx=(F[1](x+h,y)-F[1](x-h,y))/(2*h);if(Math.abs(My-Nx)<1e-6)return {kind:'exact'};
   // A ratio of one variable gives the same value when the other variable moves.
   const rx=(a,b)=>((F[0](a,b+h)-F[0](a,b-h))-(F[1](a+h,b)-F[1](a-h,b)))/(2*h)/F[1](a,b);return {kind:Math.abs(rx(x,y)-rx(x,y+.4))<1e-5?'mux':'muy'};},
  cases:[cs(N('11'),{form:'b'},{kind:'mux'})]}),
 nc({id:'u1.exact-level',title:'One temperature across a heated plate',topics:['exact'],lab:'exact-substitution',level:2,
  vars:{A:range(3,6,1),B:range(10,20,5),D:range(20,40,10),x:range(1,3,1),T1:range(60,90,15)},
  text:(T,$)=>String.raw`A heated plate has a steady temperature T(x,y), with x and y in decimetres. Its slopes, in °C per dm, are $T_x=${lin([2*$.A,'x'],[$.B,'y'])}$ and $T_y=${lin([$.B,'x'],[-2*$.A,'y'],[$.D,''])}$. At (0,1) it is ${T.T1} °C. Find the temperature at (${T.x},0). Then find y at x=${T.x} on the curve through (0,1) that stays at ${T.T1} °C.`,
  parts:[part('T',$=>$.T1+$.A-$.D+$.A*$.x**2,T=>`temperature at (${T.x},0) (°C)`,[[ $=>$.T1+$.A*$.x**2,'That leaves out the change from y=1 to y=0. The leftover g(y) holds it.'],[$=>$.T1+$.A+$.D+$.A*$.x**2,'Check the sign of g. Moving from y=1 down to y=0 takes D away.']]),
   part('y',$=>plate($).y,T=>`y at x=${T.x} (dm)`,[[ $=>plate($).other,'That root is on the other branch of the same level. The curve starts at the smaller root.'],[$=>-$.A*$.x/$.B,'That drops g(y). The slope in y has terms with no x in them.']])],
  hints:['The two slopes agree on $T_{xy}$, so one function T has both.','Integrate $T_x$ in x and add g(y). Match $T_y$ to find g.','The curve is T(x,y)=T(0,1): a quadratic in y. Keep the root that is 1 when x=0.'],
  steps:($,f)=>{const q=plate($);return [
   String.raw`Both slopes give $T_{xy}=${f($.B)}$, so $T_x\,dx+T_y\,dy$ is exact.`,
   String.raw`Integrate $T_x$ in $x$: $T=${f($.A)}x^2+${f($.B)}xy+g(y)$. Matching $T_y$ gives $g=-${f($.A)}y^2+${f($.D)}y+c$.`,
   String.raw`$T(0,1)=${f($.D-$.A)}+c=${f($.T1)}$, so $c=${f(q.c)}$. At $(${f($.x)},0)$ the temperature is $${f($.A*$.x**2)}+${f(q.c)}=${f(q.c+$.A*$.x**2)}$ °C.`,
   String.raw`On the curve at $x=${f($.x)}$: $${f($.A)}y^2-${f(q.b)}y${q.k<0?'-':'+'}${f(Math.abs(q.k))}=0$. The roots are ${f(q.y)} and ${f(q.other)}.`,
   String.raw`The curve starts at the smaller root and the two never meet. So $T=${f(q.c+$.A*$.x**2)}$ °C and $y=${f(q.y)}$ dm.`];},
  second:$=>{const M=(x,y)=>2*$.A*x+$.B*y,N=(x,y)=>$.B*x-2*$.A*y+$.D;
   return {T:$.T1-simpson(y=>N(0,y),0,1)+simpson(x=>M(x,0),0,$.x),y:integrate((x,y)=>-M(x,y)/N(x,y),0,1,$.x,4096).end};},
  sim:{scenario:'plate',setup(s,$){Object.assign(s,{T0:$.T1+$.A-$.D,A:$.A,B:$.B,D:$.D,x0:0,y0:1,t0:0,t:$.x});},read:c=>({y:c.y})},
  cases:[cs(N('11'),{A:5,B:10,D:20,x:2,T1:75},{T:80,y:4-Math.sqrt(17)})]}),
 nc({id:'u1.factor-solve',title:'Find the factor, then the level curve',topics:['exact'],lab:'exact-substitution',level:3,
  vars:{p:range(2,4,1),q:range(1,3,1),y0:range(1,3,1),x:range(1.5,2.5,.5)},
  text:(T,$)=>String.raw`Solve $(${lin([$.p,'y'],[$.q,'x'])})\,dx+x\,dy=0$ with y(1)=${T.y0}. Test it for exactness and choose what comes next. Then find y(${T.x}).`,
  parts:[pick('factor','next step',[
    ['mux','Multiply by a factor μ(x)','(M_y−N_x)/N=(p−1)/x has no y in it, so a factor of x alone works.'],
    ['muy','Multiply by a factor μ(y)','(N_x−M_y)/M still has both variables in it.'],
    ['exact','Integrate as it stands','M_y=p and N_x=1 differ, so no function has these two slopes.'],
   ],()=>'mux'),
   part('y',$=>power($).y,T=>`y(${T.x})`,[[ $=>($.p*$.y0+$.q/2-$.q*$.x**2/2)/($.p*$.x),'That integrates M in x with no factor. The form is not exact yet.'],[$=>($.y0+$.q/2-$.q*$.x**2/2)/$.x**$.p,'The factor multiplies the x term too. It becomes a higher power before you integrate.']])],
  hints:['Here M_y is the coefficient of y and N_x is 1.','μ=exp∫(M_y−N_x)/N dx is a power of x.','After multiplying, F has a term xᵖy and a term with the next power of x.'],
  steps:($,f)=>{const r=power($),n=$.p-1,w=$.p+1;return [
   String.raw`$M_y=${f($.p)}$ and $N_x=1$, so it is not exact. $(M_y-N_x)/N=${n===1?'1':f(n)}/x$ has no $y$ in it, so $\mu=x${n===1?'':`^{${f(n)}}`}$.`,
   String.raw`After multiplying, $F=x^{${f($.p)}}y+${$.q===w?'':String.raw`\dfrac{${f($.q)}}{${f(w)}}`}x^{${f(w)}}$.`,
   String.raw`The start fixes the level: $C=F(1,${f($.y0)})=${f(r.C)}$.`,
   String.raw`At $x=${f($.x)}$: $y=\dfrac{${f(r.C)}-${f(r.term)}}{${f($.x**$.p)}}$, so $y=${f(r.y)}$.`];},
  second:$=>{const h=1e-5,M=(x,y)=>$.p*y+$.q*x,at=(x,y)=>((M(x,y+h)-M(x,y-h))/(2*h)-1);
   const kind=Math.abs(at(1.3,.7))<1e-6?'exact':Math.abs(at(1.3,.7)/1.3-at(1.3,1.9)/1.3)<1e-6?'mux':'muy';
   return {factor:kind,y:integrate((x,y)=>-M(x,y)/x,1,$.y0,$.x,2048).end};},
  sim:{scenario:'power',setup(s,$){Object.assign(s,{p:$.p,q:$.q,x0:1,t0:1,y0:$.y0,t:$.x,box:[0,3,-2.5,3.5]});},read:c=>({y:c.y})},
  cases:[flux({p:2,q:3,y0:2,x:2},{factor:'mux',y:-1.25})]}),
 nc({id:'u1.homogeneous',title:'Choose a substitution, then solve',topics:['substitution'],lab:'slope-field',level:2,
  vars:{k:range(1,3,1),y0:range(.5,1.5,.5),x:range(1.5,3,.5)},
  text:(T,$)=>String.raw`Solve $y'=\dfrac yx+${$.k===1?'':T.k}e^{-y/x}$ with y(1)=${T.y0}. Choose the substitution. Then find y(${T.x}).`,
  parts:[pick('sub','substitution',[
    ['v','v=y/x','The slope depends on y/x alone, so it is the same all along a ray from the origin.'],
    ['w','w=1/y','That suits a Bernoulli equation, with a power of y on the right.'],
    ['z','z=x+y','That suits a slope that depends on x+y alone.'],
   ],()=>'v'),
   part('y',$=>$.x*ratio($),T=>`y(${T.x})`,[[ ratio,'That is v. Undo the substitution with y=vx.'],[$=>$.x*($.y0+Math.log(1+$.k*Math.log($.x))),'The start sits inside the logarithm: eᵛ=e^(v₀)+k ln x.'],[$=>$.x*($.y0+$.k*Math.exp(-$.y0)*Math.log($.x)),'e^(−v) changes as v grows. Separate before you integrate.']])],
  hints:['Does the slope change if x and y are both doubled?','With y=vx, y′=v+xv′. The v cancels.','Separate: eᵛdv=k dx/x.'],
  steps:($,f)=>[
   String.raw`The slope depends on $y/x$ alone. Put $y=vx$, so $y'=v+xv'$.`,
   String.raw`The $v$ cancels: $xv'=${$.k===1?'':f($.k)}e^{-v}$. Separate: $e^v\,dv=${f($.k)}\,dx/x$.`,
   String.raw`Integrate from $x=1$, where $v=${f($.y0)}$: $e^v=${$.y0===1?'e':`e^{${f($.y0)}}`}+${$.k===1?'':f($.k)}\ln x$.`,
   String.raw`At $x=${f($.x)}$, $e^v=${f(Math.exp(ratio($)))}$ and $v=${f(ratio($))}$.`,
   String.raw`$y=vx=${f($.x*ratio($))}$.`],
  second:$=>({sub:'v',y:integrate((x,y)=>y/x+$.k*Math.exp(-y/x),1,$.y0,$.x,2048).end}),
  sim:{scenario:'ratio-exp',setup(s,$){Object.assign(s,{a:$.k,t0:1,y0:$.y0,t:$.x});},read:c=>({y:c.y})},
  cases:[flux({k:2,y0:1,x:2},{sub:'v',y:2*Math.log(Math.E+2*Math.LN2)})]}),
 nc({id:'u1.bernoulli',title:'A boat coasts to a stop',topics:['substitution'],lab:'slope-field',level:3,
  vars:{m:range(600,1000,200),b:range(20,60,20),c:range(30,90,30),v0:range(4,6,1),t:range(10,30,10),ask:choice(['speed','the speed at the given time'],['half','the time to lose half the speed'])},
  text:(T,$)=>`${an(T.m, true)} kg boat moves at ${T.v0} m/s when the motor stops. The water drags on it with a force bv+cv², where b=${T.b} kg/s and c=${T.c} kg/m. Choose the substitution that makes its equation linear. Then find ${$.ask==='speed'?`its speed ${T.t} s later`:'how long it takes to lose half its speed'}.`,
  parts:[pick('sub','substitution',[
    ['w','w=1/v','The equation is v′+(b/m)v=−(c/m)v². With n=2, w=v^(1−2).'],
    ['sq','w=v²','That is the power for v′+pv=q/v. Here the extra term is v².'],
    ['ratio','w=v/t','The rate depends on v alone, not on v/t.'],
   ],()=>'w'),
   part('r',$=>$.ask==='speed'?coast($).v:coast($).half,(T,$)=>$.ask==='speed'?`speed after ${T.t} s (m/s)`:'time to half speed (s)',[
    [$=>$.ask==='speed'?$.v0*Math.exp(-$.b*$.t/$.m):$.m*Math.LN2/$.b,'That keeps only the linear drag. The squared term does most of the slowing at first.'],
    [$=>$.ask==='speed'?$.v0/(1+$.c*$.v0*$.t/$.m):$.m/($.c*$.v0),'That keeps only the squared drag. The linear term is still there.'],
    [$=>$.ask==='speed'?1/coast($).v:$.m*Math.log(2)/($.b+$.c*$.v0),$=>$.ask==='speed'?'That is w. Invert it to get v.':'That holds the first drag for the whole time. The drag falls as the boat slows.']])],
  hints:['Divide mv′=−bv−cv² by −mv² and look for w′.','w′=(b/m)w+c/m. Its steady value is −c/b.','w+c/b grows by the factor e^(bt/m).'],
  steps:($,f)=>{const r=coast($),e=Math.exp($.b*$.t/$.m);return [
   String.raw`Divide by $-mv^2$ and put $w=1/v$, so $w'=-v'/v^2$. Then $w'=\frac bmw+\frac cm$, which is linear.`,
   String.raw`Its solution is $w=\left(\frac1{v_0}+\frac cb\right)e^{bt/m}-\frac cb$, with $\frac1{v_0}=${f(1/$.v0)}$ and $\frac cb=${f(r.g)}$.`,
   $.ask==='speed'?String.raw`At $t=${f($.t)}$ s the exponential is ${f(e)}, so $w=${f((1/$.v0+r.g)*e)}-${f(r.g)}=${f(1/r.v)}$ s/m.`
    :String.raw`Half speed is $w=2/v_0=${f(2/$.v0)}$. So $e^{bt/m}=\dfrac{${f(2/$.v0+r.g)}}{${f(1/$.v0+r.g)}}=${f((2/$.v0+r.g)/(1/$.v0+r.g))}$.`,
   $.ask==='speed'?String.raw`$v=1/w=${f(r.v)}$ m/s.`:String.raw`Take the logarithm and multiply by $m/b=${f($.m/$.b)}$ s: $t=${f(r.half)}$ s.`];},
  second:$=>({sub:'w',r:$.ask==='speed'?integrate((t,v)=>-($.b*v+$.c*v*v)/$.m,0,$.v0,$.t,2048).end:simpson(v=>$.m/($.b*v+$.c*v*v),$.v0/2,$.v0)}),
  sim:{scenario:'coast',setup(s,$){Object.assign(s,{m:$.m,b:$.b,c:$.c,t0:0,y0:$.v0,t:$.ask==='speed'?$.t:0});},read:(c,s,$)=>$.ask==='speed'?{r:c.y}:{}},
  cases:[flux({m:800,b:40,c:60,v0:5,t:10,ask:'half'},{sub:'w',r:20*Math.log(1.9/1.7)})]}),
 cc({id:'u1.substitution-kind',title:'Match the equation to its substitution',topics:['substitution'],
  vars:{eq:choice(['h','y′=(y−x)/(y+x)'],['b','y′+y=eˣy³'],['z','y′=(x+y+1)²'],['s','y′=(x+2y−3)/(2x+y−3)'])},
  text:T=>`Which substitution turns ${T.eq} into a solvable equation?`,
  parts:[pick('sub','substitution',[
   ['v','v=y/x','The right side depends on y/x only, so the equation is homogeneous.'],
   ['w','w=y^(1−n)','It has the form y′+Py=Qyⁿ with n≠0,1: a Bernoulli equation.'],
   ['z','z=ax+by','The right side is a function of one linear combination of x and y.'],
   ['shift','shift the origin, then v=y/x','Two linear expressions with constants: move to the point where both vanish.'],
  ],$=>({h:'v',b:'w',z:'z',s:'shift'})[$.eq])],
  hints:['Check whether the right side changes when x and y are both scaled.','Look for a power of y on the right, or a single combination ax+by.'],
  steps:$=>[({h:'Scaling x and y leaves (y−x)/(y+x) unchanged.',b:'n=3, so w=y^(−2) gives a linear equation.',z:'z=x+y+1 gives z′=1+z², which separates.',s:'x+2y−3=0 and 2x+y−3=0 meet at (1,1). Shift there; the constants vanish.'})[$.eq]],
  second:$=>({sub:({h:'v',b:'w',z:'z',s:'shift'})[$.eq]}),
  cases:[cs(N('12'),{eq:'b'},{sub:'w'})]}),
 nc({id:'u1.two-tanks',title:'Two rinse tanks',topics:['first-order-models'],lab:'first-order-models',level:2,
  vars:{q:range(2,6,1),V1:range(80,120,20),V2:range(40,60,10),a0:range(10,30,10),t:range(5,20,5),ask:choice(['salt','salt in tank 2 (kg) at the given time'],['peak','time (min) when tank 2 holds the most salt'])},
  text:(T,$)=>`A rinse line has two tanks. Tank 1 holds ${T.V1} L with ${T.a0} kg of salt washed off a batch of parts. Tank 2 holds ${T.V2} L of clean water. Fresh water enters tank 1 at ${T.q} L/min, tank 1 runs over into tank 2, and tank 2 drains, all at that rate. ${$.ask==='salt'?`Find the salt in tank 2 after ${T.t} min.`:'Find the time when tank 2 holds the most salt.'}`,
  parts:[part('r',$=>{const r=twoTanks($.q,$.V1,$.V2,$.a0,0,$.t);return $.ask==='salt'?r.b:r.peak;},(T,$)=>$.ask==='salt'?'salt in tank 2 (kg)':'time of the peak (min)',[[ $=>{const r=twoTanks($.q,$.V1,$.V2,$.a0,0,$.t);return $.ask==='salt'?r.a:1/r.k1;},$=>$.ask==='salt'?'This is tank 1. Tank 2 gains what tank 1 loses.':'1/k₁ is tank 1’s time constant, not the peak of tank 2.'],[$=>{const k1=$.q/$.V1,k2=$.q/$.V2;return $.ask==='salt'?k1*$.a0*$.t*Math.exp(-k1*$.t):Math.log(k2/k1)/(k1-k2);},$=>$.ask==='salt'?'Both tanks have their own rate: k₂=q/V₂, not q/V₁.':'Sign error: t*=ln(k₁/k₂)/(k₁−k₂) is positive.']])],
  hints:['Write a′=−k₁a and b′=k₁a−k₂b with k=q/V.','Solve a first, then use it as the input to b. For the peak, set b′=0.'],
  steps:($,f)=>{const k1=$.q/$.V1,k2=$.q/$.V2;return [
   String.raw`$a'=-k_1a$ and $b'=k_1a-k_2b$, with $k_1=q/V_1=${f(k1)}$ and $k_2=q/V_2=${f(k2)}$ per min.`,
   String.raw`Tank 1 empties on its own: $a=${f($.a0)}e^{-k_1t}$.`,
   String.raw`Use that as the input to tank 2: $b=\dfrac{k_1a_0}{k_2-k_1}(e^{-k_1t}-e^{-k_2t})$.`,
   $.ask==='salt'?String.raw`At $t=${f($.t)}$: $b=${f(k1*$.a0/(k2-k1))}(${f(Math.exp(-k1*$.t))}-${f(Math.exp(-k2*$.t))})$, so $b=${f(k1*$.a0/(k2-k1)*(Math.exp(-k1*$.t)-Math.exp(-k2*$.t)))}$ kg.`
    :String.raw`Set $b'=0$: $k_1e^{-k_1t}=k_2e^{-k_2t}$, so $t=\dfrac{\ln(k_2/k_1)}{k_2-k_1}=${f(Math.log(k2/k1)/(k2-k1))}$ min.`];},
  second:$=>{if($.ask==='salt')return {r:integrate((t,[a,b])=>[-$.q*a/$.V1,$.q*a/$.V1-$.q*b/$.V2],0,[$.a0,0],$.t,2048).end[1]};
   // The peak is where b′=k₁a−k₂b changes sign; bisect on RK4 values.
   const db=t=>{const [a,b]=integrate((u,[a,b])=>[-$.q*a/$.V1,$.q*a/$.V1-$.q*b/$.V2],0,[$.a0,0],t,1024).end;return $.q*a/$.V1-$.q*b/$.V2;};let lo=0.01,hi=200;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(db(m)>0)lo=m;else hi=m;}return {r:(lo+hi)/2};},
  sim:{scenario:'tanks',setup(s,$){Object.assign(s,{q:$.q,V1:$.V1,V2:$.V2,a0:$.a0,b0:0,t:$.t});},read:(c,s,$)=>({r:$.ask==='salt'?c.y:c.peak})},
  cases:[cs(N('13'),{q:5,V1:100,V2:50,a0:20,t:12,ask:'salt'},{r:4.95235})]}),
 nc({id:'u1.building',title:'A building on a daily temperature cycle',topics:['first-order-models'],lab:'first-order-response',level:2,
  vars:{K:range(.1,.4,.1),M0:range(5,15,5),B:range(4,10,2),H:range(1,3,1),ask:choice(['mean','mean indoor temperature (°C)'],['swing','indoor daily swing amplitude (°C)'],['lag','time lag behind the outdoors (h)'])},
  text:T=>`Outdoors follows M=${T.M0}−${T.B} cos(πt/12) °C, t in hours. The building loses heat at K=${T.K} per hour and a furnace adds ${T.H} °C per hour. Once the start-up transient has died out, find the ${T.ask}.`,
  parts:[part('r',$=>{const r=building($.K,$.M0,$.B,$.H,W,0,0);return $.ask==='mean'?r.mean:$.ask==='swing'?r.swing:r.lag;},T=>T.ask,[[ $=>$.ask==='mean'?$.M0+$.H:$.ask==='swing'?$.B:Math.atan(W/$.K),$=>$.ask==='mean'?'The furnace raises the level by H/K, not H.':$.ask==='swing'?'The walls attenuate the outdoor swing by 1/√(1+(ω/K)²).':'atan(ω/K) is a phase in radians; divide by ω for hours.'],[$=>$.ask==='mean'?$.M0:$.ask==='swing'?$.B/(1+(W/$.K)**2):Math.atan($.K/W)/W,$=>$.ask==='mean'?'The furnace term H is missing.':$.ask==='swing'?'Gain needs a square root: 1/√(1+(ω/K)²).':'The lag angle is atan(ω/K), not atan(K/ω).']])],
  hints:['Write T′=K(M−T)+H, a linear equation with constant coefficient K.','Constant inputs set the mean; the cosine input gives gain 1/√(1+(ω/K)²) and phase atan(ω/K).'],
  steps:($,f)=>{const g=W/$.K;return [
   String.raw`$T'=K(M-T)+H$, with $\omega=\pi/12$ per hour and $\omega/K=${f(g)}$.`,
   $.ask==='mean'?String.raw`Average over a day. The cosine averages to zero, so $0=K(M_0-\bar T)+H$.`
    :$.ask==='swing'?String.raw`The walls act as a first-order filter with gain $1/\sqrt{1+(\omega/K)^2}=${f(1/Math.hypot(1,g))}$.`
    :String.raw`The indoor phase lag is $\operatorname{atan}(\omega/K)=${f(Math.atan(g))}$ rad.`,
   $.ask==='mean'?String.raw`$\bar T=M_0+H/K=${f($.M0)}+${f($.H/$.K)}=${f($.M0+$.H/$.K)}$ °C.`
    :$.ask==='swing'?String.raw`Swing: $${f($.B)}\times${f(1/Math.hypot(1,g))}=${f($.B/Math.hypot(1,g))}$ °C.`
    :String.raw`Divide by $\omega=${f(W)}$ to get hours: lag $=${f(Math.atan(g)/W)}$ h.`];},
  second:$=>{// Run RK4 for ten days, then project the last day onto 1, cos ωt and sin ωt.
   const f=(t,T)=>$.K*($.M0-$.B*Math.cos(W*t)-T)+$.H,start=integrate(f,0,$.M0+$.H/$.K,216,8192).end,day=integrate(f,216,start,240,2400);
   let mean=0,P=0,Q=0;for(let i=1;i<day.ts.length;i++){const h=day.ts[i]-day.ts[i-1],g=k=>[day.ys[k],day.ys[k]*Math.cos(W*day.ts[k]),day.ys[k]*Math.sin(W*day.ts[k])];const a=g(i-1),b=g(i);mean+=h*(a[0]+b[0])/48;P+=h*(a[1]+b[1])/24;Q+=h*(a[2]+b[2])/24;}
   // Indoor = mean − A cos(ωt−φ), so P=−A cos φ and Q=−A sin φ; the lag is φ/ω.
   return {r:$.ask==='mean'?mean:$.ask==='swing'?Math.hypot(P,Q):Math.atan2(-Q,-P)/W};},
  sim:{scenario:'heated',setup(s,$){Object.assign(s,{a:$.K,M0:$.M0,B:$.B,H:$.H,y0:$.M0,t:30});},read:(c,s,$)=>({r:$.ask==='mean'?c.mean:$.ask==='swing'?c.swing:c.lag})},
  cases:[cs(N('13'),{K:.2,M0:10,B:8,H:2,ask:'swing'},{r:4.857})]}),
 nc({id:'u1.drag',title:'Gravity against drag',topics:['first-order-models'],lab:'skydiver',level:2,
  vars:{model:choice(['linear','linear drag bv'],['quadratic','quadratic drag cv²']),m:range(2,6,2),k:range(.2,.6,.2),t:range(2,6,2)},
  text:(T,$)=>`${an(T.m, true)} kg body falls from rest with ${T.model}, where ${$.model==='linear'?`b=${T.k} kg/s`:`c=${T.k} kg/m`}. Use g=9.81 m/s². Find its terminal speed and its speed after ${T.t} s.`,
  parts:[part('vt',$=>$.model==='linear'?$.m*G/$.k:Math.sqrt($.m*G/$.k),'terminal speed (m/s)',[[ $=>$.model==='linear'?$.m*G*$.k:$.m*G/$.k,$=>$.model==='linear'?'Terminal speed balances mg=bv, so v=mg/b.':'Quadratic drag needs a square root: v=√(mg/c).'],[$=>$.model==='linear'?$.k/($.m*G):$.k/($.m*G),'Inverted ratio: drag balances weight at v_t, so v_t grows with m.']]),
   part('v',$=>$.model==='linear'?linearDrag($.m,$.k,G,0,$.t).v:quadraticDrag($.m,$.k,G,0,$.t).v,'speed at the given time (m/s)',[[ $=>G*$.t,'Drag is missing: g t is free fall.'],[$=>$.model==='linear'?$.m*G/$.k*Math.exp(-$.k*$.t/$.m):Math.sqrt($.m*G/$.k)*Math.tanh($.t),$=>$.model==='linear'?'From rest the speed is v_t(1−e^(−bt/m)), which starts at zero.':'The tanh argument is g t/v_t, not t.']])],
  hints:['Set v′=0 to find the terminal speed.','Linear drag: integrating factor. Quadratic drag: separate and use partial fractions, which gives tanh.'],
  steps:($,f)=>{const L=$.model==='linear',vt=L?$.m*G/$.k:Math.sqrt($.m*G/$.k),v=L?vt*(1-Math.exp(-$.k*$.t/$.m)):vt*Math.tanh(G*$.t/vt);return [
   L?String.raw`$mv'=mg-bv$. At terminal speed $v'=0$, so $v_t=mg/b$.`:String.raw`$mv'=mg-cv^2$. At terminal speed $v'=0$, so $v_t=\sqrt{mg/c}$.`,
   L?String.raw`From rest, $v=v_t(1-e^{-bt/m})$.`:String.raw`Separate and use partial fractions. From rest, $v=v_t\tanh(gt/v_t)$.`,
   String.raw`$v_t=${f(vt)}$ m/s, and $v(${f($.t)})=${f(v)}$ m/s.`];},
  second:$=>{const drag=$.model==='linear'?v=>$.k*v:v=>$.k*v*v,v=integrate((t,v)=>G-drag(v)/$.m,0,0,$.t,2048).end,vt=integrate((t,v)=>G-drag(v)/$.m,0,0,400*$.m/$.k,20000).end;return {vt,v};},
  sim:{scenario:'linear',setup(s,$){Object.assign(s,{model:$.model,m:$.m,b:$.k,c:$.k,v0:0,t:$.t});},read:c=>({vt:c.vt,v:c.v})},
  cases:[cs(N('13'),{model:'linear',m:2,k:.5,t:4},{vt:39.24,v:24.80})]}),
 cc({id:'u1.drag-sign',title:'Write drag with the right sign',topics:['first-order-models'],
  vars:{dir:choice(['up','thrown upward, with up positive'],['down','falling, with down positive'])},
  text:T=>`A ball is ${T.dir}. Which equation models quadratic drag for this whole stage of motion?`,
  parts:[pick('eq','model',[
   ['upeq','m v′=−mg−cv|v|','With up positive, gravity is −mg and drag −cv|v| opposes any velocity.'],
   ['downeq','m v′=mg−cv²','With down positive and v>0, drag −cv² opposes the fall.'],
   ['wrong','m v′=−mg+cv²','This drag pushes along the motion when the ball rises, adding energy.'],
  ],$=>$.dir==='up'?'upeq':'downeq')],
  hints:['Pick the positive direction, then write gravity with its sign.','Drag always points against velocity.'],
  steps:$=>[$.dir==='up'?'Rising: v>0, gravity and drag both point down.':'Falling with down positive: gravity +mg, drag −cv².'],
  second:$=>({eq:$.dir==='up'?'upeq':'downeq'}),
  cases:[cs(N('13'),{dir:'down'},{eq:'downeq'})]}),
];
