#!/usr/bin/env python3
"""The worked case of every problem, done apart from the course's own code: SI units, counting or stepping.
Run `python3 test/worked.py > test/worked.json`. The course's test compares them."""
import json
from math import *
G, c, MS, PC, AU, YR, kB = 6.6743e-11, 2.99792458e8, 1.98841e30, 3.0856775815e16, 1.495978707e11, 3.15576e7, 1.380649e-23
W = {}

def solve(f, lo, hi):
    s = f(hi) > f(lo)
    for _ in range(200):
        m = (lo + hi) / 2
        if (f(m) > 0) == s: hi = m
        else: lo = m
    return lo

# Unit 1. Light falls as 1/d^2, so a flux ratio gives the distance.
flux = lambda dm: 100 ** (dm / 5)
W['u1.2'] = dict(d=10 * sqrt(flux(11 - .6)))
W['u1.3'] = dict(r=sqrt(flux(2)), n=sqrt(flux(2)) ** 3)
W['u1.6'] = dict(A=3., f=(1 / 2.511886) ** 3)
W['u1.7'] = dict(d=10 * sqrt(flux(15 - 2 + 2)) / 1000, x=sqrt(flux(2)))
W['u1.8'] = dict(d=solve(lambda d: flux(d) * (100 * d) ** 2 - flux(18), .1, 50))
W['u1.10'] = dict(d=10 * sqrt(flux(15.5 - .4 - .6)) / 1000)
W['u1.11'] = dict(x=(20 + 14 + 8 + 4 - 6) / 5)
W['u1.13'] = dict(s=5., z=25 / 5)
yr_kms = lambda arcsec, pc: arcsec / 206264.806 * pc * PC / YR / 1000
W['u1.14'] = dict(d=10., v=yr_kms(.8, 10))
t, r = yr_kms(1, 10), .08 / 656.28 * c / 1000
W['u1.15'] = dict(t=t, r=r, v=sqrt(t * t + r * r))
best = min((hypot(4 * PC - 40e3 * s * 1e9, 30e3 * s * 1e9), s) for s in [k * .5 for k in range(20000)])
W['u1.17'] = dict(q=best[0] / PC, y=best[1] * 1e9 / YR / 1000)
W['u1.20'] = dict(V=pi * 15000 ** 2 * 600, N=.1 * pi * 15000 ** 2 * 600 / 1e9)
W['u1.21'] = dict(m=5 * log10(2) + 2, x=4 * 100 ** (2 / 5))

print(json.dumps({k: {a: float(f'{b:.6g}') for a, b in v.items()} for k, v in W.items()}, indent=1))
