// Machine check: every equation balances (atoms and charge) using the very models drawn on screen.
import {SP,EL} from '../data/species.js';
import {REACTIONS,NOREACT,DANGER} from '../data/reactions.js';

function parse(f){ // element counts from the written formula
  if (f==='Starch') return {St:1};
  if (f==='Starch·I3-') return {St:1,I:3};
  const body=f.replace(/(\d?[+-])$/, m=>''), total={};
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
  const want = k==='I3-'?{I:3}:k==='Zn2+'?{Zn:1}:k==='Cu2+'?{Cu:1}:k==='H+'?{H:1}:parse(f);
  if(!same(want,count(model))) fail(`model ${k}: formula ${JSON.stringify(want)} model ${JSON.stringify(count(model))}`);
  model.atoms.forEach(([e])=>{if(!EL[e]) fail('no element '+e);});
}
const ids=new Set();
for (const r of REACTIONS){
  if(ids.has(r.id)) fail('duplicate '+r.id); ids.add(r.id);
  const side=list=>{const t={};let q=0;for(const [n,k] of list){ if(!SP[k]){fail(r.id+' missing species '+k);continue;}
    for(const [e,c] of Object.entries(count(SP[k][1]))) t[e]=(t[e]||0)+c*n; q+=n*SP[k][1].atoms.reduce((s,a)=>s+a[4],0);} return [t,q];};
  const [l,lq]=side(r.left), [rt,rq]=side(r.right);
  if(!same(l,rt)) fail(`${r.id} atoms ${JSON.stringify(l)} -> ${JSON.stringify(rt)}`);
  if(lq!==rq) fail(`${r.id} charge ${lq} -> ${rq}`);
  for(const k of ['name','word','see','why','proof','use']) if(!r[k]||!r[k][0]||!r[k][1]) fail(r.id+' text '+k);
}
const pair=p=>p.slice().sort().join('+'), seen=new Map();
for(const r of REACTIONS){const p=pair(r.mix); if(seen.has(p)) fail('same mix '+r.id+' '+seen.get(p)); seen.set(p,r.id);}
for(const [a,b] of [...NOREACT,...DANGER]){const p=pair([a,b]); if(seen.has(p)) fail('mix clash '+p); seen.set(p,'x');}
console.log(`${REACTIONS.length} reactions, ${Object.keys(SP).length} species, ${bad} problems`);
process.exit(bad?1:0);
