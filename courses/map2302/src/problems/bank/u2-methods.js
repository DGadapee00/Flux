/** UNF supplement for Unit 2: variation of parameters, Cauchy–Euler equations, reduction of order,
 * higher-order equations and annihilators. Original questions. Each worked case reproduces a worked
 * example derived by hand in the Unit 2 notes; second() recomputes it by RK4, a determinant or a
 * different basis. */
import { problem,range,choice,kase,num,lin,par } from '../kit.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { cauchyEuler,higherOrder,basisFromRoots,wronskian,solveLinear } from '@flux/subjects/math/ode-methods.js';
import { citation } from '../../data/textbook.js';
const N=sec=>`Flux notes, Unit 2 §${sec} worked example (derived by hand, checked by RK4)`;
const base={exam:'u2'};
const nc=spec=>problem({...base,kind:'numeric',...spec,src:citation(spec.topics[0])});
const cc=spec=>problem({...base,kind:'conceptual',...spec,src:citation(spec.topics[0])});
const part=(id,get,label,traps)=>num(id,get,'',{label,tol:.003,abs:1e-9,traps});
const pick=(id,label,opts,correct)=>({id,kind:'choice',label,multi:false,options:opts.map(([value,label,why])=>({value,label,why})),correct});
const cs=(src,v,want)=>kase(src,v,want,{note:'The case is the notes worked example; its numbers were derived there and checked by RK4.'});
const check=(v,want)=>kase('Flux check value: the closed form, checked by RK4',v,want,{note:'Not from a source. The value is the derived formula, confirmed by an independent integration.'});
const ROOTS={distinct:[{re:-1,m:1},{re:-2,m:1},{re:-3,m:1}],mixed:[{re:-1,m:1},{re:-1,im:2,m:1}]};
const POLY={distinct:[1,6,11,6],mixed:[1,3,7,5]};
const rk3=(poly,init,t,f=()=>0)=>integrate((u,y)=>[y[1],y[2],f(u)-poly[1]*y[2]-poly[2]*y[1]-poly[3]*y[0]],0,init,t,4096).end;
export default [
 cc({id:'u2.vop-formula',title:'Which quotient gives u₁′ and u₂′',topics:['variation-parameters'],
  vars:{which:choice(['u1','u₁′'],['u2','u₂′'])},
  text:T=>`For y″+py′+qy=f with homogeneous solutions y₁, y₂ and Wronskian W, what is ${T.which}?`,
  parts:[pick('q','formula',[
   ['m2','−y₂f/W','From Cramer’s rule on u₁′y₁+u₂′y₂=0, u₁′y₁′+u₂′y₂′=f, the first unknown carries −y₂.'],
   ['p1','y₁f/W','The second unknown carries +y₁.'],
   ['p2','y₂f/W','The sign is wrong: Cramer’s rule puts a minus sign on the first unknown.'],
  ],$=>$.which==='u1'?'m2':'p1')],
  hints:['Write the two conditions as a 2×2 system for u₁′, u₂′.','Replace one column of the coefficient matrix by (0, f) and divide by W.'],
  steps:$=>[$.which==='u1'?'u₁′=det[[0,y₂],[f,y₂′]]/W=−y₂f/W.':'u₂′=det[[y₁,0],[y₁′,f]]/W=y₁f/W.'],
  second:$=>({q:$.which==='u1'?'m2':'p1'}),
  cases:[cs(N('10'),{which:'u1'},{q:'m2'})]}),
 cc({id:'u2.method-choice',title:'Which methods will work?',topics:['variation-parameters'],
  vars:{f:choice(['texp','te^(2t)'],['tan','tan t'],['log','ln t'],['sin','eᵗ sin 3t'])},
  text:T=>`For y″+4y=${T.f}, which methods find a particular solution?`,
  parts:[pick('m','method',[
   ['both','Undetermined coefficients or variation of parameters','The derivatives of this forcing stay in a finite family, so a trial exists. Variation of parameters works too.'],
   ['vp','Variation of parameters only','Repeated derivatives of this forcing never close into a finite family, so no trial exists.'],
  ],$=>['texp','sin'].includes($.f)?'both':'vp')],
  hints:['Differentiate the forcing a few times.','If new function types keep appearing, use variation of parameters.'],
  steps:$=>[{texp:'The trial is (At+B)e^(2t).',sin:'The trial is eᵗ(A cos 3t+B sin 3t).'}[$.f]??'Each new derivative brings a new kind of term, so there is no finite trial to write.'],
  second:$=>({m:['texp','sin'].includes($.f)?'both':'vp'}),
  cases:[cs(N('10'),{f:'tan'},{m:'vp'})]}),
 cc({id:'u2.indicial-case',title:'Read the solution form from the indicial roots',topics:['cauchy-euler'],
  vars:{eq:choice(['d','x²y″+2xy′−6y=0'],['r','x²y″+5xy′+4y=0'],['c','x²y″−xy′+5y=0'])},
  text:T=>`What is the general solution of ${T.eq} on x>0?`,
  parts:[pick('form','solution form',[
   ['d','c₁x²+c₂x⁻³','r²+r−6=0 has roots 2 and −3.'],
   ['r','(c₁+c₂ ln x)x⁻²','r²+4r+4=0 has the double root −2, so ln x enters.'],
   ['c','x(c₁cos(2 ln x)+c₂sin(2 ln x))','r²−2r+5=0 has roots 1±2i.'],
  ],$=>$.eq)],
  hints:['The indicial equation is r²+(a−1)r+b=0.','A repeated root brings ln x; complex roots bring cos and sin of β ln x.'],
  steps:()=>['Try y=xʳ. Then x²y″ gives r(r−1), xy′ gives r and y gives 1, each times xʳ. That is the equation for r.'],
  second:$=>{const ab={d:[2,-6],r:[5,4],c:[-1,5]}[$.eq],k=cauchyEuler(ab[0],ab[1],1,1,0,2).kind;return {form:{distinct:'d',repeated:'r',complex:'c'}[k]};},
  cases:[cs(N('11'),{eq:'c'},{form:'c'})]}),
 nc({id:'u2.third-order',title:'A third-order IVP from its roots',topics:['higher-order'],level:2,
  vars:{eq:choice(['distinct','y‴+6y″+11y′+6y=0'],['mixed','y‴+3y″+7y′+5y=0']),v0:range(-1,1,.5),t:range(1,3,1)},
  text:T=>`Solve ${T.eq} with y(0)=1, y′(0)=${T.v0}, y″(0)=0. Find y(${T.t}).`,
  parts:[part('y',$=>higherOrder(ROOTS[$.eq],[1,$.v0,0],$.t).y,'y at the given time',[[ $=>Math.exp(-$.t),'One root cannot meet three initial values; all three basis functions are needed.'],[$=>higherOrder(ROOTS[$.eq].map(r=>({...r,re:-r.re})),[1,$.v0,0],$.t).y,'Root signs: p(r)=0 for the coefficients shown has negative real parts.']])],
  hints:['Factor the characteristic polynomial.','Write three basis functions and solve a 3×3 system from the data.'],
  steps:($,f)=>{const v=$.v0,t=$.t,E=Math.exp;
   if($.eq==='distinct'){const [A,B,C]=solveLinear([[1,1,1],[-1,-2,-3],[1,4,9]],[1,v,0]);return [
    String.raw`$r^3+6r^2+11r+6=(r+1)(r+2)(r+3)$, so $y=Ae^{-t}+Be^{-2t}+Ce^{-3t}$.`,
    String.raw`The data give $A+B+C=1$, $-A-2B-3C=${f(v)}$ and $A+4B+9C=0$.`,
    String.raw`Solve: $A=${f(A)}$, $B=${f(B)}$, $C=${f(C)}$.`,
    String.raw`$y(${f(t)})=${f(A*E(-t))}+${par(f(B*E(-2*t)))}+${par(f(C*E(-3*t)))}=${f(A*E(-t)+B*E(-2*t)+C*E(-3*t))}$.`];}
   const [A,B,C]=solveLinear([[1,1,0],[-1,-1,2],[1,-3,-4]],[1,v,0]);return [
    String.raw`$r^3+3r^2+7r+5=(r+1)(r^2+2r+5)$, with roots $-1$ and $-1\pm2i$. So $y=e^{-t}(A+B\cos2t+C\sin2t)$.`,
    String.raw`The data give $A+B=1$, $-A-B+2C=${f(v)}$ and $A-3B-4C=0$.`,
    String.raw`Solve: $A=${f(A)}$, $B=${f(B)}$, $C=${f(C)}$.`,
    String.raw`The bracket is $${f(A)}+${par(f(B*Math.cos(2*t)))}+${par(f(C*Math.sin(2*t)))}=${f(A+B*Math.cos(2*t)+C*Math.sin(2*t))}$ and $e^{-t}=${f(E(-t))}$, so $y(${f(t)})=${f(E(-t)*(A+B*Math.cos(2*t)+C*Math.sin(2*t)))}$.`];},
  second:$=>({y:rk3(POLY[$.eq],[1,$.v0,0],$.t)[0]}),
  cases:[cs(N('12'),{eq:'distinct',v0:0,t:3},{y:.142048})]}),
 nc({id:'u2.abel',title:'Abel’s formula for the Wronskian',topics:['higher-order'],level:2,
  vars:{eq:choice(['distinct','y‴+6y″+11y′+6y=0'],['mixed','y‴+3y″+7y′+5y=0']),t:range(.25,1,.25)},
  text:(T,$)=>`For ${T.eq}, a fundamental set has W(0)=${$.eq==='distinct'?'−2':'8'}. Use Abel’s formula to find W(${T.t}).`,
  parts:[part('W',$=>($.eq==='distinct'?-2:8)*Math.exp(-POLY[$.eq][1]*$.t),'W at the given time',[[ $=>($.eq==='distinct'?-2:8)*Math.exp(POLY[$.eq][1]*$.t),'Sign: W′=−p_(n−1)W, so W decays when p_(n−1)>0.'],[$=>($.eq==='distinct'?-2:8)*Math.exp(-POLY[$.eq][2]*$.t),'Abel uses the coefficient of y″, one below the top derivative, not the coefficient of y′.']])],
  hints:['Abel: W(t)=W(0)exp(−∫p_(n−1)dt).','Here p_(n−1) is the coefficient of y″.'],
  steps:($,f)=>{const w0=$.eq==='distinct'?-2:8,p=POLY[$.eq][1];return [
   String.raw`Abel: $W'=-p_2W$, where $p_2$ is the coefficient of $y''$. Here $p_2=${f(p)}$.`,
   String.raw`So $W(t)=W(0)e^{-${f(p)}t}$. No solution of the equation is needed.`,
   String.raw`$W(${f($.t)})=${f(w0)}e^{${f(-p*$.t)}}=${f(w0*Math.exp(-p*$.t))}$.`];},
  second:$=>({W:wronskian(basisFromRoots(ROOTS[$.eq]),$.t)}),
  cases:[check({eq:'mixed',t:1},{W:8*Math.exp(-3)})]}),
 cc({id:'u2.order-count',title:'Count the basis functions',topics:['higher-order'],
  vars:{op:choice(['a','(D²+1)²y=0'],['b','D³(D−1)y=0'],['c','(D+2)³y=0'],['d','(D²+4)(D−1)²y=0'])},
  text:T=>`How many initial values does ${T.op} need, and how many basis functions does it have?`,
  parts:[pick('n','count',[
   ['3','3','Three roots with multiplicity, for example −2 three times: e^(−2t), te^(−2t), t²e^(−2t).'],
   ['4','4','Count each root with its multiplicity and a complex pair as two.'],
   ['6','6','This counts the degree of the factors written, not the order of the product.'],
  ],$=>$.op==='c'?'3':'4')],
  hints:['The order is the degree of the characteristic polynomial.','Add multiplicities; a complex pair counts twice.'],
  steps:$=>[({a:'(r²+1)² has degree 4: cos t, sin t, t cos t, t sin t.',b:'r³(r−1) has degree 4: 1, t, t², eᵗ.',c:'(r+2)³ has degree 3.',d:'(r²+4)(r−1)² has degree 4: cos 2t, sin 2t, eᵗ, teᵗ.'})[$.op]],
  second:$=>({n:String({a:4,b:4,c:3,d:4}[$.op])}),
  cases:[check({op:'a'},{n:'4'})]}),
 cc({id:'u2.annihilate',title:'Find the annihilator',topics:['annihilator'],
  vars:{f:choice(['poly','3t²−1'],['texp','te^(2t)'],['esin','eᵗ sin 2t'],['sum','5+e^(−t)'])},
  text:T=>`Which operator annihilates ${T.f}?`,
  parts:[pick('A','annihilator',[
   ['D3','D³','Three derivatives remove a quadratic.'],
   ['D22','(D−2)²','tᵐe^(at) needs (D−a)^(m+1); here m=1.'],
   ['quad','D²−2D+5','e^(αt)sin βt needs D²−2αD+α²+β²; here α=1, β=2.'],
   ['prod','D(D+1)','Multiply the annihilators of the terms: D for 5, D+1 for e^(−t).'],
  ],$=>({poly:'D3',texp:'D22',esin:'quad',sum:'prod'})[$.f])],
  hints:['Match each term to its standard annihilator.','For a sum, multiply the annihilators of the terms.'],
  steps:$=>[({poly:'D³(3t²−1)=0.',texp:'(D−2)²(te^(2t))=0.',esin:'Roots 1±2i give r²−2r+5.',sum:'D kills 5 and D+1 kills e^(−t).'})[$.f]],
  second:$=>({A:({poly:'D3',texp:'D22',esin:'quad',sum:'prod'})[$.f]}),
  cases:[cs(N('13'),{f:'esin'},{A:'quad'})]}),
 cc({id:'u2.annihilator-trial',title:'Find a trial with an annihilator',topics:['annihilator'],
  vars:{f:choice(['t','2t'],['e','3e^(−t)'],['s','sin t'])},
  text:T=>`For y‴+y′=${T.f}, which trial form does the annihilator method give for y_p?`,
  parts:[pick('trial','trial form',[
   ['tAB','At²+Bt','D² meets the root 0 of D(D²+1), so the multiplicity rises: t and t² remain.'],
   ['C','Ce^(−t)','−1 is not a root of r³+r, so no extra t factor is needed.'],
   ['tsc','t(A cos t+B sin t)','±i are already roots, so the trial gains a factor t.'],
   ['AB','At+B','B is a homogeneous solution, since 0 is a root; it cannot match the forcing.'],
  ],$=>({t:'tAB',e:'C',s:'tsc'})[$.f])],
  hints:['Write the roots of r³+r and of the annihilator.','Drop the roots of r³+r from the combined list; what remains is the trial.'],
  steps:$=>[({t:'Combined roots 0,0,0,±i; drop 0,±i: t, t².',e:'Combined roots 0,±i,−1; drop 0,±i: e^(−t).',s:'Combined roots 0,±i,±i; drop 0,±i: t cos t, t sin t.'})[$.f]],
  second:$=>({trial:({t:'tAB',e:'C',s:'tsc'})[$.f]}),
  cases:[cs(N('13'),{f:'t'},{trial:'tAB'})]}),
];
