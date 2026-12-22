export default {exam:'u3',title:'Fourier series and Laplace transforms',chapters:'3.1–3.7',file:'u3-fourier-laplace.html',load:()=>import('../content/u3-fourier-laplace.html?raw').then(m=>m.default),sections:[
{id:'s1',n:1,title:'Fourier coefficients',lab:'fourier',ch:['3.1'],topics:['fourier'],home:true,problems:['u3.coefficient','u3.mean','u3.period','u3.parity','u3.drive-filter']},
{id:'s2',n:2,title:'Convergence and operations',lab:'fourier',ch:['3.2'],topics:['fourier-operations'],problems:['u3.jump-value','u3.gibbs','u3.series-operation']},
{id:'s3',n:3,title:'Periodic forcing and resonance',lab:'fourier',ch:['3.2'],topics:['fourier-operations'],problems:['u3.derive-harmonics','u3.periodic-resonance','u3.mount-harmonic']},
{id:'s4',n:4,title:'Steps, impulses and derivatives',lab:'laplace',ch:['3.3'],topics:['causal-inputs'],problems:['u3.delta-weight','u3.step-vs-impulse','u3.soft-hammer']},
{id:'s5',n:5,title:'Step and impulse responses',lab:'laplace',ch:['3.3'],topics:['causal-inputs'],problems:['u3.derive-impulse','u3.impulse-response','u3.step-response','u3.tap-test']},
{id:'s6',n:6,title:'Convolution',lab:'convolution',ch:['3.4'],topics:['convolution'],problems:['u3.rc-history','u3.sensor-lag','u3.sin-convolution','u3.integration-convolution','u3.convolution-unit']},
{id:'s7',n:7,title:'The Laplace transform',lab:'convolution',ch:['3.5'],topics:['laplace-basics'],problems:['u3.transform','u3.delay-transform']},
{id:'s8',n:8,title:'Partial fractions and inverse transforms',lab:'laplace',ch:['3.6'],topics:['laplace-inverse'],problems:['u3.inverse-poles','u3.residue']},
{id:'s9',n:9,title:'Initial-value problems',lab:'laplace',ch:['3.6'],topics:['laplace-ivp'],problems:['u3.first-ivp','u3.motor-load','u3.heater-cycle','u3.choose-method','u3.initial-pulse']},
{id:'s10',n:10,title:'Transfer functions and poles',lab:'radio-tuner',ch:['3.7'],topics:['transfer'],problems:['u3.transfer','u3.transfer-state','u3.poles']},
{id:'s11',n:11,title:'A radio-clock tuner',lab:'radio-tuner',ch:['3.7'],topics:['transfer'],problems:['u3.radio-tuning','u3.ring-poles']},
{id:'s13',n:12,title:'More transform rules',lab:'laplace',ch:['3.5'],topics:['laplace-rules']},
{id:'s12',n:13,title:'Formula sheet',lab:null,ch:[]},]};
