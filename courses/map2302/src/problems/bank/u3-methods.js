/** UNF supplement for Unit 3: Laplace transform rules. Original questions. second() evaluates the
 * defining integral by quadrature. A case comes from a worked example in the notes, or is a value
 * checked by quadrature. */
import { problem,range,choice,kase,num,lin } from '../kit.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { citation } from '../../data/textbook.js';
const N=`Flux notes, Unit 3 §12 worked example (derived by hand, checked by quadrature)`;
const base={exam:'u3'};
const nc=spec=>problem({...base,kind:'numeric',...spec,src:citation(spec.topics[0])});
const cc=spec=>problem({...base,kind:'conceptual',...spec,src:citation(spec.topics[0])});
const part=(id,get,label,traps)=>num(id,get,'',{label,tol:.003,abs:1e-9,traps});
const pick=(id,label,opts,correct)=>({id,kind:'choice',label,multi:false,options:opts.map(([value,label,why])=>({value,label,why})),correct});
const cs=(v,want)=>kase(N,v,want,{note:'The case is the notes worked example; its numbers were derived there and checked by quadrature.'});
const own=(v,want)=>kase('Flux check value: the closed form, checked by quadrature',v,want,{note:'Not from a source. The value is the derived formula, confirmed by an independent calculation.'});
/** ∫₀^∞ e^(−st) f(t) dt, split at the given breaks and stopped where e^(−(s−σ)t) is negligible. */
const laplace=(f,s,abscissa=0,breaks=[])=>{const end=60/(s-abscissa),cuts=[0,...breaks.filter(x=>x>0&&x<end),end];let sum=0;for(let i=1;i<cuts.length;i++)sum+=simpson(t=>Math.exp(-s*t)*f(t),cuts[i-1],cuts[i],1e-11);return sum;};
const fact=n=>n<2?1:n*fact(n-1);
export default [
 nc({id:'u3.t-rule',title:'Multiplying by t differentiates in s',topics:['laplace-rules'],level:2,
  vars:{b:range(1,3,1),s:range(1,3,1),kind:choice(['sin','t sin(bt)'],['cos','t cos(bt)'])},
  text:T=>`Use L{tf}=−F′(s) to find the transform of ${T.kind} with b=${T.b}, evaluated at s=${T.s}.`,
  parts:[part('F',$=>$.kind==='sin'?2*$.b*$.s/($.s**2+$.b**2)**2:($.s**2-$.b**2)/($.s**2+$.b**2)**2,'F(s)',[[ $=>$.kind==='sin'?$.b/($.s**2+$.b**2)/$.s:$.s/($.s**2+$.b**2)/$.s,'F(s)/s is the rule for integrating in t, not for multiplying by t.'],[$=>$.kind==='sin'?-2*$.b*$.s/($.s**2+$.b**2)**2:-($.s**2-$.b**2)/($.s**2+$.b**2)**2,'Sign: L{tf}=−F′(s), and F′ is negative here, so the answer is positive.']])],
  valid:$=>$.kind==='sin'||$.s!==$.b,
  hints:['Start from L{sin bt}=b/(s²+b²) or L{cos bt}=s/(s²+b²).','Differentiate in s and change the sign.'],
  steps:($,f)=>{const {b,s,kind}=$,D=(s*s+b*b)**2;return [
   String.raw`$\mathcal L\{${`\\${kind}`}\,bt\}=\dfrac{${kind==='sin'?'b':'s'}}{s^2+b^2}$ with $b=${f(b)}$.`,
   kind==='sin'?String.raw`Differentiate in $s$ and change the sign: $-\dfrac{d}{ds}\dfrac{b}{s^2+b^2}=\dfrac{2bs}{(s^2+b^2)^2}$.`:String.raw`Differentiate in $s$ and change the sign: $-\dfrac{d}{ds}\dfrac{s}{s^2+b^2}=\dfrac{s^2-b^2}{(s^2+b^2)^2}$.`,
   String.raw`At $s=${f(s)}$: $F=${f(kind==='sin'?2*b*s:s*s-b*b)}/${f(D)}=${f((kind==='sin'?2*b*s:s*s-b*b)/D)}$.`];},
  second:$=>({F:laplace(t=>t*($.kind==='sin'?Math.sin($.b*t):Math.cos($.b*t)),$.s)}),
  cases:[cs({b:2,s:1.5,kind:'sin'},{F:.1536})]}),
 nc({id:'u3.power-shift',title:'Powers of t with an exponential factor',topics:['laplace-rules'],level:2,
  vars:{n:range(1,3,1),a:range(-2,-1,1),s:range(3,5,1),form:choice(['prod','tⁿe^(at)'],['shift','the s-shift of n!/s^(n+1)'])},
  text:(T,$)=>`Find the Laplace transform of ${['','t','t²','t³'][$.n]}e^(${lin([$.a,'t'])}) and evaluate it at s=${T.s}.`,
  parts:[part('F',$=>fact($.n)/($.s-$.a)**($.n+1),'F(s)',[[ $=>fact($.n)/$.s**($.n+1),'The exponential shifts s to s−a; the shift is missing.'],[$=>fact($.n)/($.s+$.a)**($.n+1),'Shift direction: e^(at) replaces s by s−a, not s+a.']])],
  valid:$=>$.a!==0,
  hints:['L{tⁿ}=n!/s^(n+1).','Multiplying by e^(at) replaces s by s−a.'],
  steps:($,f)=>{const n=$.n,p=['','s^2','s^3','s^4'][n];return [
   String.raw`Without the exponential, $\mathcal L\{${['','t','t^2','t^3'][n]}\}=${fact(n)}/${p}$.`,
   String.raw`Multiplying by $e^{${lin([$.a,'t'])}}$ replaces $s$ by $${lin([1,'s'],[-$.a,''])}$.`,
   String.raw`At $s=${f($.s)}$: $F=${fact(n)}/${f($.s-$.a)}^{${n+1}}=${f(fact(n)/($.s-$.a)**(n+1))}$.`];},
  second:$=>({F:laplace(t=>t**$.n*Math.exp($.a*t),$.s,$.a)}),
  cases:[kase('Flux check value: the closed form, checked by quadrature',{n:3,a:-1,s:3,form:'prod'},{F:6/256},{note:'Not from a source. The notes example uses a=−1/2; this one uses a=−1.'})]}),
 nc({id:'u3.delay-rule',title:'A flow that starts when a valve opens',topics:['laplace-rules'],level:3,
  vars:{r:range(2,6,2),c:range(5,15,5),s:choice([.1,'0.1'],[.2,'0.2'],[.05,'0.05']),form:choice(['shifted','a fresh ramp'],['raw','a ramp already under way'])},
  text:(T,$)=>`A valve on a pipe opens at t=${T.c} min. ${$.form==='shifted'?`The flow then grows from zero, by ${T.r} L/min every minute.`:`The pump behind it has been speeding up since t=0, so from then on the flow is ${T.r}t L/min.`} Before that nothing flows. Choose the formula for the flow q(t). Then find its Laplace transform at s=${T.s} per minute.`,
  parts:[pick('eq','flow',[
   ['shifted','q=r(t−c)u(t−c)','This starts from zero when the valve opens.'],
   ['raw','q=r t u(t−c)','This is already at rc when the valve opens.'],
   ['early','q=r t','This flows from t=0, with the valve shut.'],
  ],$=>$.form),
  part('F',$=>$.r*Math.exp(-$.c*$.s)*(1/$.s**2+($.form==='raw'?$.c/$.s:0)),'Q(s)',[[ $=>$.r*Math.exp(-$.c*$.s)*(1/$.s**2+($.form==='raw'?0:$.c/$.s)),$=>$.form==='raw'?'That is the ramp that starts from zero. Rewrite t as (t−c)+c before you use the delay rule.':'That adds a jump of rc. This flow starts from zero.'],[$=>$.r*(1/$.s**2+($.form==='raw'?$.c/$.s:0)),'The delay multiplies by e^(−cs). It is missing.']])],
  hints:['What is the flow just after the valve opens?','L{u(t−c)g(t−c)}=e^(−cs)G(s), once the flow is written in t−c.','L{t}=1/s² and L{1}=1/s.'],
  steps:($,f)=>{const {r,c,s}=$,raw=$.form==='raw',E=Math.exp(-c*s),G=r/s**2+(raw?r*c/s:0);return [
   raw?String.raw`The flow is $q=${f(r)}t\,u(t-${f(c)})$. It jumps to ${f(r*c)} L/min when the valve opens.`:String.raw`The flow is $q=${f(r)}(t-${f(c)})\,u(t-${f(c)})$. It starts from zero when the valve opens.`,
   raw?String.raw`Write it in $t-${f(c)}$: $${f(r)}t=${f(r)}(t-${f(c)})+${f(r*c)}$. So $G=\dfrac{${f(r)}}{s^2}+\dfrac{${f(r*c)}}{s}$.`:String.raw`It is already written in $t-${f(c)}$, with $g=${f(r)}t$. So $G=\dfrac{${f(r)}}{s^2}$.`,
   String.raw`At $s=${f(s)}$: $G=${f(G)}$ and $e^{-cs}=${f(E)}$.`,
   String.raw`$Q=${f(E)}\times${f(G)}=${f(E*G)}$.`];},
  second:$=>{const q=t=>t<$.c?0:$.r*($.form==='raw'?t:t-$.c);return {eq:q($.c+1e-6)>1?'raw':'shifted',F:laplace(q,$.s,0,[$.c])};},
  cases:[own({r:2,c:5,s:.2,form:'shifted'},{eq:'shifted',F:50*Math.exp(-1)})]}),
 nc({id:'u3.periodic',title:'The transform of a heater on a timer',topics:['laplace-rules'],level:2,
  vars:{p:range(2,4,1),on:range(5,15,5),off:range(10,20,5),s:choice([.05,'0.05'],[.1,'0.1'],[.2,'0.2']),ask:choice(['F','the transform of the heating'],['first','the integral over one period'])},derive:$=>({P:$.on+$.off}),
  text:(T,$)=>`A timer runs a heater ${T.on} min on and ${T.off} min off, starting at t=0. While it is on it warms a room by ${T.p} °C a minute. Call the heating h(t). At s=${T.s} per minute, find ${$.ask==='F'?'its Laplace transform H(s)':'the part that comes from the first period, ∫₀ᴾe^(−st)h dt'}.`,
  parts:[part('r',$=>$.p*(1-Math.exp(-$.s*$.on))/$.s/($.ask==='F'?1-Math.exp(-$.s*$.P):1),(T,$)=>$.ask==='F'?`H(${T.s})`:'first-period integral',[[ $=>$.p*(1-Math.exp(-$.s*$.on))/$.s/($.ask==='F'?1:1-Math.exp(-$.s*$.P)),$=>$.ask==='F'?'That is the first period alone. The later ones add the factor 1/(1−e^(−sP)).':'That is the whole transform. The question is about the first period.'],[$=>$.p/$.s,'That is a heater that never switches off.'],[$=>$.p*(1-Math.exp(-$.s*$.on))/$.s/(1-Math.exp(-$.s*$.off)),'The pattern repeats after the on time and the off time together.']])],
  valid:$=>$.ask==='F'||$.s*$.on<2.5,
  hints:['In the first period the heater is on only until the on time ends.','Each later period is the first one times another e^(−sP).','The factors add up to 1/(1−e^(−sP)).'],
  steps:($,f)=>{const q=Math.exp(-$.s*$.on),I=$.p*(1-q)/$.s,D=1-Math.exp(-$.s*$.P);return [
   String.raw`In the first period only the first ${f($.on)} min count: $I=\int_0^{${f($.on)}}${f($.p)}e^{-st}dt=\dfrac{${f($.p)}(1-e^{-${f($.on)}s})}{s}$.`,
   $.ask==='first'?String.raw`$e^{-${f($.on)}s}=${f(q)}$, so $I=${f($.p)}(1-${f(q)})/${f($.s)}=${f(I)}$.`:String.raw`$e^{-${f($.on)}s}=${f(q)}$, so the first period gives $I=${f(I)}$.`,
   ...($.ask==='F'?[String.raw`The period is $${f($.on)}+${f($.off)}=${f($.P)}$ min. Each later period brings another factor $e^{-${f($.P)}s}$, and the sum is $1/(1-e^{-${f($.P)}s})=${f(1/D)}$.`,
    String.raw`$H=${f(I)}\times${f(1/D)}=${f(I/D)}$.`]:[])];},
  // Every spell of heating added up one at a time.
  second:$=>{const spell=k=>simpson(t=>$.p*Math.exp(-$.s*t),k*$.P,k*$.P+$.on,1e-11);if($.ask==='first')return {r:spell(0)};let r=0;for(let k=0;k*$.P*$.s<32;k++)r+=spell(k);return {r};},
  cases:[own({p:3,on:10,off:10,s:.1,ask:'F'},{r:30/(1+Math.exp(-1))})]}),
 cc({id:'u3.rule-match',title:'Name the rule that produced the transform',topics:['laplace-rules'],
  vars:{op:choice(['t','t f(t)'],['exp','e^(at)f(t)'],['delay','u(t−c)f(t−c)'],['int','∫₀ᵗ f(τ)dτ'])},
  text:T=>`If L{f}=F(s), what is the transform of ${T.op}?`,
  parts:[pick('rule','transform',[
   ['dF','−F′(s)','Differentiating under the integral brings down −t.'],
   ['shift','F(s−a)','e^(at)e^(−st)=e^(−(s−a)t), so s moves to s−a.'],
   ['delay','e^(−cs)F(s)','Substitute τ=t−c; the factor e^(−cs) comes out of the integral.'],
   ['div','F(s)/s','Integrating in t divides by s, since the integral has derivative f and starts at 0.'],
  ],$=>({t:'dF',exp:'shift',delay:'delay',int:'div'})[$.op])],
  hints:['Write the defining integral with the new function inside.','Look for a substitution or a derivative in s that turns it back into F.'],
  steps:$=>[({t:'d/ds∫e^(−st)f dt=∫(−t)e^(−st)f dt.',exp:'∫e^(−(s−a)t)f dt=F(s−a).',delay:'∫_c^∞e^(−st)f(t−c)dt=e^(−cs)F(s).',int:'L{g′}=sG−g(0) with g=∫₀ᵗf gives F=sG.'})[$.op]],
  second:$=>({rule:({t:'dF',exp:'shift',delay:'delay',int:'div'})[$.op]}),
  cases:[cs({op:'t'},{rule:'dF'})]}),
];
