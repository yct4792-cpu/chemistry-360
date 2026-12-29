// Machine check: every equation balances (atoms and charge) using the very models drawn on screen.
import {EL} from '../data/species.js';
import {REACTIONS,NONE,DANGER,SP,matches} from '../data/all.js';

function parse(f){ // element counts from the written formula
  if (f==='Starch') return {St:1};
  if (f==='Starch·I3-') return {St:1,I:3};
  if (f==='I3-') return {I:3};
  if (f==='Zn2+'||f==='Cu2+'||f==='H+') return {[f.replace(/[\d+]/g,'')]:1};
  const body=f.replace(/\^.*$/,'').replace(/(\d?[+-])$/,''), total={};
  for (const part of body.split('·')){
    const lead=part.match(/^(\d+)/); const mult=lead?+lead[1]:1; let s=lead?part.slice(lead[1].length):part;
    const stack=[{}]; const re=/\(|\)(\d*)|([A-Z][a-z]?)(\d*)/g; let m;
    while((m=re.exec(s))){
      if(m[0]==='(') stack.push({});
      else if(m[0][0]===')'){ const g=stack.pop(), n=+(m[1]||1); for(const k in g) stack.at(-1)[k]=(stack.at(-1)[k]||0)+g[k]*n; }
      else stack.at(-1)[m[2]]=(stack.at(-1)[m[2]]||0)+ +(m[3]||1);
    }
    for(const k in stack[0]) total[k]=(total[k]||0)+stack[0][k]*mult;
  }
  return total;
}
const count=m=>m.atoms.reduce((o,[e])=>(o[e]=(o[e]||0)+1,o),{});
const same=(x,y)=>JSON.stringify(Object.entries(x).sort())===JSON.stringify(Object.entries(y).sort());
let bad=0; const fail=m=>{bad++;console.log('FAIL',m);};

for (const [k,[f,model]] of Object.entries(SP)){
  if(!same(parse(f),count(model))) fail(`model ${k}: formula ${JSON.stringify(parse(f))} model ${JSON.stringify(count(model))}`);
  model.atoms.forEach(([e])=>{if(!EL[e]) fail('no element '+e+' in '+k);});
}
const ids=new Set(), eqs=new Map(), used=new Set();
for (const r of REACTIONS){
  if(ids.has(r.id)) fail('duplicate '+r.id); ids.add(r.id);
  const side=list=>{const t={};let q=0;for(const [n,k] of list){ used.add(k); if(!SP[k]){fail(r.id+' missing species '+k);continue;}
    for(const [e,c] of Object.entries(count(SP[k][1]))) t[e]=(t[e]||0)+c*n; q+=n*SP[k][1].atoms.reduce((s,a)=>s+a[4],0);} return [t,q];};
  const [l,lq]=side(r.left), [rt,rq]=side(r.right);
  if(!same(l,rt)) fail(`${r.id} atoms ${JSON.stringify(l)} -> ${JSON.stringify(rt)}`);
  if(lq!==rq) fail(`${r.id} charge ${lq} -> ${rq}`);
  for(const k of ['name','word','see','why','proof','use']) if(!r[k]||!r[k][0]||!r[k][1]) fail(r.id+' text '+k);
  const key=JSON.stringify([r.left.map(x=>x[0]+x[1]).sort(),r.right.map(x=>x[0]+x[1]).sort()]);
  eqs.set(key,[...(eqs.get(key)||[]),r.id]);
}
for(const v of eqs.values()) if(v.length>1) console.log('note: same equation shown as different experiments:',v.join(', '));
for(const [a,b] of [...NONE,...DANGER]) if(matches(a,b).some(r=>r.mix.length<3)) fail('mix lab clash '+a+'+'+b+' '+matches(a,b).map(r=>r.id));
const by={}; REACTIONS.forEach(r=>by[r.fam]=(by[r.fam]||0)+1);
console.log(JSON.stringify(by));
console.log(`${REACTIONS.length} reactions, ${Object.keys(SP).length} species (${used.size} used), ${bad} problems`);
process.exit(bad?1:0);
