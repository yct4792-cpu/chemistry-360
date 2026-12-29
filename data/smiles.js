// Small SMILES reader + 3D relaxer, so each molecule is written as one short string.
// Supports: organic-subset atoms (implicit H), [Xx Hn charge], - = #, branches, ring digits and "." for separate ions.
import {EL} from './species.js';

const VAL = {B:[3],C:[4],N:[3],O:[2],P:[3,5],S:[2,4,6],F:[1],Cl:[1],Br:[1],I:[1]};

export function parse(s){
  const atoms=[], bonds=[], stack=[], ring={}; let prev=null, order=1, i=0, frag=0;
  const add=(e,q,h)=>{ atoms.push({e,q,h,frag}); const n=atoms.length-1; if(prev!==null) bonds.push([prev,n,order]); prev=n; order=1; return n; };
  while(i<s.length){
    const c=s[i];
    if(c==='('){ stack.push(prev); i++; }
    else if(c===')'){ prev=stack.pop(); i++; }
    else if(c==='-'){ order=1; i++; }
    else if(c==='='){ order=2; i++; }
    else if(c==='#'){ order=3; i++; }
    else if(c==='.'){ prev=null; frag++; i++; }
    else if(/\d/.test(c)){ if(ring[c]){ bonds.push([ring[c][0],prev,Math.max(order,ring[c][1])]); delete ring[c]; } else ring[c]=[prev,order]; order=1; i++; }
    else if(c==='['){ const j=s.indexOf(']',i), body=s.slice(i+1,j);
      const m=body.match(/^(In|St|Hb|R|[A-Z][a-z]?)(H(\d*))?([+-]\d?)?$/); if(!m) throw new Error('bad atom '+body+' in '+s);
      const q=m[4]?(m[4][0]==='+'?1:-1)*(+m[4].slice(1)||1):0;
      add(m[1],q,m[2]?+(m[3]||1):0); i=j+1; }
    else { const two=s.slice(i,i+2); const e=(two==='Cl'||two==='Br')?two:c; if(!VAL[e]) throw new Error('bad char '+c+' in '+s); add(e,0,null); i+=e.length; }
  }
  // implicit hydrogens
  const used=atoms.map(()=>0); bonds.forEach(([a,b,o])=>{used[a]+=o;used[b]+=o;});
  atoms.forEach((a,n)=>{ if(a.h===null){ const v=VAL[a.e].find(v=>v>=used[n]); a.h=v===undefined?0:v-used[n]; } });
  const n0=atoms.length;
  for(let n=0;n<n0;n++) for(let k=0;k<atoms[n].h;k++){ atoms.push({e:'H',q:0,frag:atoms[n].frag}); bonds.push([n,atoms.length-1,1]); }
  return {atoms,bonds,frags:frag+1};
}

function relax(at, bonds){ // at: [{e}] of one fragment
  const n=at.length; if(n===1) return [[0,0,0]];
  let seed=7+n; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const nb=at.map(()=>[]); bonds.forEach(([a,b,o])=>{nb[a].push([b,o]);nb[b].push([a,o]);});
  const len=(a,b,o)=>(EL[at[a].e][1]+EL[at[b].e][1])*1.3*(o===3?.86:o===2?.92:1);
  // start: walk the molecule outward
  const P=at.map(()=>null); P[0]=[0,0,0]; const q=[0];
  while(q.length){ const a=q.shift(); for(const [b,o] of nb[a]) if(!P[b]){ const l=len(a,b,o), t=rnd()*6.283, u=rnd()*2-1, r=Math.sqrt(1-u*u);
    P[b]=[P[a][0]+l*r*Math.cos(t), P[a][1]+l*r*Math.sin(t), P[a][2]+l*u]; q.push(b); } }
  const springs=[], near=new Set(), key=(a,b)=>a<b?a*1000+b:b*1000+a;
  bonds.forEach(([a,b,o])=>{ springs.push([a,b,len(a,b,o),.45]); near.add(key(a,b)); });
  at.forEach((x,c)=>{ const v=nb[c]; if(v.length<2) return;
    const orders=v.map(y=>y[1]); const triple=orders.includes(3), dbl=orders.filter(o=>o===2).length;
    let ang=109.5;
    if(v.length===2) ang = (triple||(dbl===2&&x.e==='C')) ? 180 : x.e==='C' ? (dbl?120:111) : x.e==='O' ? 108 : x.e==='S' ? 118 : x.e==='N' ? (dbl?125:107) : 120;
    else if(v.length===3) ang = dbl ? 120 : x.e==='N'?107 : x.e==='P'?100 : x.e==='C'?120 : 112;
    for(let i=0;i<v.length;i++) for(let j=i+1;j<v.length;j++){ const l1=len(c,v[i][0],v[i][1]), l2=len(c,v[j][0],v[j][1]);
      if(near.has(key(v[i][0],v[j][0]))) continue;
      springs.push([v[i][0],v[j][0],Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos(ang*Math.PI/180)),.2]); near.add(key(v[i][0],v[j][0])); } });
  const far=[]; for(let a=0;a<n;a++) for(let b=a+1;b<n;b++) if(!near.has(key(a,b))) far.push([a,b]);
  const move=(a,b,f)=>{ for(let k=0;k<3;k++){ const d=(P[b][k]-P[a][k])*f; P[a][k]+=d; P[b][k]-=d; } };
  const dist=(a,b)=>Math.hypot(P[b][0]-P[a][0],P[b][1]-P[a][1],P[b][2]-P[a][2])||.001;
  for(let it=0;it<700;it++){
    for(const [a,b,l,k] of springs){ const d=dist(a,b); move(a,b,(d-l)/d*k*.5); }
    for(const [a,b] of far){ const d=dist(a,b); if(d<3.4) move(a,b,-.012*(3.4-d)/d*(1-it/900)); }
  }
  const c=[0,1,2].map(k=>P.reduce((s,p)=>s+p[k],0)/n);
  return P.map(p=>p.map((v,k)=>v-c[k]));
}

// Turn the longest spread of a fragment to run left to right, the next one up and down.
function orient(P){
  if(P.length<3) { if(P.length===2){ const d=Math.hypot(...P[0]); return [[-d,0,0],[d,0,0]]; } return P; }
  const axis=(skip)=>{ let v=[1,.7,.4];
    for(let it=0;it<40;it++){ const w=[0,0,0]; for(const p of P){ let q=p; if(skip){ const d=p[0]*skip[0]+p[1]*skip[1]+p[2]*skip[2]; q=p.map((x,k)=>x-d*skip[k]); }
        const d=q[0]*v[0]+q[1]*v[1]+q[2]*v[2]; for(let k=0;k<3;k++) w[k]+=q[k]*d; } const m=Math.hypot(...w)||1; v=w.map(x=>x/m); }
    return v; };
  const x=axis(), y=axis(x), z=[x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]];
  return P.map(p=>[x,y,z].map(a=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2]));
}

export function fromSmiles(s){
  const m=parse(s), parts=[];
  for(let f=0;f<m.frags;f++){
    const ids=m.atoms.map((a,i)=>a.frag===f?i:-1).filter(i=>i>=0), at=ids.map(i=>m.atoms[i]), back=new Map(ids.map((i,k)=>[i,k]));
    const bonds=m.bonds.filter(([a])=>back.has(a)).map(([a,b,o])=>[back.get(a),back.get(b),o]);
    const P=orient(relax(at,bonds));
    const half=k=>Math.max(...P.map((p,i)=>Math.abs(p[k])+EL[at[i].e][1]));
    parts.push({at,bonds,P,hw:half(0),hh:half(1)});
  }
  // separate pieces sit side by side, in two rows when there are many
  const per=parts.length>4?Math.ceil(parts.length/2):parts.length, rows=[];
  for(let i=0;i<parts.length;i+=per) rows.push(parts.slice(i,i+per));
  const atoms=[], bonds=[]; const H=rows.map(r=>Math.max(...r.map(p=>p.hh))*2+.25), total=H.reduce((a,b)=>a+b,0); let y=total/2;
  rows.forEach((row,ri)=>{ const W=row.reduce((s,p)=>s+p.hw*2+.2,0); let x=-W/2; y-=H[ri]/2;
    row.forEach(p=>{ x+=p.hw+.1; const n=atoms.length; p.P.forEach((v,i)=>atoms.push([p.at[i].e,v[0]+x,v[1]+y,v[2],p.at[i].q])); p.bonds.forEach(([a,b,o])=>bonds.push([a+n,b+n,o])); x+=p.hw+.1; }); y-=H[ri]/2; });
  return {atoms,bonds};
}
