
export default {
 fourier:[
 {id:'fo-gibbs',scenario:'square',ask:'The motor drive jumps between −24 V and +24 V. Raise the highest harmonic from 9 to 19. Does the spike beside the jump sink below 26.4 V, which is 10% over?',apply(s){s.N=19;},watch:[{id:'small',label:'is the peak below 26.4 V?',get:(c,s)=>c.peak<1.1*s.A}],mode:'bool',expect:{small:false},why:'The peak settles near 1.179 times the height, about 28.3 V. More harmonics make the spike narrower. They do not make it lower.'},
 {id:'fo-midpoint',scenario:'square',ask:'At the jump, t = 0, does the sum of the harmonics equal the value on the left, −24 V?',apply(s){s.t=0;s.N=19;},watch:[{id:'left',label:'is the sum −24 V?',get:(c,s)=>Math.abs(c.sum+s.A)<1e-8}],mode:'bool',expect:{left:false},why:'Every sine is zero there, so the sum is 0, half way between the two sides. The value at one point does not change any coefficient.'},
 ],
 laplace:[
 {id:'la-existing',scenario:'moving',ask:'The push is delayed until 0.5 s. The machine was let go 12 mm from rest. Does it stay still until the push lands?',apply(s){s.t=.2;},watch:[{id:'still',label:'is the velocity zero at 0.2 s?',get:c=>Math.abs(c.v)<1e-8}],mode:'bool',expect:{still:false},why:'Only the answer to the push waits for the push. The free motion started at t = 0.'},
 {id:'la-jump',scenario:'impulse',ask:'A tap of 16 N s lands on the 64 kg machine at rest. What has changed at that instant?',apply(s){s.t=s.delay;},watch:[{id:'positionJump',label:'has the machine moved?',get:c=>Math.abs(c.x)>1e-8},{id:'velocityJump',label:'is it already at 0.25 m/s?',get:c=>Math.abs(c.v-.25)<1e-8}],mode:'bool',expect:{positionJump:false,velocityJump:true},why:'Integrate the equation across the tap. What is left is mΔv = J, so Δv = 16/64 = 0.25 m/s. The position has had no time to change.'},
 ],
 convolution:[
 {id:'co-memory',scenario:'pulse',ask:'The warm gust ends at 8 s. Does the probe read zero at once?',apply(s){s.t=8.01;},watch:[{id:'empty',label:'is the reading zero just after?',get:c=>Math.abs(c.y)<1e-8}],mode:'bool',expect:{empty:false},why:'The input is zero, but the warm air that came before still counts. Its share fades with time constant 1/a = 4 s.'},
 {id:'co-product',scenario:'pulse',ask:'Make the probe twice as quick: a from 0.25 to 0.5 per second. Is the highest reading twice as high?',apply(s){s.a=.5;},watch:[{id:'double',label:'is the peak above 60 °C?',get:c=>c.peak>60}],mode:'bool',expect:{double:false},why:'The reading is an average of the recent air, so it can never pass the 40 °C of the gust. The peak goes from 31.1 to 38.0 °C.'},
 ],
 'radio-tuner':[
 {id:'ra-tune',scenario:'tuned',ask:'Make L 20% larger and leave C alone. Is the tuner still set to 60 kHz?',apply(s){s.L*=1.2;},watch:[{id:'same',label:'is f₀ still 60 kHz?',get:c=>Math.abs(c.f0-60000)<1e-5}],mode:'bool',expect:{same:false},why:'f₀ varies as 1/√(LC). A larger L lowers it to 54.8 kHz. To stay on the station, C must come down by the same factor.'},
 {id:'ra-memory',scenario:'tuned',ask:'Halve the resistance. The peak gets sharper. What happens to the time the ringing takes to fade?',apply(s){s.R/=2;},watch:[{id:'tau',label:'fading time 2L/R',get:c=>c.tau}],mode:'factor',expect:{tau:2},why:'The fading rate is R/(2L), so half the resistance fades in twice the time. A choosy tuner is a slow one.'},
 ],
};
