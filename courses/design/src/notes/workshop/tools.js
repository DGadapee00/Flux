export const tools = {
  model: ['Plate model', [
    ['w','Width',80,40,100], ['h','Height',32,20,50], ['t','Stock',2,0.1,8],
    ['p','Hole pitch',40,20,85], ['d','Hole Ø',6,3,12], ['base','Base pitch',40,20,85],
  ]],
  cost: ['Quote sheet', [['qty','Units',10,1,500,1],['days','Days left',12,1,90,1],['budget','Budget ($)',350,1,5000,1]]],
  inspect: ['Inspection bench', [
    ['size','Hole Ø',6.1,1,20], ['x','X error',0.1,-2,2], ['y','Y error',0.08,-2,2],
    ['u','Uncertainty ±',0.02,0,1], ['resolution','Readout step',0.01,0.001,1,0.001],
  ]],
  test: ['Experiment log', [['prediction','Prediction',5,-10000,10000],['limit','Tolerance ±',0.5,0,10000],['error','Uncertainty ±',0.1,0,10000]]],
};
export const defaults = Object.fromEntries(Object.values(tools).flatMap(([,fields]) => fields.map(([key,,v]) => [key,v])));

export function plate({w,h,p,d,base}) {
  const edge = Math.min(w-p-d,h-d)/2;
  const clearance = (d-5-Math.abs(p-base))/2;
  return {edge, clearance, valid: edge>0 && p>d};
}

export function scad({w,h,p,d,t,base}) {
  return `// Desk model, mm. Set assembly=true to view reference pins.
width=${w}; height=${h}; pitch=${p}; bore=${d}; stock=${t}; base=${base};
assembly=false;
$fn=96;
assert(width>pitch+bore && height>bore && pitch>bore);
difference(){
  cube([width,height,stock],center=true);
  for(side=[-1,1]) translate([side*pitch/2,0,0]) cylinder(d=bore,h=stock+1,center=true);
}
if(assembly) for(side=[-1,1]) color("orange")
  translate([side*base/2,0,0]) cylinder(d=5,h=stock+4,center=true);
`;
}

export function drawing({w,h,p,d,t,base}, template=false) {
  const holes = [-1,1].map(i=>`<circle cx="${i*p/2}" r="${d/2}" fill="white"/>
    ${template?'':`<circle cx="${i*base/2}" r="2.5" fill="#f2b451" opacity=".75"/>`}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Front and side of plate in millimeters" width="120mm" height="94mm" viewBox="-60 -40 120 94">
    <rect x="-60" y="-40" width="120" height="94" fill="#faf8f1"/>
    <g stroke="#16364a" stroke-width=".35" fill="${template?'none':'#d1e7ed'}">
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/>${holes}
    <path d="M${-p/2} -27v-6m0 3h${p}m0 -3v6M-52 46h20m-20 -1v2m20 -2v2"/>
    <rect x="${-w/2}" y="34" width="${w}" height="${t}"/></g>
    <g font-family="monospace" font-size="3.6" fill="#16364a" text-anchor="middle">
    <text y="-34">Pitch ${p} mm</text><text y="31">${w} × ${h} × ${t} mm · 2 × Ø${d} THRU</text>
    <text x="-42" y="51">20 mm</text><text x="14" y="49">P-01 / STUDY ONLY</text></g></svg>`;
}

export const quotes = [
  ['North',80,18,9,0], ['Vale',20,14,14,55], ['In-house',110,11,11,15],
];

export function inspect({size,x,y,u,d,resolution}) {
  // Simplified MMC exercise. Uncertainty bounds diameter and diametrical position separately.
  const pos = 2*Math.hypot(x,y);
  const allowed = s => 0.2+Math.max(0,s-d);
  const inside = (s,sign) => s+1e-10>=d && s<=d+0.2+1e-10 && pos+sign*u<=allowed(s)+1e-10;
  const pass = inside(size-u,1) && inside(size+u,1);
  const possible = size-u<=d+0.2+1e-10 && size+u>=d-1e-10 && inside(Math.min(size+u,d+0.2),-1);
  return {pos, zone:allowed(size), verdict: resolution/2>u ? 'Review uncertainty budget' : pass?'Within limits':possible?'Inconclusive':'Outside limits'};
}

export function readings({raw='',prediction,limit,error}) {
  if (/^,|,$|,\s*,/.test(raw.trim())) return null;
  const values = raw.trim().split(/[,\s]+/).map(Number);
  if (values.length<2 || !values.every(Number.isFinite)) return null;
  const mean = values.reduce((a,b)=>a+b,0)/values.length;
  const deviation = mean-prediction;
  const spread = Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/(values.length-1));
  if (!Number.isFinite(mean) || !Number.isFinite(spread)) return null;
  const verdict = Math.abs(deviation)+error<=limit+1e-10?'Within limits':Math.abs(deviation)-error>limit+1e-10?'Outside limits':'Inconclusive';
  return {mean,spread,deviation,verdict};
}

// ASCII DXF, millimetres. Closed blank profile and two through holes in the XY plane.
export function dxf({w,h,p,d}) {
  const corners = [[0,0],[w,0],[w,h],[0,h]];
  const lines = corners.flatMap(([x,y],i)=>{
    const [a,b] = corners[(i+1)%4];
    return [0,'LINE',8,'PROFILE',10,x,20,y,11,a,21,b];
  });
  const holes = [-1,1].flatMap(side=>[0,'CIRCLE',8,'HOLES',10,(w+side*p)/2,20,h/2,40,d/2]);
  return [0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
    ...lines,...holes,0,'ENDSEC',0,'EOF',''].join('\n');
}

// Numeric values only. Keep identifiers and free text out of spreadsheet formulas.
export function runCSV(v) {
  if (!readings(v)) return '';
  const rows=v.raw.trim().split(/[,\s]+/).map((x,i)=>[i+1,Number(x),v.prediction,v.limit,v.error].join(','));
  return ['trial,reading,prediction,tolerance,uncertainty',...rows].join('\n');
}

export const analysisScript = `"""Run python check_run.py readings.csv to check the workbook independently."""
import csv
import statistics
import sys

with open(sys.argv[1], newline="") as source:
    rows = list(csv.DictReader(source))
actual = [float(row["reading"]) for row in rows]
prediction = float(rows[0]["prediction"])
tolerance = float(rows[0]["tolerance"])
uncertainty = float(rows[0]["uncertainty"])
mean = statistics.mean(actual)
low, high = mean - uncertainty, mean + uncertainty
minimum, maximum = prediction - tolerance, prediction + tolerance
print("Mean", mean, "sample SD", statistics.stdev(actual))
print("Residuals", [value - prediction for value in actual])
if low >= minimum - 1e-10 and high <= maximum + 1e-10:
    print("Within limits")
elif high < minimum - 1e-10 or low > maximum + 1e-10:
    print("Outside limits")
else:
    print("Inconclusive")
`;
