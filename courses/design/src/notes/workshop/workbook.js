import { courseStore } from '../../storage.js';
import { examForLab } from '../../data/catalog.js';
import { phases, jobs } from './syllabus.js';
import { library, experiments, skills } from './library.js';
import { project } from "./records.js";
import { analysisScript, runCSV, dxf, tools, plate, drawing, scad, inspect, quotes, readings } from './tools.js';
import { assemblyView } from './assembly.js';
import './workbook.css';

const store = courseStore();
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const download = (name, text) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type:'application/octet-stream'}));
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};

export function mountWorkbook() {
  const dialog = document.createElement('dialog');
  dialog.id = 'workbook';
  dialog.setAttribute('aria-label','Design project workbook');
  document.body.append(dialog);
  const $ = s => dialog.querySelector(s);
  let last = store.getItem('workbook');
  const state = project(store.readJSON('workbook'));
  if (!state || (last && !store.readJSON('workbook'))) {
    dialog.textContent = 'This workbook could not be read. Restore a valid hub backup. Your saved copy was left untouched.';
    const openError = () => dialog.showModal();
    document.getElementById('btn-workbook').addEventListener('click',openError);
    if(new URLSearchParams(location.search).has('workbook')) openError();
    return;
  }
  const v = state.values;
  let tab = 'Assignment';
  let bench = 'model';
  let view, solid=false, lift=0;
  const job = () => jobs[state.index];
  const record = () => state.records[state.index] ??= {fields:[], log:[], status:'Draft'};
  const done = () => Object.values(state.records).filter(r=>r.status==='Reviewed').length;
  function save() {
    if (store.getItem('workbook')!==last) {
      $('#saved').textContent='Another tab changed this workbook. Export edits and reload.';
      return;
    }
    try {
      store.writeJSON('workbook',state);
      if (store.getItem('workbook')!==JSON.stringify(state)) throw Error();
      last = JSON.stringify(state);
      $('#saved').textContent = 'Saved on this device';
    } catch {
      $('#saved').textContent = 'Save failed. Export your work now.';
    }
  }
  const options = (arr,i) => arr.map((s,n)=>`<option value="${n}" ${n===i?'selected':''}>${esc(s)}</option>`).join('');
  const button = (action,title) => `<button type="button" data-action="${action}">${title}</button>`;
  function show() {
    const j = job();
    record();
    const [phase,weeks,review] = phases[j.phase];
    dialog.innerHTML = `<header><div><small>DESIGN PRACTICE / UNIT 3</small><h2>Sensor mount</h2></div>
      <div><small id="saved">Local workbook</small>${button('export','Export portfolio')}${button('close','Close')}</div></header>
      <nav aria-label="Workbook">${['Assignment','Bench','Library','Portfolio'].map(t=>`<button aria-pressed="${tab===t}" data-action="${t}">${t}</button>`).join('')}</nav>
      <div class="wb-layout"><aside><small>${done()} / ${jobs.length} reviewed</small>
      <progress max="${jobs.length}" value="${done()}"></progress>
      <label>Inbox<select id="inbox">${phases.map(([name],p)=>`<optgroup label="${p+1} · ${name}">${jobs.map((a,i)=>a.phase===p?`<option value="${i}" ${state.index===i?'selected':''}>${i+1}. ${a.title} · ${esc(state.records[i]?.status || 'New')}</option>`:'').join('')}</optgroup>`).join('')}</select></label>
      <label>Mode<select id="mode">${options(['Learn','Practice','Engineer'],state.mode)}</select></label>
      <p>Weeks ${weeks} · ${phase}<br>${review}</p>
      ${button('prev','← Back')}${button('next','Next →')}
      <details ${state.index===0 && tab==='Assignment' && matchMedia('(min-width:701px)').matches?'open':''}><summary>Customer brief</summary>
      <p>Make a removable dummy sensor mount for a desk exhibit. Fit two Ø5 mm paper pins on 40 mm centers inside a 90 × 45 mm footprint. Keep the center 24 × 16 mm clear for a paper sensor. Aim for a tool-free swap in 15 seconds. Ten production copies are due in 12 days for $350.</p>
      <p>Use paper for the physical prototype. Production quotes and metal records are fictional. Keep rocket hardware virtual.</p></details>
      <details><summary>Daily routine</summary><p>08:00 triage the inbox. 09:00 agree on the interface. 10:00 model and check. 13:00 resolve a shop question. 15:00 review evidence. 16:30 log owners and deadlines.</p>
      <label>Shift log · date, priority, blocker, owner and deadline<textarea id="shift" rows="5">${esc(state.shift)}</textarea></label></details>
      <a href="../rocket/" target="_blank" rel="noopener">Rocket walkthrough ↗</a></aside>
      <article>${tab==='Assignment'?assignment(j):tab==='Bench'?workspace():tab==='Library'?references():portfolio()}</article></div>`;
    $('[data-action="prev"]').disabled = !state.index;
    $('[data-action="next"]').disabled = state.index===jobs.length-1;
    if(tab==='Bench') refresh();
    dialog.scrollTop=0;
    if(matchMedia('(max-width:700px)').matches && dialog.open) dialog.scrollTop=$('article').offsetTop-$('nav').offsetHeight;
    save();
  }

  function assignment(j) {
    const r = record();
    const unit = ['grain','coldwork'].includes(j.lab)?'ema3010/u6':`design/${examForLab(j.lab).id}`;
    return `<small>${state.index+1} / ${jobs.length} · From ${j.from} · ${esc(r.status)}</small>
      <h2>${j.title}</h2><p>${j.brief}</p>
      ${state.mode===2?'':`<details ${state.mode===0?'open':''}><summary>Worked example</summary><p>${j.example}</p></details>
      <a target="_blank" rel="noopener" href="../${unit.split('/')[0]}/#/${unit}/${j.lab}">Explore the ${j.lab} lab ↗</a>`}
      ${state.mode===1?'<p>Use the Bench to capture evidence. Compare your answer with the example and record one difference.</p>':''}
      ${state.mode===2?'<p>Work independently. Supply file references and defend your assumptions without the worked example.</p>':''}
      <h3>Working record</h3>
      ${r.status==='Recheck'?'<p>Recheck the evidence against the latest design. Record what changed before logging a new review.</p>':''}
      ${j.fields.map((f,i)=>`<label>${f}<textarea data-field="${i}" rows="2">${esc(r.fields[i])}</textarea></label>`).join('')}
      <label>Review notes · role, challenge, response and next action<textarea id="review">${esc(r.review)}</textarea></label>
      <p>${button('Bench','Capture bench evidence')} ${button('snapshot','Freeze revision')} ${button('reviewed','Log review')}</p>
      <p role="status" id="feedback"></p><small>Review is self-reported. Keep external CAD and test files with your export.</small>
      ${r.log.map(entry=>`<details><summary>${esc(entry.title)}</summary><pre>${esc(entry.text)}</pre></details>`).join('')}`;
  }

  function references() {
    return `<h2>Field library</h2><p>Search the study notes, mock records and reference index. Obtain licensed standards through your library.</p>
      <input type="search" id="search" aria-label="Search references" placeholder="Try MMC, M-04 or milling">
      ${library.map(([name,text])=>`<details><summary>${name}</summary><p>${text}</p></details>`).join('')}
      <a href="../rocket/#sources" target="_blank" rel="noopener">Systems engineering sources ↗</a>
      <h3>Related courses</h3>${Object.entries({ema3010:'Materials',statics:'Statics',egn3321:'Dynamics',egn3331:'Mechanics',egn3203:'Computation',eml3015:'Fluids',eml3100:'Thermodynamics I',eml3101:'Thermodynamics II',eml4140:'Heat transfer',eel3111:'Circuits',sta3032:'Statistics',dome:'Manufacturing',satellite:'Vibration'}).map(([id,label])=>`<a target="_blank" rel="noopener" href="../${id}/">${label} ↗</a> `).join('')}`;
  }

  function workspace() {
    const [name,fields] = tools[bench];
    return `<label>Bench tool<select id="tool">${options(Object.values(tools).map(t=>t[0]),Object.keys(tools).indexOf(bench))}</select></label>
      <h2>${name}</h2>
      <p>${({
        model:'Dimensions in mm. Gold shows the base pins. Check nominal fit, then check tolerance extremes separately. Freeze a revision before edits. Model edits reopen reviewed mount records.',
        inspect:'Training coupon in mm. Hole size ranges from the model diameter to 0.20 above it. Position Ø0.20 at MMC. Assume a straight normal axis and the same uncertainty bound for size and diametrical position. Capture each hole separately.',
        cost:'Compare setup, unit price, delivery and inspection charges. All figures are fictional. Check exclusions and quality before award.',
        test:'Use classroom equipment only with appropriate supervision. For each run record units, instrument and configuration. The tolerance applies to the mean. Supply the uncertainty of the mean including instrument effects.',
      })[bench]}</p>
      ${bench==='test'?`<label>Experiment<select id="experiment">${options(experiments.map(e=>e[0]),v.experiment||0)}</select></label>
        <p>${experiments[v.experiment||0][1]}</p><label>Raw readings · separate with commas or spaces<textarea data-value="raw">${esc(v.raw)}</textarea></label>`:''}
      ${bench==='inspect'?'<label>Measurement source<select id="gauge">'+['Coordinate report','Calipers','Pin gauge','Optical comparator'].map(g=>'<option '+(v.gauge===g?'selected':'')+'>'+g+'</option>').join('')+'</select></label>':''}
      <div class="wb-fields">${fields.map(([key,label,,min,max,step])=>`<label>${label}<input data-value="${key}" type="number" min="${min}" max="${max}" step="${step||0.01}" value="${esc(v[key])}" required></label>`).join('')}</div>
      <div id="output" aria-live="polite"></div>
      <label>Evidence ID, units, setup and source (measured or simulated)<input id="source" value="${esc(v.source)}"></label>
      ${button('capture','Attach to '+job().title)} ${button('Assignment','Return to record')}
      <p id="feedback" role="status"></p>`;
  }

  function refresh() {
    const out = $('#output');
    const valid = !dialog.querySelector('article input:invalid');
    let canSave = valid;
    if (!valid) out.textContent = 'Check each number and its range.';
    else if(bench==='model') {
      const {valid:fits,edge,clearance} = plate(v);
      canSave = fits;
      out.innerHTML = (solid && fits ?
        '<div id="assembly"></div><p>Drag to orbit. Gold pins, blue plate and green sensor.</p>'+button('flatten','Drawing')+button('lift',lift?'Seat parts':'Separate parts')+button('resetView','Reset view') :
        drawing(v)+(fits?button('orbit','Inspect in 3D'):''))+`<p>${fits?`Edge web ${edge.toFixed(2)} mm · Radial clearance ${clearance.toFixed(2)} mm. ${clearance<0?'Pin interference.':''} ${v.w>90||v.h>45?'Outside envelope.':''} ${v.p-v.d<24?'Sensor overlap.':''}`:'Hole crosses edge or overlaps. Revise the profile.'}</p>
      ${fits?button('solid','OpenSCAD model')+button('profile','DXF profile')+button('print','1:1 SVG template'):''}`;
      if(solid && fits) {
        try {
          view ??= assemblyView();
          view.update($('#assembly'),v,lift);
        } catch {
          solid=false;
          $('#assembly').innerHTML=drawing(v)+'<p>3D unavailable. Open the SCAD file for the assembly.</p>';
        }
      }
    } else if(bench==='cost') {
      out.innerHTML = quotes.map(([name,setup,unit,days,check])=>{
        const total = setup+unit*v.qty+check;
        return `<p><b>${name} · $${total} · ${days} days</b><br>Setup $${setup} + $${unit} each + $${check} inspection. ${days>v.days?'Late.':''} ${total>v.budget?'Over budget.':''}</p>`;
      }).join('');
    } else if(bench==='inspect') {
      const {pos,zone,verdict} = inspect(v);
      out.textContent = `${verdict}. Ø${v.d} minimum. Diametrical error ${pos.toFixed(3)} mm. Zone Ø${zone.toFixed(3)} mm including bonus. Check calibration and full axis separately.`;
      if(v.gauge && v.gauge!=='Coordinate report') {
        out.textContent = 'Hold for axis evidence. '+({
          Calipers:'Jaw contact can screen a diameter. It does not locate the full axis.',
          'Pin gauge':'A plain pin checks a size boundary without tying it to a datum frame.',
          'Optical comparator':'A projected outline alone cannot establish axis orientation through the thickness.',
        })[v.gauge];
      }
    } else {
      const data = readings(v);
      out.textContent = data?`${data.verdict}. Mean ${data.mean.toFixed(4)} · sample SD ${data.spread.toFixed(4)} · residual ${data.deviation.toFixed(4)}`:'Enter at least two finite readings or capture your prediction before testing.';
      if(data) out.insertAdjacentHTML('beforeend','<p>'+button('csv','Readings CSV')+button('python','Python check')+'</p><small>Save both files together. Run python check_run.py readings.csv to compare interval endpoints.</small>');
      canSave = !v.raw?.trim() || !!data;
    }
    $('[data-action="capture"]').disabled = !canSave;
  }

  function portfolio() {
    return `<h2>Portfolio</h2><p>Hub backups include this workbook. Export a readable record with evidence and revision history. External files stay on your device.</p>
      ${jobs.map((j,i)=>`<details><summary>${i+1}. ${j.title} · ${esc(state.records[i]?.status||'New')}</summary><pre>${esc(report(j,i))}</pre></details>`).join('')}
      <h3>Frozen revisions</h3>${state.history.map((h,i)=>`<details><summary>Rev ${i+1} · ${esc(h.date)}</summary><pre>${esc(h.text)}</pre></details>`).join('')||'No snapshots yet.'}
      <h3>Competency review</h3><p>Choose a demonstrated level and cite a record or reviewer observation. Aim for independent work across the core skills and transfer in selected areas.</p>
      ${skills.map((s,i)=>`<label>${s}<select data-rating="${i}">${options(['Unrated','1 · Recognize','2 · Explain','3 · With guidance','4 · Independent','5 · Defend in a new situation'],state.ratings[i]||0)}</select><input aria-label="${s} evidence" data-proof="${i}" placeholder="Evidence ID and observation" value="${esc(state.ratings['p'+i])}"></label>`).join('')}`;
  }
  function report(j,i) {
    const r = state.records[i];
    return [j.title+' / '+(r?.status||'New'), ...j.fields.map((f,k)=>f+'\n'+(r?.fields[k]||'')),r?.review,...(r?.log||[]).map(e=>e.title+'\n'+e.text)].join('\n\n');
  }
  const current = () => [state.shift,scad(v),...jobs.map(report)].join('\n\n');
  function update(e) {
    const el=e.target;
    const {value,id,dataset:d} = el;
    if(id==='search') {
      dialog.querySelectorAll('article details').forEach(item=>item.hidden=!item.textContent.toLowerCase().includes(value.toLowerCase()));
      return;
    }
    if(id==='inbox') { state.index=Number(value); tab='Assignment'; return show(); }
    if(id==='mode') { state.mode=Number(value); return show(); }
    if(id==='tool') { bench=Object.keys(tools)[Number(value)]; return show(); }
    if(id==='experiment') {
      const runs=state.runs??={};
      runs[v.experiment||0]={raw:v.raw??'',prediction:v.prediction,limit:v.limit,error:v.error};
      v.experiment=Number(value);
      const run=runs[v.experiment];
      if(run && [run.prediction,run.limit,run.error].every(Number.isFinite) && typeof run.raw==='string') {
        v.raw=run.raw; v.prediction=run.prediction; v.limit=run.limit; v.error=run.error;
      }
      else v.raw='';
      return show();
    }
    if(d.rating) state.ratings[d.rating]=Number(value);
    if(d.proof) state.ratings['p'+d.proof]=value;
    if(id==='gauge') { v.gauge=value; refresh(); }
    if(id==='shift') state.shift=value;
    if(id==='source') v.source=value;
    if(d.field || id==='review') {
      const r=record();
      if(id==='review') r.review=value;
      else r.fields[d.field]=value;
      if(r.status==='Reviewed') {
        r.status='Recheck';
        $('article small').textContent= (state.index+1)+' / '+jobs.length+' · From '+job().from+' · Recheck';
        $('progress').value=done();
        $('aside small').textContent=done()+' / '+jobs.length+' reviewed';
        $('#inbox').selectedOptions[0].textContent=(state.index+1)+'. '+job().title+' · Recheck';
      }
    }
    if(d.value) {
      if(el.validity.valid) {
        v[d.value]=el.type==='number'?Number(value):value;
        if(bench==='model') Object.entries(state.records).forEach(([i,r])=>{
          if(jobs[i].phase<7 && r.status==='Reviewed') r.status='Recheck';
        });
      }
      refresh();
    }
    save();
  }
  dialog.addEventListener('input',update);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('click',e=>{
    const a=e.target.dataset.action;
    if(!a) return;
    if(a==='close') return dialog.close();
    if(a==='export') return download('portfolio.txt',[current(),...state.history.map(h=>h.date+'\n'+h.text),...skills.map((s,i)=>s+' '+(state.ratings[i]||0)+' '+(state.ratings['p'+i]||''))].join('\n\n'));
    if(a==='resetView') return view?.reset();
    if(a==='orbit'||a==='flatten') { solid=a==='orbit'; return refresh(); }
    if(a==='lift') { lift=lift?0:22; return refresh(); }
    if(a==='csv') return download('readings.csv',runCSV(v));
    if(a==='python') return download('check_run.py',analysisScript);
    if(a==='solid') return download('plate.scad',scad(v));
    if(a==='profile') return download('plate.dxf',dxf(v));
    if(a==='print') return download('plate.svg',drawing(v,true));
    if(a==='Bench' && tab==='Assignment') {
      bench = ({8:'cost',10:'inspect',11:'inspect',15:'test',17:'test',18:'inspect',20:'cost',23:'test'})[state.index] || 'model';
    }
    const r=record();
    const date=new Date().toISOString();
    if(a==='prev'||a==='next') { state.index+=a==='prev'?-1:1; tab='Assignment'; }
    else if(a==='capture') {
      if(!v.source?.trim()) return $('#feedback').textContent='Identify the source and units first.';
      const fields=tools[bench][1].map(([key,label])=>label+' '+v[key]);
      if(bench==='inspect') fields.push('Nominal Ø '+v.d+' mm',v.gauge||'Coordinate report');
      if(bench==='test') fields.push(experiments[v.experiment||0][0],v.raw);
      r.log.push({title:tools[bench][0]+' · '+date,text:[v.source,...fields,$('#output').innerText].join('\n')});
      v.source='';
      if(r.status==='Reviewed') r.status='Recheck';
      tab='Assignment';
    } else if(a==='snapshot') {
      state.history.push({date,text:current()});
      tab='Portfolio';
    } else if(a==='reviewed') {
      const missing=job().fields.filter((_,i)=>!r.fields[i]?.trim());
      if(missing.length||!r.review?.trim()) return $('#feedback').textContent='Complete all fields and document the review first.';
      r.status='Reviewed';
      r.log.push({title:'Review · '+date,text:r.review+' · '+['Learn','Practice','Engineer'][state.mode]});
    } else tab=a;
    show();
  });
  const open=()=>{ show(); dialog.showModal(); };
  document.getElementById('btn-workbook').addEventListener('click',open);
  if(new URLSearchParams(location.search).has('workbook')) open();
}
