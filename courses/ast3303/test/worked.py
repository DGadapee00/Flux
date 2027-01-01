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

# Unit 2. Gas constants in SI; clouds as balls of hydrogen and helium.
W['u2.2'] = dict(e=.6, A=1.86, x=sqrt(flux(1.86)))
half = sqrt(1 - .8 ** 2)
W['u2.4'] = dict(A=4 * half, f=1 / flux(4 * half), E=4 * half / 3.1)
d5 = 10 * sqrt(flux(11 + 2 - 1.55))
W['u2.5'] = dict(d=d5, a=1.55 / d5 * 1000)
# Count catches in m^3 and seconds: alpha = 2.6e-19 m^3/s.
al = 2.6e-19
W['u2.6'] = dict(R=(3e48 / (al * 3e8 ** 2) / (4 / 3 * pi)) ** (1 / 3) / PC, t=1 / (al * 3e8) / YR)
need = 4 / 3 * pi * (20 * PC) ** 3 * (2e7) ** 2 * al
W['u2.8'] = dict(Q=need, N=need / 1e49)
h, eV, mH, mu = 6.62607015e-34, 1.602176634e-19, 1.6735e-27, 2.33
W['u2.9'] = dict(E=h * c / 75e-9 / eV)
W['u2.11'] = dict(v=.5 / 1420.406 * c / 1000)
atoms = 5e23 / (h * 1.420406e9) / (.75 * 2.9e-15)
W['u2.13'] = dict(N=atoms, M=atoms * mH / MS)
W['u2.15'] = dict(n=30 * 80 / 1e6, x=1e6 / 80)
W['u2.17'] = dict(h=sqrt(3 * kB * 8000 / mH) / 1000, o=sqrt(3 * kB * 8000 / 16 / mH) / 1000)
def jeans(T, n):  # the mass at which 3MkT/(mu mH) = (3/5)GM^2/R
    rho = mu * mH * n * 1e6
    return solve(lambda lm: .6 * G * 10 ** lm / (10 ** lm / (4 / 3 * pi * rho)) ** (1 / 3) - 3 * kB * T / (mu * mH), 25, 38)
freefall = lambda n: sqrt(3 * pi / (32 * G * mu * mH * n * 1e6)) / YR / 1e6
W['u2.18'] = dict(m=10 ** jeans(20, 3000) / MS, t=freefall(3000))
W['u2.19'] = dict(t=2.1 * freefall(9000) / freefall(1000), x=10 ** (jeans(10, 1000) - jeans(10, 9000)))
W['u2.21'] = dict(t=freefall(200), R=1e9 / freefall(200) / 1e6, p=2 / (1e9 / freefall(200) / 1e6) * 100)

# Unit 3
KPC = 1000 * PC
mass = lambda V, R: (V * 1e3) ** 2 * R * KPC / G / MS
lap = lambda V, R: 2 * pi * R * KPC / (V * 1e3) / YR / 1e6
W['u3.2'] = dict(M=mass(180, 15), t=lap(180, 15))
W['u3.4'] = dict(t=lap(230, 8.2), n=4600 / lap(230, 8.2))
W['u3.6'] = dict(V=sqrt(G * 4e10 * MS / (20 * KPC)) / 1e3, f=100 * (1 - 4e10 / mass(200, 20)))
W['u3.7'] = dict(M=mass(220, 30) - mass(220, 15), x=(mass(220, 30) - mass(220, 15)) / 1e10)
# the same round model, added up in rings
def model(R, st, ha):
    n = 20000; dr = R / n; seen = 0; dark = 0; v2 = None
    for i in range(n):
        r = (i + .5) * dr
        seen += (4.5e10 / 2.6 ** 2 * r * exp(-r / 2.6) + 3e10 * .16 * r * r / (r * r + .16) ** 2.5) * dr
        dark += r * r / (r * r + 9) * dr
    return seen, dark
s8, h8 = model(8.2, 1, 1); k = (mass(230, 8.2) - s8) / h8
sR, hR = model(12, 1, 1); Ms, Mh = sR, .5 * k * hR
W['u3.8'] = dict(V=sqrt(G * (Ms + Mh) * MS / (12 * KPC)) / 1e3, f=100 * Mh / (Ms + Mh))
def dish(l, d):  # place, turn, project
    l = radians(l); x, y = d * sin(l), 8.2 - d * cos(l); R = hypot(x, y)
    return R, (230 * y / R - 230) * sin(l) + (230 * x / R) * cos(l)
Rc, vc = dish(40, 5)
W['u3.9'] = dict(R=Rc, v=vc)
W['u3.11'] = dict(R=8.2 * sin(radians(40)), V=70 + 230 * sin(radians(40)))
b = 8.2 * cos(radians(40)); q = sqrt(6 ** 2 - (8.2 * sin(radians(40))) ** 2)
W['u3.12'] = dict(n=b - q, f=b + q)
W['u3.14'] = dict(n=500 / lap(230, 8.2), i=degrees(atan(1 / (1 / tan(radians(25)) + 2 * pi * 500 / lap(230, 8.2)))))
W['u3.16'] = dict(R=220 / 20)
W['u3.17'] = dict(d=230 / 8.2 - 20, t=.5 / (1 / lap(230, 8.2) - 1 / (lap(20, 1))))
W['u3.19'] = dict(v=230 - 25 * 5, d=(230 - 25 * 5) * 1e3 * 5e6 * YR / PC)
W['u3.21'] = dict(M=.0088 * 4 / 3 * pi * 50 ** 3, p=100 * .0088 / (.0088 + .1))

# Unit 4
W['u4.2'] = dict(s=.01 * PC / AU, x=268000 / (.01 * PC / AU))
def rho_hold(r):  # tide = own pull for a ball of any size: mean density of the cloud
    return 2 * 4.3e6 * MS / (4 / 3 * pi * (r * PC) ** 3)
W['u4.4'] = dict(d=rho_hold(.2) / MS * PC ** 3, n=rho_hold(.2) / (2.33 * mH) / 1e6)
GMs = G * MS
kep = lambda a, P: 4 * pi ** 2 * (a * AU) ** 3 / (P * YR) ** 2 / GMs
W['u4.5'] = dict(M=kep(800, 11), n=800 * .4, v=sqrt(GMs * kep(800, 11) * (2 / (320 * AU) - 1 / (800 * AU))) / 1e3)
a6 = .05 / 206264.806 * 2e6 * PC / AU
W['u4.6'] = dict(a=a6 / 1000, M=kep(a6, 1e4))
W['u4.8'] = dict(r=(1 + .8) / (1 - .8), v=600 * 9)
W['u4.10'] = dict(d=1e7 / (4 / 3 * pi * (200 * AU / PC) ** 3))
rs = lambda M: 2 * G * M * MS / c ** 2
W['u4.11'] = dict(k=rs(1e8) / 1e3, a=rs(1e8) / AU, t=rs(1e8) / c / 60)
W['u4.12'] = dict(a=c * 600 / AU, x=c * 600 / rs(4.3e6))
W['u4.14'] = dict(a=rs(1e9) / AU, s=sqrt(27) * rs(1e9) / (1e7 * PC) * 206264.806e6)
W['u4.15'] = dict(w=30e-6 * 2e7, M=30e-6 / 206264.806 * 2e7 * PC / sqrt(27) / rs(1))
W['u4.17'] = dict(D=1.3e-3 / (40e-6 / 206264.806) / 1e3)
rt = lambda M, m, R: R * 6.957e8 * (2 * M / m) ** (1 / 3)
W['u4.19'] = dict(t=rt(1e7, 2, 2 ** .8) / AU, s=rs(1e7) / AU)
W['u4.21'] = dict(x=3 ** (5 / 3), m=2.5 * (5 / 3) * log10(3))

# Unit 5
W['u5.2'] = dict(n=10 * (1 - 54 / 90))
W['u5.4'] = dict(m=9e9 / 3, t=9e9 / 3 / 1e9)
def disc_share(x, n=40000):  # rings of a fading disc
    h = x / n; return sum((i + .5) * h * exp(-(i + .5) * h) * h for i in range(n))
W['u5.5'] = dict(f=100 * disc_share(1.678 * 1.5), m=-2.5 * log10(disc_share(1.678 * 1.5)))
W['u5.6'] = dict(h=9 / log(10 ** (2 / 2.5)), r=1.678 * 9 / log(10 ** (2 / 2.5)))
W['u5.8'] = dict(C=log10(12 / 2) * 5)
Mof = lambda L: 4.8 - 2.5 * log10(L)
TF = lambda V: 2e10 * (V / 200) ** 4
dist = lambda m, M: 10 * sqrt(10 ** ((m - M) / 2.5))
i9 = acos(.64); V9 = 300 / 2 / sin(i9)
W['u5.9'] = dict(i=degrees(i9), V=V9, L=TF(V9))
V10 = 360 / 2 / sin(radians(50))
W['u5.10'] = dict(V=V10, M=Mof(TF(V10)), d=dist(12, Mof(TF(V10))) / 1e6)
W['u5.12'] = dict(x=sqrt(TF(300 / 2) / TF(300 / 2 / sin(radians(40)))))
W['u5.13'] = dict(L=2e10 * (260 / 200) ** 4, d=dist(11, Mof(2e10 * (260 / 200) ** 4)) / 1e6)
cep = lambda P: -4 - 2.4 * (log(P) / log(10) - 1)
W['u5.21'] = dict(W=2 * 160 * sin(radians(45)), m=Mof(TF(160)) + 5 * log10(3e6))
W['u5.14'] = dict(M=cep(20), d=dist(24, cep(20)) / 1e6)
W['u5.16'] = dict(x=dist(25, cep(40)) / 1e6, y=dist(25 - .6, cep(40)) / 1e6)
W['u5.17'] = dict(d=dist(22, -4.0) / 1e6, M=7 - 5 * log10(dist(22, -4.0) / 10))
W['u5.18'] = dict(d=dist(16, -19.3) / 1e6, t=dist(16, -19.3) * 3.2616 / 1e6)
W['u5.20'] = dict(x=100 * (sqrt(10 ** (.2 / 2.5)) - 1), d=200 * sqrt(10 ** (.2 / 2.5)))

# Unit 6
GYR = 1e9 * YR
W['u6.2'] = dict(t=2000 * KPC / 1.2e6 / GYR, n=13 * GYR / (2000 * KPC / 1.2e6))
W['u6.3'] = dict(t=400 * KPC / 1e5 / GYR)
Mcl = 5 * (7e5) ** 2 * 800 * KPC / G / MS
W['u6.4'] = dict(M=Mcl, x=Mcl / (300 * 5e10))
W['u6.5'] = dict(s=6e12, g=5.4e13, n=6e12 / 6e10)
W['u6.7'] = dict(T=1.0e-27 * (8e5) ** 2 / kB / 1e6)
def ein(M, DL, DS): return sqrt(4 * G * M * MS / c ** 2 * (DS - DL) / (DL * DS) / (1e9 * PC)) * 206264.806
W['u6.9'] = dict(E=ein(1e14, 1, 3))
W['u6.10'] = dict(M=(25 / ein(1, .8, 2.4)) ** 2)
W['u6.11'] = dict(E=sqrt(5.2 * 1.3), b=5.2 - 1.3)
W['u6.13'] = dict(m=2.5 * log10(15), d=sqrt(15))
Mh = mass(230, 30)
W['u6.14'] = dict(M=Mh, r=30 * (1e9 / (2 * Mh)) ** (1 / 3))
fall = lambda m, r: 1.168 * (r * KPC) ** 2 * 2.3e5 / (3 * G * m * MS) / GYR
W['u6.17'] = dict(T=fall(5e9, 40), )
W['u6.18'] = dict(m=fall(1, 60) / 8)
Rsun = 6.957e8 / PC
W['u6.20'] = dict(p=1e12 * pi * (2 * Rsun) ** 2 * 200, n=1e10 * pi * (2 * Rsun) ** 2 * 200)

# Unit 7
W['u7.2'] = dict(M=15 - 5 * log10(8e7), L=10 ** ((4.8 - 15) / 2.5) * (8e7) ** 2, x=10 ** ((4.8 - 15) / 2.5) * (8e7) ** 2 / 3.5e10)
W['u7.3'] = dict(a=c * 6 * 3600 / AU, x=c * 6 * 3600 / rs(1e8))
LS = 3.828e26
W['u7.5'] = dict(D=3e12 * LS * YR / (.1 * c * c) / MS, y=1e9 / (3e12 * LS * YR / (.1 * c * c) / MS) / 1e6)
Led = 4 * pi * G * MS * 1.67262e-27 * c / 6.65246e-29 / LS
W['u7.6'] = dict(L=.2 * .1 * MS * c * c / YR / LS, f=100 * .2 * .1 * MS * c * c / YR / LS / (Led * 1e8))
W['u7.8'] = dict(m=3e12 * LS * 1e7 * YR / (.007 * c * c) / MS, n=3e12 * LS * 1e7 * YR / (.1 * c * c) / MS)
W['u7.9'] = dict(M=2e13 / Led, a=rs(2e13 / Led) / AU)
W['u7.11'] = dict(n=log(2e8 / 1000), t=log(2e8 / 1000) * 50 / .5)
def blob(b, th):  # two flashes from a moving lamp, one year apart
    th = radians(th); far = 1e7
    t = 1 + hypot(far - b * cos(th), b * sin(th)) - far
    return b * sin(th) / t, t * 365.25
W['u7.12'] = dict(v=blob(.95, 20)[0], d=blob(.95, 20)[1])
W['u7.14'] = dict(b=100 * sin(atan(6)), g=1 / cos(atan(6)))
W['u7.15'] = dict(v=.4e-3 / 206264.806 * 800e6 * PC / (YR * c))
W['u7.16'] = dict(t=150 * KPC / (.3 * c) / YR / 1e6)
Recho = 40 * 86400 * c
W['u7.17'] = dict(R=Recho / AU, M=4 * Recho * (2.5e6) ** 2 / G / MS)
W['u7.19'] = dict(M=3.1e8 * (250 / 200) ** 4, L=Led * 3.1e8 * (250 / 200) ** 4)
W['u7.20'] = dict(M=4.8 - 2.5 * log10(.01 * Led * 4.3e6), m=4.8 - 2.5 * log10(.01 * Led * 4.3e6) + 5 * log10(820))

print(json.dumps({k: {a: float(f'{b:.6g}') for a, b in v.items()} for k, v in W.items()}, indent=1))
