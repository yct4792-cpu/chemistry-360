import {EL} from '../data/species.js';
import {REACTIONS, FAM, SAFE, WHERE, NONE, DANGER, SP, matches} from '../data/all.js';
import {SOURCES, CHECKED_ON} from '../data/sources.js';
import {experiment, atoms, thumb, webglOk} from './lab.js';

const $ = (s,el=document) => el.querySelector(s), $$ = (s,el=document) => [...el.querySelectorAll(s)];
const store = { get(k,d){ try{ return localStorage.getItem('chem360.'+k) ?? d; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem('chem360.'+k,v); }catch(e){} } };
let lang = store.get('lang','both');
const T = ([en,zh]) => lang==='en' ? en : lang==='zh' ? zh : `${zh}<small class="en">${en}</small>`;
const t1 = ([en,zh]) => lang==='en' ? en : lang==='zh' ? zh : `${zh} · ${en}`;
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const GL = webglOk();
const sub = f => f.replace(/([A-Za-z\)])(\d+)(?![+\-]$)/g, '$1<sub>$2</sub>').replace(/(\d?)([+\-])$/, (m,n,s) => `<sup>${n}${s==='-'?'−':'+'}</sup>`);
const formula = k => {
  const f = SP[k][0];
  if (k==='I3-') return 'I<sub>3</sub><sup>−</sup>';
  if (k==='Zn2+'||k==='Cu2+') return k.slice(0,2)+'<sup>2+</sup>';
  if (k==='Starch') return 'starch'; if (k==='Starch·I3-') return 'starch·I<sub>3</sub><sup>−</sup>';
  if (f.includes('^')) { const [base,q] = f.split('^'); return sub(base)+`<sup>${q.replace('-','−')}</sup>`; }
  return sub(f);
};
const COND = {heat:['heat','加热'], electricity:['electricity','通电'], electric:['electricity','通电'], light:['light','光'], yeast:['yeast','酵母']};
const condText = r => { const c = r.cond; if (!c) return ''; if (c.startsWith('cat:')) { const n=c.slice(4); return n==='enzyme' ? t1(['enzyme','酶']) : `${t1(['catalyst','催化剂'])} ${n==='zeolite'?t1(['zeolite','沸石']):sub(n)}`; } return COND[c] ? t1(COND[c]) : ''; };
function equation(r, states=true){
  const side = l => l.map(([n,k,s]) => `<span class="term">${n>1?n+' ':''}${formula(k)}${states&&s?`<i class="st">(${s})</i>`:''}</span>`).join(' + ');
  const c = states ? condText(r) : '';
  return `<span class="eq">${side(r.left)} <b>${r.rev?'⇌':'→'}${c?`<small class="ecnd">${c}</small>`:''}</b> ${side(r.right)}</span>`;
}
const byId = id => REACTIONS.find(r => r.id===id);
const badge = r => `<span class="badge ${r.safe}">${r.safe==='home'?'🏠':r.safe==='school'?'🏫':'👀'} ${t1(SAFE[r.safe])}</span>`;

let views = [], timers = [];
const stopAll = () => { views.forEach(v => v.stop()); views = []; timers.forEach(clearInterval); timers = []; };

// ---------- home ----------
const filt = {fam:'', safe:'', q:''};
const thumbs = {};
let io = null;
function home(){
  const count = k => REACTIONS.filter(r => r.fam===k).length;
  const chips = (key, obj, all, icon) => `<div class="chips ${icon?'fams':''}"><button data-f="${key}" data-v="" class="${filt[key]===''?'on':''}">${t1(all)}${icon?` (${REACTIONS.length})`:''}</button>${Object.entries(obj).map(([k,v]) => `<button data-f="${key}" data-v="${k}" class="${filt[key]===k?'on':''}">${icon?v[2]+' ':''}${t1(v)}${icon?` (${count(k)})`:''}</button>`).join('')}</div>`;
  view.innerHTML = `<section class="hero"><h1>${T(['Mix it, see inside it','混一混，看里面'])}</h1>
    <p>${t1([`${REACTIONS.length} experiments in ${Object.keys(FAM).length} groups`, `${REACTIONS.length}个实验，分成${Object.keys(FAM).length}类`])}</p></section>
    <input id="q" type="search" placeholder="${lang==='en'?'Search: vinegar, gold, CO2…':'搜索：醋、铁、CO2…'}" value="${esc(filt.q)}">
    ${chips('fam',FAM,['All kinds','全部类型'],1)}${chips('safe',SAFE,['Any safety','全部'])}
    <div id="cards"></div>`;
  $('#q').oninput = e => { filt.q = e.target.value; list(); };
  $$('.chips button').forEach(b => b.onclick = () => { filt[b.dataset.f] = b.dataset.v; $$(`.chips button[data-f="${b.dataset.f}"]`).forEach(x => x.classList.toggle('on', x===b)); list(); });
  list();
  $('.fams button.on')?.scrollIntoView({block:'nearest', inline:'center'});
}
function list(){
  const q = filt.q.trim().toLowerCase();
  const hit = r => !q || [r.name,r.word].flat().join(' ').toLowerCase().includes(q) || [...r.left,...r.right].some(([,k]) => [SP[k][0],SP[k][2],SP[k][3]].join(' ').toLowerCase().includes(q));
  const rs = REACTIONS.filter(r => (!filt.fam||r.fam===filt.fam) && (!filt.safe||r.safe===filt.safe) && hit(r));
  const card = r => `<a class="card" href="#r-${r.id}"><div class="pic" data-id="${r.id}">${thumbs[r.id]?`<img src="${thumbs[r.id]}" alt="">`:FAM[r.fam][2]}</div>
    <div class="meta"><h3>${T(r.name)}</h3>${badge(r)}</div></a>`;
  $('#cards').innerHTML = Object.entries(FAM).map(([k,f]) => { const g = rs.filter(r => r.fam===k); return g.length ? `<h3 class="famh">${f[2]} ${t1(f)} <em>${g.length}</em></h3><p class="famd">${t1([f[3],f[4]])}</p><div class="cards">${g.map(card).join('')}</div>` : ''; }).join('') || `<p class="empty">${t1(['Nothing found.','没有找到。'])}</p>`;
  if (!GL) return;
  io?.disconnect();
  const queue = []; let busy = false;
  const work = () => { const el = queue.shift(); if (!el){ busy=false; return; } busy = true;
    if (el.isConnected){ const id=el.dataset.id; try { thumbs[id] ||= thumb(byId(id)); el.innerHTML = `<img src="${thumbs[id]}" alt="">`; } catch(e){} }
    setTimeout(work, 30); };
  io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting){ io.unobserve(e.target); queue.push(e.target); } }); if (!busy) work(); }, {root:view, rootMargin:'200px'});
  $$('#cards .pic').forEach(el => { if (!thumbs[el.dataset.id]) io.observe(el); });
}

// ---------- the 3D player ----------
const STEPS = [['Before: the starting substances','开始：原来的物质'],['Particles meet','粒子相遇'],['Old bonds break','旧化学键断开'],['Atoms regroup','原子重新组合'],['After: new substances','结果：新的物质']];
function player(box, r, mode){
  const tools = [];
  if (mode!=='atoms'){
    tools.push(`<div class="ctl"><span>🌡️ ${t1(['Temperature','温度'])}</span><div class="pick" data-k="temp"><button data-v="0">${t1(['Cool','低'])}</button><button data-v="1" class="on">${t1(['Room','常温'])}</button><button data-v="2">${t1(['Warm','高'])}</button></div></div>`);
    if (r.surface) tools.push(`<div class="ctl"><span>🪨 ${t1(['Solid pieces','固体'])}</span><div class="pick" data-k="fine"><button data-v="0" class="on">${t1(['Lump','块状'])}</button><button data-v="1">${t1(['Powder','粉末'])}</button></div></div>`);
    if (r.cat) tools.push(`<div class="ctl"><span>⚙️ ${r.catName==='enzyme' ? t1(['Helper (enzyme)','酶']) : t1(['Helper (catalyst)','催化剂'])}</span><div class="pick" data-k="cat"><button data-v="1" class="on">${t1(['With','有'])}</button><button data-v="0">${t1(['Without','没有'])}</button></div></div>`);
  }
  box.innerHTML = `<div class="stage ${mode}"></div>
    <div class="caption"></div>
    <div class="playbar"><button class="play">▶</button><input type="range" min="0" max="1000" value="0" aria-label="progress"><button class="replay" title="reset view">⟲</button></div>
    ${tools.join('')}
    <p class="note">${mode==='atoms' ? t1(['Atom colours below. This shows which atoms end up where, not the exact real path, which is faster and has more steps. Drag to turn, pinch to zoom.','下面是原子颜色。这里显示原子最后去了哪里，不是真实的精确过程（真实更快、步骤更多）。拖动旋转，双指缩放。'])
      : mode==='xray' ? t1(['X-ray view: a drawing of what is inside, not a real X-ray photo. Particles are millions of times smaller than shown, and there are far more of them. Orange dots = heat going out; blue dots = heat going in.','透视：这是“里面情况”的示意图，不是真的X光照片。真实粒子小几百万倍、数量多得多。橙点=放热；蓝点=吸热。'])
      : t1(['A simplified 3D picture; real speed and size differ. Drag to turn, pinch to zoom.','简化的3D画面，真实的快慢和大小不同。拖动旋转，双指缩放。'])}</p>
    ${mode==='atoms' ? `<div class="legend">${legend(r)}</div>` : ''}`;
  const stage = $('.stage',box), range = $('input',box), play = $('.play',box), cap = $('.caption',box);
  const st = {p:0, play:true, speed:1, xray:mode==='xray', secs: r.scene.days?14:10};
  const opt = {temp:1, fine:0, cat:1};
  const speed = () => { st.speed = [.45,1,2.1][opt.temp] * (opt.fine?2.2:1) * (r.cat&&!opt.cat?.18:1); };
  let shown = -1;
  const onTick = p => {
    range.value = Math.round(p*1000); play.textContent = st.play ? '❚❚' : '▶';
    let i = p<.06?0:p<.3?1:p<.5?2:p<.82?3:4, key;
    if (mode==='atoms') key = 'a'+i; else key = p<.04?'s':p>.97?'e':'m';
    key += opt.temp+''+opt.fine+opt.cat;
    if (key===shown) return; shown = key;
    if (mode==='atoms') cap.innerHTML = `<b>${i+1}/5</b> ${t1(STEPS[i])}${i===2&&view0.electrons?` <em>${t1(['yellow dots are electrons moving','黄点是电子在搬家'])}</em>`:''}`;
    else {
      let msg = p<.04 ? t1(['Ready.','准备好了。']) : p>.97 ? t1(r.see) : t1(['Reacting…','反应中…']);
      if (r.cat && !opt.cat) msg += ' · ' + t1(['without the catalyst it is very slow','没有催化剂就很慢']);
      else if (opt.temp===2) msg += ' · ' + t1(['warmer particles hit harder and more often: faster','温度高，粒子撞得更猛更多：更快']);
      else if (opt.temp===0) msg += ' · ' + t1(['cooler: slower','温度低：更慢']);
      if (opt.fine) msg += ' · ' + t1(['powder has more surface: faster','粉末表面积大：更快']);
      cap.innerHTML = msg;
    }
  };
  let view0 = {electrons:0};
  if (!GL){ stage.innerHTML = `<p class="empty">${t1(['This device cannot draw 3D.','这台设备无法显示3D。'])}</p>`; return; }
  view0 = mode==='atoms' ? atoms(stage, r, st, onTick) : experiment(stage, r, st, onTick);
  views.push(view0);
  play.onclick = () => { if (!st.play && st.p>=1) st.p = 0; st.play = !st.play; onTick(st.p); };
  range.oninput = () => { st.p = range.value/1000; st.play = false; onTick(st.p); };
  $('.replay',box).onclick = () => view0.reset();
  $$('.pick',box).forEach(g => $$('button',g).forEach(btn => btn.onclick = () => { opt[g.dataset.k] = +btn.dataset.v; $$('button',g).forEach(x=>x.classList.toggle('on',x===btn)); speed(); if (st.p>=1){ st.p=0; } st.play=true; shown=-1; onTick(st.p); }));
}
function elementsOf(list){ const o={}; list.forEach(([n,k]) => SP[k][1].atoms.forEach(([e]) => o[e]=(o[e]||0)+n)); return o; }
const legend = r => Object.keys(elementsOf(r.left)).map(e => `<span><i style="background:${EL[e][0]}"></i>${e.length<3&&!['R','In','St','Hb'].includes(e)?e+' ':''}${t1([EL[e][2],EL[e][3]])}</span>`).join('');

// ---------- energy picture ----------
function energy(r){
  if (!r.exo) return `<p>${t1(['Very little heat goes in or out here.','这个变化吸热放热都很小。'])}</p>`;
  const a = r.exo>0 ? 80 : 135, b = r.exo>0 ? 135 : 75, peak = 28;
  const path = (pk) => `M15 ${a} L80 ${a} C120 ${a} 125 ${pk} 160 ${pk} C195 ${pk} 200 ${b} 240 ${b} L305 ${b}`;
  return `<svg viewBox="0 0 320 170" class="graph" role="img" aria-label="energy diagram">
    <line x1="10" y1="160" x2="312" y2="160"/><line x1="10" y1="160" x2="10" y2="8"/>
    <path d="${path(peak)}" class="main"/>${r.cat?`<path d="${path(Math.min(a,b)-22)}" class="cat"/>`:''}
    <text x="18" y="${a-8}">${lang==='en'?'start':'开始'}</text><text x="260" y="${b-8}">${lang==='en'?'end':'结束'}</text>
    <text x="126" y="${peak-8}">${lang==='en'?'energy hill':'能量小山'}</text><text x="16" y="18">${lang==='en'?'energy':'能量'}</text></svg>
    <p><b>${t1(r.exo>0?['Gives out heat (exothermic)','放热反应']:['Takes in energy (endothermic)','吸热反应'])}</b>: ${t1(r.exo>0?['the end sits lower than the start.','结束时能量比开始低。']:['the end sits higher than the start, so energy must keep coming in.','结束时能量比开始高，要持续给能量。'])}${r.cat?' '+t1(['Dashed line: a catalyst gives a lower hill.','虚线：催化剂让小山变矮。']):''} <small>${t1(['(Shape only, not to scale.)','（只示意形状，不按比例。）'])}</small></p>`;
}

// ---------- one reaction ----------
let tab = 'exp';
function reaction(id){
  const r = byId(id); if (!r){ location.hash=''; return; }
  const n = REACTIONS.indexOf(r), prev = REACTIONS[(n-1+REACTIONS.length)%REACTIONS.length], next = REACTIONS[(n+1)%REACTIONS.length];
  view.innerHTML = `<div class="head"><a href="#home" class="back">‹</a><h2>${T(r.name)}</h2></div>
    <div class="row">${badge(r)}<span class="tagx">${FAM[r.fam][2]} ${t1(FAM[r.fam])}</span><span class="tagx">📍 ${t1(WHERE[r.where])}</span></div>
    <div class="eqbox">${equation(r)}<div class="word">${T(r.word)}</div></div>
    ${r.care?`<p class="care">⚠️ ${T(r.care)}</p>`:''}
    <div class="seg">${[['exp','🧪',['Experiment','实验']],['xray','🩻',['X-ray','透视']],['atoms','⚛️',['Atoms','微观']],['why','📖',['Why & proof','原理']]].map(([k,i,n2]) => `<button data-t="${k}" class="${tab===k?'on':''}">${i} ${lang==='en'?n2[0]:n2[1]}</button>`).join('')}</div>
    <div id="pane"></div>
    <div class="pager"><a href="#r-${prev.id}">‹ ${t1(['Previous','上一个'])}</a><a href="#r-${next.id}">${t1(['Next','下一个'])} ›</a></div>`;
  const pane = $('#pane');
  const show = () => {
    stopAll();
    if (tab!=='why'){ player(pane, r, tab); return; }
    const L = elementsOf(r.left), R2 = elementsOf(r.right), src = SOURCES[r.id];
    pane.innerHTML = `<div class="box"><h3>👀 ${t1(['What you see','看到什么'])}</h3><p>${T(r.see)}</p></div>
      <div class="box"><h3>💡 ${t1(['Why it happens (theory)','为什么（原理）'])}</h3><p>${T(r.why)}</p>${r.note?`<p class="small">${T(r.note)}</p>`:''}</div>
      <div class="box"><h3>⚡ ${t1(['Energy','能量'])}</h3>${energy(r)}</div>
      <div class="box"><h3>⚖️ ${t1(['Atom count: nothing is lost','数原子：一个也不少'])}</h3><table><tr><th>${t1(['Atom','原子'])}</th><th>${t1(['Before','反应前'])}</th><th>${t1(['After','反应后'])}</th><th></th></tr>
        ${Object.keys(L).map(e => `<tr><td>${t1([EL[e][2],EL[e][3]])}</td><td>${L[e]}</td><td>${R2[e]||0}</td><td>${L[e]===R2[e]?'✅':'❌'}</td></tr>`).join('')}</table></div>
      <div class="box"><h3>🔬 ${t1(['How chemists know (evidence)','怎么知道是真的（证据）'])}</h3><p>${T(r.proof)}</p>
        ${src ? `<p class="small">✔ ${t1(src[2]==='eq' ? [`Equation matched ${CHECKED_ON} with`, `方程式 ${CHECKED_ON} 对照过`] : [`What happens matched ${CHECKED_ON} with (not the equation as written here)`, `现象 ${CHECKED_ON} 对照过（方程式没有对照）`])}: <a href="${src[1]}" target="_blank" rel="noopener">${esc(src[0])}</a></p>`
              : `<p class="small">◻ ${t1(['Not checked against an outside source. Standard school chemistry.','没有对照外部资料，属于常见课本内容。'])}</p>`}</div>
      <div class="box"><h3>🏙️ ${t1(['Where you meet it','生活中在哪里'])}</h3><p>${T(r.use)}</p></div>`;
  };
  $$('.seg button').forEach(b => b.onclick = () => { tab = b.dataset.t; $$('.seg button').forEach(x => x.classList.toggle('on', x===b)); show(); });
  show();
}

// ---------- mix lab ----------
const CONDS = [['heat','♨️','Heat','加热'],['electric','⚡','Electricity','通电'],['light','☀️','Light','光照'],['leaf','🍃','Green leaf','绿叶'],['yeast','🍞','Yeast','酵母'],['enzyme','🧬','Enzyme','酶'],['catalyst','⚙️','Catalyst','催化剂']];
const CLEANERS = [['bleach','🧽','Bleach','漂白水'],['toilet','🚽','Toilet cleaner','洁厕剂'],['ammonia','🪟','Ammonia cleaner','含氨清洁剂'],['drain','🪠','Drain cleaner','通渠剂']];
const NICE = { 'H2O':['💧','Water','水'], 'NaCl':['🧂','Salt','食盐'], 'NaHCO3':['🧂','Baking soda','小苏打'], 'CH3COOH':['🍶','Vinegar','醋'], 'H+':['🍋','Lemon juice','柠檬汁'], 'H^+':['🧪','Acid (H⁺ ions)','酸（氢离子）'],
  'HIn':['🥬','Red cabbage juice','紫甘蓝汁'], 'H2O2':['🧴','Peroxide','双氧水'], 'CaCO3':['🪨','Chalk / limestone','粉笔/石灰石'], 'Starch':['🥔','Potato / rice','土豆/米饭'], 'I3-':['🟤','Iodine drops','碘液'],
  'C12H22O11':['🍬','Table sugar','白糖'], 'C6H12O6':['🍯','Glucose','葡萄糖'], 'C6H10O5':['🍞','Bread, wood (starch / fibre)','面包、木头（淀粉/纤维）'], 'C2H5OH':['🕯️','Alcohol','酒精'], 'Fat':['🫗','Cooking oil / fat','食油/脂肪'],
  'CH4':['🔥','Cooking gas (methane)','甲烷'], 'C':['⚫','Charcoal','木炭'], 'Fe':['📌','Iron','铁'], 'CuO':['⬛','Copper oxide','氧化铜'], 'H-turmeric':['🟡','Turmeric','姜黄'], 'H-pea':['🌸','Butterfly pea (bunga telang)','蝶豆花'],
  'H-phph':['🧪','Phenolphthalein','酚酞'], 'H-litmus':['📄','Litmus','石蕊'], 'H-orange':['🟠','Methyl orange','甲基橙'], 'SiO2':['⏳','Sand (silica)','沙'], 'C8H18':['⛽','Petrol (octane)','汽油'] };
const ACID_KEYS = ['HCl','H2SO4','H2SO3','HNO3','H3PO4','HCOOH','CH3COOH','C6H8O7','C4H6O6','C6H8O6','C3H6O3','H+','H^+','RCOOH','HI'];
const METALS = ['Li','Na','K','Mg','Ca','Al','Fe','Zn','Cu','Ag','Pb','Sn','Ti','Hg'];
const GASES = ['H2','O2','N2','Cl2','Br2','I2','O3','S','C','P4','Cl·','CO2','CO','SO2','SO3','NO','NO2','NH3','H2S','I3-','Starch'];
const groupOf = k => { const els = Object.keys(Object.fromEntries(SP[k][1].atoms.map(a => [a[0],1]))), ions = SP[k][1].atoms.some(a => a[4]!==0);
  if (METALS.includes(k)) return 'metal'; if (GASES.includes(k)) return 'gas'; if (ACID_KEYS.includes(k)) return 'acid';
  if (k.startsWith('H-')||k==='HIn') return 'dye'; if (/OH/.test(k) && /^(Na|K|Li|Ca|Mg|Al|Fe|Zn|Ni|Co|Cu)\(?OH/.test(k)) return 'base';
  if (els.every(e => e==='O'||METALS.includes(e)||['Mn','Si','Co','Ni','Cr'].includes(e)) && els.includes('O')) return 'oxide';
  if ((els.includes('C') && els.includes('H') && !ions) || ['Fat','Glycerol','PE','C6','Hb','H2O2','H2O'].includes(k)) return k==='H2O'||k==='H2O2'?'kitchen':'carbon';
  return 'salt'; };
const GROUPS = [['kitchen',['Water','水']],['cond',['Add energy or a helper','加能量或帮手']],['metal',['Metals','金属']],['gas',['Gases and non-metals','气体和非金属']],['acid',['Acids','酸']],['base',['Bases','碱']],['salt',['Salts and minerals','盐和矿物']],['oxide',['Oxides and ores','氧化物和矿石']],['carbon',['Carbon compounds','含碳化合物']],['dye',['Indicator colours','指示剂']],['danger',['Cleaners (safety check)','清洁剂（安全提醒）']]];
const ITEM = {};
CONDS.forEach(([k,i,en,zh]) => ITEM[k] = {i, n:[en,zh], g:'cond'});
CLEANERS.forEach(([k,i,en,zh]) => ITEM[k] = {i, n:[en,zh], g:'danger'});
const ICON = {metal:'🔩', gas:'🫧', acid:'🧪', base:'🧴', salt:'🧂', oxide:'🟫', carbon:'🛢️', dye:'🎨', kitchen:'💧'};
REACTIONS.forEach(r => r.mix.forEach(k => { if (ITEM[k] || !SP[k]) return; const g = groupOf(k), nice = NICE[k]; const cap = s => s[0].toUpperCase()+s.slice(1);
  ITEM[k] = nice ? {i:nice[0], n:[nice[1],nice[2]], g, f:formula(k)} : {i:ICON[g], n:[cap(SP[k][2]),SP[k][3]], g, f:formula(k)}; }));
const DKEY = {vinegar:'CH3COOH', peroxide:'H2O2', ethanol:'C2H5OH'};
const DANGERS = DANGER.map(([a,b,t]) => [DKEY[a]||a, DKEY[b]||b, t]);
const key = (a,b) => [a,b].sort().join('+');
export function outcome(a,b){
  const k = key(a,b);
  const d = DANGERS.find(([x,y]) => key(x,y)===k); if (d) return {type:'danger', text:d[2]};
  if ([a,b].some(x => ITEM[x]?.g==='danger')) return {type:'danger', text:['Never mix cleaning products with anything.','清洁剂不要和任何东西混合。']};
  const rs = matches(a,b).sort((x,y) => x.mix.length-y.mix.length);
  const n = NONE.find(([x,y]) => key(x,y)===k); if (n) return {type:'none', text:n[2], rs};
  if (rs.length) return {type:'react', rs};
  return {type:'unknown'};
}
let picked = [], shelfQ = '';
function mix(){
  const partners = a => a ? new Set(Object.keys(ITEM).filter(b => b!==a && outcome(a,b).type!=='unknown')) : null;
  const items = g => Object.entries(ITEM).filter(([,v]) => v.g===g).sort((x,y) => (NICE[y[0]]?1:0)-(NICE[x[0]]?1:0) || x[1].n[0].localeCompare(y[1].n[0]));
  view.innerHTML = `<section class="hero"><h1>${T(['Mix lab','混合实验室'])}</h1><p>${t1(['Pick two. Glowing tiles have an answer.','选两样。发亮的格子有答案。'])}</p></section>
    <div id="slots" class="slots"></div><div id="result"></div>
    <input id="sq" type="search" placeholder="${lang==='en'?'Find a substance…':'找物质…'}" value="${esc(shelfQ)}">
    ${GROUPS.map(([id,name]) => `<div class="grp"><h4>${t1(name)}</h4><div class="shelf ${id}">${items(id).map(([k,v]) => `<button data-k="${k}" data-s="${esc([v.n[0],v.n[1],k].join(' ').toLowerCase())}"><i>${v.i}</i><span>${lang==='en'?v.n[0]:lang==='zh'?v.n[1]:v.n[1]+'<br><small>'+v.n[0]+'</small>'}</span>${v.f?`<small class="f">${v.f}</small>`:''}</button>`).join('')}</div></div>`).join('')}`;
  const find = () => { const q = shelfQ.trim().toLowerCase(); $$('.shelf button').forEach(b => b.hidden = q && !b.dataset.s.includes(q)); $$('.grp').forEach(g => g.hidden = !$$('button',g).some(b => !b.hidden)); };
  $('#sq').oninput = e => { shelfQ = e.target.value; find(); };
  const show = (r, others) => {
    stopAll();
    $('#result').innerHTML = `<div class="result yes"><h2>✨ ${t1(r.name)}</h2>${badge(r)}<div class="eqbox">${equation(r)}</div><p class="need">${t1(['Needs','需要'])}: ${r.mix.map(k => ITEM[k] ? ITEM[k].i+' '+t1(ITEM[k].n) : '').filter(Boolean).join(' + ')}</p><div id="mp"></div>${r.care?`<p class="care">⚠️ ${T(r.care)}</p>`:''}<a class="btn" href="#r-${r.id}">${t1(['X-ray, atoms and the proof ›','看透视、原子和原理 ›'])}</a>
      ${others.length>1?`<p class="small">${t1([`${others.length} experiments use this pair:`,`有${others.length}个实验用到这一对：`])}</p><div class="others">${others.map(o => `<button data-r="${o.id}" class="${o===r?'on':''}">${t1(o.name)}</button>`).join('')}</div>`:''}</div>`;
    player($('#mp'), r, 'exp');
    $$('.others button').forEach(b => b.onclick = () => show(byId(b.dataset.r), others));
  };
  const draw = () => {
    stopAll();
    const p = partners(picked.length===1 ? picked[0] : null);
    $$('.shelf button').forEach(b => { b.classList.toggle('on', picked.includes(b.dataset.k)); b.classList.toggle('hint', !!p && p.has(b.dataset.k)); b.classList.toggle('dim', !!p && !p.has(b.dataset.k) && !picked.includes(b.dataset.k)); });
    $('#slots').innerHTML = [0,1].map(i => `<div class="slot">${picked[i] ? `<i>${ITEM[picked[i]].i}</i>${t1(ITEM[picked[i]].n)}` : '?'}</div>`).join('<b>+</b>') + (picked.length?'<button id="clear">✕</button>':'');
    const c = $('#clear'); if (c) c.onclick = () => { picked=[]; draw(); };
    const out = $('#result'); out.innerHTML = '';
    if (picked.length===1) { const solo = REACTIONS.filter(r => r.mix.length===1 && r.mix[0]===picked[0]); if (solo.length) { show(solo[0], solo); view.scrollTo({top:0, behavior:"smooth"}); } return; }
    if (picked.length<2) return;
    const o = outcome(...picked);
    if (o.type==='danger') out.innerHTML = `<div class="result danger"><h2>⛔ ${t1(['STOP. Never mix these!','停！绝对不要混！'])}</h2><p>${T(o.text)}</p><p>${t1(['If it happens: leave the room, get fresh air, tell a grown-up, call 999.','如果不小心混了：马上离开房间到通风处，告诉大人，打999。'])}</p></div>`;
    else if (o.type==='none') out.innerHTML = `<div class="result none"><h2>😐 ${t1(['No chemical reaction on their own','单这两样没有化学反应'])}</h2><p>${T(o.text)}</p>${o.rs.length?`<p class="small">${t1(['With something extra:','加上别的东西就会：'])} ${o.rs.map(r => `<a href="#r-${r.id}">${t1(r.name)}</a>`).join(' · ')}</p>`:''}</div>`;
    else if (o.type==='unknown') out.innerHTML = `<div class="result none"><h2>🤷 ${t1(['This pair is not in the app','这一对还没收录'])}</h2><p>${t1(['That does not mean it is safe. Never try an unknown mix.','这不代表安全。不认识的组合绝对不要试。'])}</p></div>`;
    else show(o.rs[0], o.rs);
    view.scrollTo({top:0, behavior:'smooth'});
  };
  $$('.shelf button').forEach(b => b.onclick = () => { const k=b.dataset.k; if (picked.includes(k)) picked = picked.filter(x=>x!==k); else if (picked.length>=2) picked=[k]; else picked.push(k); draw(); });
  draw(); find();
}

// ---------- quiz ----------
function quiz(){
  const shuffle = a => a.map(x => [Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  const opts = (right, pool) => shuffle([right, ...shuffle(pool.filter(x => x!==right)).slice(0,3)]);
  const make = (r,i) => {
    if (i%3===0){ const o = opts(r.id, REACTIONS.map(x=>x.id)); return {q:`${T(['Which word equation matches','哪一个文字方程式是'])}<br><b>${t1(r.name)}</b>?`, o:o.map(id=>t1(byId(id).word)), a:o.indexOf(r.id), why:equation(r,false)}; }
    if (i%3===1){ const names = Object.values(FAM).map(f=>t1(f)), right = t1(FAM[r.fam]); const o = opts(right,names); return {q:`<b>${t1(r.name)}</b><br>${equation(r,false)}<br>${T(['What kind of reaction is it?','这是哪一类反应？'])}`, o, a:o.indexOf(right), why:t1(r.why)}; }
    const o = Object.keys(SAFE); return {q:`<b>${t1(r.name)}</b><br>${T(['Who may do this one?','这个实验谁可以做？'])}`, o:o.map(k=>t1(SAFE[k])), a:o.indexOf(r.safe), why:r.care?t1(r.care):t1(r.see)};
  };
  const qs = shuffle(REACTIONS).slice(0,10).map(make); let i=0, score=0;
  const show = () => {
    if (i>=qs.length){ view.innerHTML = `<section class="hero"><h1>🏆 ${score} / ${qs.length}</h1><p>${t1(score>7?['Great chemist!','小化学家！']:['Good try. Play again!','不错，再来一次！'])}</p><button class="btn" id="again">${t1(['Play again','再玩一次'])}</button></section>`; $('#again').onclick = quiz; return; }
    const x = qs[i];
    view.innerHTML = `<section class="hero"><h1>${T(['Quiz','问答'])}</h1><p>${i+1} / ${qs.length} · ⭐ ${score}</p></section><div class="box quiz"><p class="qq">${x.q}</p>${x.o.map((o,j)=>`<button class="opt" data-j="${j}">${o}</button>`).join('')}<div id="fb"></div></div>`;
    $$('.opt').forEach(b => b.onclick = () => { const ok = +b.dataset.j===x.a; if (ok) score++; $$('.opt').forEach((o,j) => { o.disabled=true; if (j===x.a) o.classList.add('right'); }); if (!ok) b.classList.add('wrong');
      $('#fb').innerHTML = `<p>${ok?'✅':'❌'} ${x.why}</p><button class="btn" id="nx">${t1(['Next','下一题'])} ›</button>`; $('#nx').onclick = () => { i++; show(); }; });
  };
  show();
}

// ---------- safety ----------
function safety(){
  const checked = REACTIONS.filter(r => SOURCES[r.id]).length, eqs = REACTIONS.filter(r => SOURCES[r.id]?.[2]==='eq').length;
  view.innerHTML = `<section class="hero"><h1>${T(['Safety first','安全第一'])}</h1></section>
    <div class="box"><h3>${t1(['The three labels','三种标签'])}</h3>${Object.keys(SAFE).map(k => `<p>${badge({safe:k})}</p>`).join('')}
      <p>${T(['Even “home” ones need a grown-up beside you, goggles, and washing hands after. Never taste anything.','就算“在家做”的实验也要大人在旁、戴护目镜、做完洗手。什么都不要尝。'])}</p></div>
    <div class="box danger"><h3>⛔ ${t1(['Never mix these','这些绝对不能混'])}</h3>${DANGERS.map(([a,b,t]) => `<p><b>${ITEM[a].i} ${t1(ITEM[a].n)} + ${ITEM[b].i} ${t1(ITEM[b].n)}</b><br>${T(t)}</p>`).join('')}
      <p class="small">${t1(['The bleach and peroxide warnings match the','漂白水和双氧水的警告对照过'])} <a href="https://www.nj.gov/health/workplacehealthandsafety/occupational-health-surveillance/Hazard_Alert-Mixing-Cleaners.pdf" target="_blank" rel="noopener">New Jersey Health Department</a>. ${t1(['Drain cleaner + toilet cleaner is general advice, not checked there.','通渠剂+洁厕剂是一般常识，该资料没有提到。'])}</p></div>
    <div class="box"><h3>🆘 ${t1(['If something goes wrong (Malaysia)','出事了怎么办（马来西亚）'])}</h3><p>${T(['Emergency: 999. National Poison Centre (USM): 04-653 6999, Monday to Friday 8am to 10pm, weekends and holidays 8am to 5pm. Rinse skin or eyes with lots of running water for a long time, and get a grown-up at once.','紧急电话：999。国家毒物中心（USM）：04-653 6999，周一至周五早8点至晚10点，周末和假日早8点至下午5点。皮肤或眼睛沾到，用大量清水长时间冲洗，马上叫大人。'])}</p></div>
    <div class="box"><h3>ℹ️ ${t1(['What this app is and is not','这个应用能做什么、不能做什么'])}</h3><ul>
      <li>${T([`It has ${REACTIONS.length} chosen experiments, not every reaction in the world. Chemists know many millions.`,`收录了${REACTIONS.length}个精选实验，不是世界上所有反应。已知的反应有千千万万。`])}</li>
      <li>${T(['The 3D views are drawings to help you understand. They are not experiments and prove nothing by themselves.','3D画面是帮助理解的示意图，不是实验，本身不能证明任何事。'])}</li>
      <li>${T([`Every equation is checked by the computer so atoms and charges balance. ${checked} of ${REACTIONS.length} experiments have an outside page linked: ${eqs} where the equation matched, ${checked-eqs} where only what happens matched. The other ${REACTIONS.length-checked} are standard school chemistry that was not compared with an outside page. The other words on each page (history, uses, evidence) were not all checked.`,`每个方程式都由电脑核对过原子和电荷守恒。${REACTIONS.length}个实验中有${checked}个附有外部资料：${eqs}个对照了方程式，${checked-eqs}个只对照了现象。其余${REACTIONS.length-checked}个是常见课本内容，没有对照外部资料。页面上其他文字（历史、用途、证据）没有全部核对。`])}</li>
      <li>${T(['The evidence text describes real tests and history. Nothing was tested in a real lab for this app.','“证据”说的是真实的检验方法和历史。本应用没有在实验室里做过任何实测。'])}</li></ul></div>`;
}

// ---------- shell ----------
const view = $('#view');
function route(){
  stopAll(); io?.disconnect();
  const h = location.hash.slice(1);
  const nav = h==='mix'?'mix':h==='quiz'?'quiz':h==='safety'?'safety':'home';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href')==='#'+nav));
  if (h.startsWith('r-')) reaction(h.slice(2)); else if (nav==='mix') mix(); else if (nav==='quiz') quiz(); else if (nav==='safety') safety(); else home();
  view.scrollTop = 0;
}
function chrome(){
  const names = {home:['Reactions','反应'], mix:['Mix lab','混合'], quiz:['Quiz','问答'], safety:['Safety','安全']};
  $$('#nav a').forEach(a => { $('span',a).textContent = names[a.getAttribute('href').slice(1)][lang==='en'?0:1]; });
  $$('#langs button').forEach(b => b.classList.toggle('on', b.dataset.l===lang));
  $('.brand').textContent = lang==='en' ? '⚗️ Chemistry 360' : '⚗️ 化学 360';
  document.documentElement.lang = lang==='en'?'en':'zh';
}
$$('#langs button').forEach(b => b.onclick = () => { lang=b.dataset.l; store.set('lang',lang); chrome(); route(); });
if (store.get('dark','0')==='1') document.documentElement.classList.add('dark');
$('#theme').onclick = () => { const d = document.documentElement.classList.toggle('dark'); store.set('dark', d?'1':'0'); };
addEventListener('hashchange', route);
window.CHEM = {REACTIONS, outcome, ITEM, FAM};
chrome(); route();
if ('serviceWorker' in navigator && location.protocol==='https:' && !/claude|anthropic/i.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(()=>{});
