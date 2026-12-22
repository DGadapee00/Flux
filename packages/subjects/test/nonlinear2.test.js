import test from 'node:test';import assert from 'node:assert/strict';import { jacobian2,localSystem,localJacobian } from '../src/math/nonlinear2.js';
test('analytic Jacobians agree with independent differences for nonlinear model families',()=>{for(const kind of ['centre','prey','potential'])for(const z of [[0,0],[1,1],[.2,-.1]]){const p={a:.3,b:2,c:.2,d:1},a=localJacobian(kind,z,p),n=jacobian2(z=>localSystem(kind,z,p),z);a.forEach((v,i)=>assert.ok(Math.abs(v-n[i])<1e-8));}});
test('densePath gives any time, on and between its nodes, as well as a direct integration does', async () => {
  const { densePath, localSystem } = await import('../src/math/nonlinear2.js');
  const { integrate } = await import('../src/math/ode.js');
  const f = (z) => localSystem('prey', z, { a: 1, b: 0.5, c: 0.75, d: 0.25 });
  const at = densePath(f, [4, 1], 20, 2000);
  for (const t of [0, 0.0137, 5, 13.333, 20]) {
    const want = integrate((_, z) => f(z), 0, [4, 1], t, 6000).end;
    at(t).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-8, `t=${t}: ${v} and ${want[i]}`));
  }
});
