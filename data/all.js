// Puts the hand-written reactions and the compact rows together.
import {SP} from './species.js';
import './species2.js';
import {REACTIONS as BASE, SAFE, WHERE, NOREACT, DANGER} from './reactions.js';
import {JOIN, SPLIT, SWAP} from './more1.js';
import {SOLID, ACID, GAS} from './more2.js';
import {FIRE, REDOX, ELECTRO} from './more3.js';
import {ORGANIC, LIFE, EARTH, MAKE} from './more4.js';
import {fromSmiles} from './smiles.js';

export {SAFE, WHERE, DANGER, SP};
for (const [k,s,en,zh] of [['H^+','[H+]','hydrogen ion (from acid)','氢离子（来自酸）'],['Zn^2+','[Zn+2]','zinc ion','锌离子']]) SP[k]=[k, fromSmiles(s), en, zh];

export const FAM = {
  join:['Joining (synthesis)','化合反应','🤝','Two or more become one','几种物质合成一种'],
  split:['Splitting (decomposition)','分解反应','✂️','One breaks into several','一种拆成几种'],
  swap:['Taking a place (displacement)','置换反应','🔁','A stronger element pushes another out','强的元素把弱的赶出来'],
  solid:['Making a solid (precipitation)','沉淀反应','❄️','Two liquids, one new solid','两种液体生成固体'],
  acid:['Acids, bases and indicators','酸碱与指示剂','🧪','Neutralising and colour tests','中和与变色'],
  gas:['Making gas bubbles','产气反应','🫧','Fizz!','冒泡！'],
  fire:['Burning','燃烧','🔥','Fuels and elements in oxygen','燃料和元素在氧中燃烧'],
  redox:['Electron swaps and colours','氧化还原与变色','🌈','Electrons move, colours change','电子搬家，颜色改变'],
  electro:['Electricity and batteries','电化学与电池','🔋','Chemistry and current','化学与电流'],
  organic:['Carbon chemistry','有机化学','🛢️','Fuels, smells and plastics','燃料、香味和塑料'],
  life:['Your body and living things','生命与身体','🌿','Chemistry inside life','生命里的化学'],
  earth:['Nature and environment','自然与环境','🌏','Air, rain, sea and soil','空气、雨、海和土'],
  make:['Industry and materials','工业与材料','🏭','Metals, glass, chips','金属、玻璃、芯片']
};
// where each of the first 42 belongs
const MOVE = {'h2-o2':'join','rust':'redox','haber':'make','contact':'make','lightning':'earth','electrolysis':'electro','alumina':'electro',
  'blast':'make','marble':'gas','soda-vinegar':'gas','ocean':'earth','cave':'earth','lemon-cell':'electro','peroxide-yeast':'split',
  'ozone':'earth','polymer':'organic','soap':'organic','methane':'fire','ethanol-burn':'fire'};
BASE.forEach(r => { if (MOVE[r.id]) r.fam = MOVE[r.id]; });

const byLabel = {}; for (const [k,v] of Object.entries(SP)) byLabel[v[0]] ??= k;
const DROP = new Set(['br2-ki','caso4-ppt','mgco3-heat','k2co3-hcl']); // keeps the total at 200
const pair = s => s.split('|');
const PALE = '#e2f0f7';
const light = h => { const n=parseInt(h.slice(1),16), c=[n>>16,(n>>8)&255,n&255]; return (Math.max(...c)+Math.min(...c))/510; };
// hydrogen chloride gas is a molecule; 'HCl' on its own is the acid, drawn as two ions
SP['HCl^g'] = ['HCl', fromSmiles('[H]Cl'), 'hydrogen chloride', '氯化氢'];
function scene(code){
  const i = code.indexOf(':'), v = code.slice(0,i), a = code.slice(i+1).split(','), ft = (a[0]||'').split('>');
  const has = w => a.includes(w);
  switch(v){
    case 'jar': return {v:'jar', item:a[0], flame:a[1], smoke:a[2]};
    case 'heat': return {v:'burner', item:'powder', from:ft[0], to:ft[1], steam:has('steam')?1:0, bubbles:has('steam')?0:1};
    case 'stove': return a[1]==='coal' ? {v:'coal', flame:a[0]} : {v:'stove', flame:a[0], lamp:has('lamp')?1:0, torch:has('torch')?1:0, soot:has('soot')?1:0};
    case 'tube': return {v:'dish', from:ft[0], to:ft[1]};
    case 'swirl': return {v:'flask', liq:ft[0], liqTo:ft[1], pour:PALE, thumbAt: light(ft[1])>.85 ? .14 : .8};
    case 'beaker': return {v:'beaker', liq:ft[0], liqTo:ft[1], lumps:a[1]&&a[1]!=='bubbles'?a[1]:null, ppt:a[1]&&a[1]!=='bubbles'?a[1]:null, bubbles:has('bubbles')?40:0};
    case 'flask': return {v:'flask', liq:ft[0], liqTo:ft[1], bubbles:60};
    case 'metal': { const l=a[1].split('>'); return {v:'tube', lumps:a[0], liq:l[0], liqTo:l[1], bubbles:50}; }
    case 'strip': { const l=a[2].split('>'); return {v:'beaker', strip:a[0], coat:a[1], liq:l[0], liqTo:l[1]}; }
    case 'ppt': { const [p,l] = a[0].split('/'); return {v:'tube', ppt:p, liq:l||PALE, liqTo:'#eef1f3', pour:PALE}; }
    case 'gas': return {v:'flask', liq:a[0], lumps:a[1], bubbles:55, balloon:1, shrink:1};
    case 'glasses': return {v:'glasses', colors:a, thumbAt:.8};
    case 'trough': return {v:'trough', liq:ft[0], liqTo:ft[1], ball:a[1]};
    case 'electro': return {v:'electro', liq:a[0]};
    case 'plate': { const l=a[1].split('>'); return {v:'plate', coat:a[0], liq:l[0], liqTo:l[1]}; }
    case 'battery': return {v:'battery', a:a[0], b:a[1], la:a[2], lb:a[3]};
    case 'reactor': return {v:'reactor', gas:a[0]};
    case 'pellets': return {v:'reactor', gas:a[0], pellets:1};
    case 'nail': return {v:'coat', from:ft[0], to:ft[1]};
    case 'furnace': return a[0] ? {v:'furnace', c1:a[0], c2:a[1], out:a[2]} : {v:'furnace'};
    case 'sky': return {v:'sky', sun:1, sky:a[1]};
    case 'potato': return {v:'bread'};
    default: return {v};
  }
}
const lower = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase()+s.slice(1) : s;
function equationSides(eq){
  let [body, cond=''] = eq.split(' @');
  const rev = body.includes(' <> ') ? 1 : 0;
  const side = s => s.split(' + ').map(t => {
    const m = t.match(/^(?:(\d+) )?(.+?)(?:\((s|l|g|aq)\))?$/);
    const k = SP[m[2]] ? m[2] : byLabel[m[2]];
    if (!k) throw new Error('unknown substance '+m[2]+' in '+eq);
    return [+(m[1]||1), k==='HCl'&&m[3]==='g' ? 'HCl^g' : k, m[3]||''];
  });
  const [l, r] = body.split(rev ? ' <> ' : ' > ');
  return {left:side(l), right:side(r), rev, cond};
}
const CARE = {
  h:['Do it with a grown-up, wear goggles, and taste nothing.','要大人陪着做，戴护目镜，什么都不尝。'],
  s:['School lab only, with goggles and a teacher.','只在学校实验室做，戴护目镜、老师带领。'],
  w:['Watch only. Do not try this.','只看不做。']
};
const SAFEKEY = {h:'home', s:'school', w:'watch'};
const WHEREKEY = {k:'kitchen', b:'body', n:'nature', l:'lab', i:'industry'};
function evidence(sides){
  const has = k => sides.right.some(x => x[1]===k);
  if (has('H2')) return ['Collected gas lit with a splint gives a “squeaky pop”: that is hydrogen.','收集的气体点火有“噗”的爆鸣声：是氢气。'];
  if (has('O2')) return ['A glowing splint relights in the gas: that is oxygen.','带火星的木条在气体里复燃：是氧气。'];
  if (has('CO2')) return ['The gas, bubbled into limewater, turns it milky: that is carbon dioxide.','气体通入石灰水变浑浊：是二氧化碳。'];
  if (sides.right.some(x => x[2]==='s') && sides.left.some(x => x[2]==='aq')) return ['The new solid can be filtered out, dried and weighed; it looks and behaves unlike what you started with.','生成的固体可以过滤、晾干、称重，性质和原料不同。'];
  return ['Chemists weigh everything in a closed container (same total before and after) and test the products to show new substances formed.','化学家在密闭容器里称重（前后总质量相同），并检验生成物，证明有新物质。'];
}
function row(fam, line){
  const c = line.split('|');
  const [id,s,w,en,zh,eq,sc,energy,see,seeZ,why,whyZ,use,useZ,care,careZ] = c;
  if (c.length!==14 && c.length!==16) throw new Error('bad row '+id+' has '+c.length+' fields');
  const sides = equationSides(eq), safe = SAFEKEY[s];
  const word = lang => ['left','right'].map(k => sides[k].map(([,key]) => lang ? SP[key][3] : lower(SP[key][2])).join(' + ')).join(sides.rev?' ⇌ ':' → ');
  return {id, fam, safe, where:WHEREKEY[w], name:[en,zh], word:[word(0),word(1)], ...sides, exo:energy==='+'?1:energy==='-'?-1:0,
    cat:sides.cond.startsWith('cat') ? 1 : 0, catName:sides.cond.split(':')[1],
    surface:['metal','gas'].includes(sc.split(':')[0]) ? 1 : 0,
    scene:scene(sc), see:[see,seeZ], why:[why,whyZ], use:[use,useZ], proof:evidence(sides),
    care: care ? [care+(safe==='watch'?' Watch only.':''), careZ+(safe==='watch'?'只看不做。':'')] : CARE[s]};
}
const groups = {join:JOIN, split:SPLIT, swap:SWAP, solid:SOLID, acid:ACID, gas:GAS, fire:FIRE, redox:REDOX, electro:ELECTRO, organic:ORGANIC, life:LIFE, earth:EARTH, make:MAKE};
const EXTRA = Object.entries(groups).flatMap(([f,t]) => t.trim().split('\n').map(l => row(f,l))).filter(r => !DROP.has(r.id));
const order = Object.keys(FAM);
export const REACTIONS = [...BASE, ...EXTRA].sort((a,b) => order.indexOf(a.fam)-order.indexOf(b.fam));

// ---------- what the mix lab needs ----------
const CONDTILE = {heat:'heat', electricity:'electric', electric:'electric', light:'light', yeast:'yeast'};
const ACIDS = ['HCl','H2SO4','HNO3','CH3COOH','C6H8O7','H^+'], BASES = ['NaOH','KOH','Ca(OH)2','NaHCO3'];
REACTIONS.forEach(r => {
  const set = new Set(r.left.map(x => x[1].replace('HCl^g','HCl')));
  const c = r.cond || '';
  if (CONDTILE[c]) set.add(CONDTILE[c]);
  if (c.startsWith('cat')) { const n=c.split(':')[1]; set.add(n==='enzyme'?'enzyme':n==='MnO2'?'MnO2':'catalyst'); }
  if (r.id==='photosynthesis') set.add('leaf');
  if (r.id==='rust') set.add('H2O');
  if (r.id==='cabbage') { set.add('CH3COOH'); set.add('NaHCO3'); }
  if (r.scene.v==='glasses' && r.id!=='cabbage') [...ACIDS.slice(0,1),'CH3COOH',...BASES.slice(0,1),'NaHCO3'].forEach(x => set.add(x));
  if (r.id==='cave') set.add('H2O');
  r.mix = [...set];
});
export const NONE = [
  ['Cu','HCl'],['Ag','HCl'],['NaCl','H2O'],['oil','H2O'],['Zn','H2O'],['Cu','H2O'],['Ag','H2O'],['NaCl','CH3COOH'],['oil','CH3COOH'],['N2','H2O']
].map((p,i) => [...p, NOREACT[i][2]]);
export const matches = (a,b) => REACTIONS.filter(r => r.mix.includes(a) && r.mix.includes(b));
