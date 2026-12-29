// 3D: the bench experiment, the x-ray look inside it, and the atom view.
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EL} from '../data/species.js';
import {SP} from '../data/all.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x*x*(3-2*x); };
const rng = seed => () => (seed = (seed*16807) % 2147483647) / 2147483647;
const mixColor = (m, a, b, u) => m.color.set(a).lerp(new THREE.Color(b), clamp(u));

let R = null, ENV = null;
function renderer(){
  if (!R){
    R = new THREE.WebGLRenderer({antialias:true, alpha:true});
    R.setPixelRatio(Math.min(devicePixelRatio||1, 2));
    R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = .92;
    const pm = new THREE.PMREMGenerator(R); ENV = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  }
  return R;
}
export function webglOk(){ try { renderer(); return true; } catch(e) { return false; } }

// ---------- materials and pieces ----------
const std = (color, o={}) => new THREE.MeshStandardMaterial({color, roughness:.5, metalness:0, envMapIntensity:.55, ...o});
const metal = (color, o={}) => std(color, {metalness:.85, roughness:.3, envMapIntensity:1, ...o});
const glassMat = () => new THREE.MeshPhysicalMaterial({color:'#a9d3ee', transparent:true, opacity:.26, roughness:.04, metalness:0,
  clearcoat:1, envMapIntensity:1.6, side:THREE.DoubleSide, depthWrite:false});
const liquidMat = (c, op=.62) => new THREE.MeshPhysicalMaterial({color:c, transparent:true, opacity:op, roughness:.08, clearcoat:.6, envMapIntensity:.6, depthWrite:false});
function add(g, geo, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0){
  const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); g.add(m); return m;
}
const box = (w,h,d) => new THREE.BoxGeometry(w,h,d);
const cyl = (a,b,h,open=false,n=40) => new THREE.CylinderGeometry(a,b,h,n,1,open);
const ball = (r,n=20) => new THREE.SphereGeometry(r,n,Math.ceil(n*.7));
const torus = (r,t) => new THREE.TorusGeometry(r,t,10,48);
const lathe = pts => new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)), 48);
const tube = (pts, r=.06) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 48, r, 10);

let DOT = null;
function dotTex(){
  if (!DOT){ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32,32,2,32,32,31); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.5,'rgba(255,255,255,.6)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0,0,64,64); DOT = new THREE.CanvasTexture(c); }
  return DOT;
}
function sprite(color, size, op=1){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(), color, transparent:true, opacity:op, depthWrite:false}));
  s.scale.setScalar(size); return s;
}

// Each effect adds itself to the group and to the list of things updated every frame.
function makeKit(g, ticks){
  const K = {g, ticks, need:[]};
  // lathe-shaped glass with rim; returns nothing
  K.glass = (pts, x=0, y=0, z=0) => {
    add(g, lathe(pts), glassMat(), x,y,z).renderOrder = 4;
    const [r, top] = pts[pts.length-1];
    add(g, torus(r,.035), std('#a9cde6',{transparent:true,opacity:.75}), x,y+top,z, Math.PI/2);
  };
  K.beaker = (x=0,y=0,z=0,r=1.25,h=2.6) => {
    K.glass([[0,0],[r-.12,0],[r,.12],[r,h]], x,y,z);
    for (let i=1;i<=5;i++) add(g, box(i%2?.22:.34,.022,.022), std('#7fa8c4'), x-.55*r, y+i*h*.14, z+r*.84, 0, -.5, 0);
  };
  K.flask = (x=0,y=0,z=0) => K.glass([[0,0],[1.35,0],[1.45,.18],[.5,2.0],[.42,2.2],[.42,2.85],[.52,2.95]], x,y,z);
  K.tube = (x=0,y=0,z=0,r=.62,h=3.2) => {
    K.glass([[0,0],[r*.55,.1],[r*.9,.34],[r,.66],[r,h]], x,y,z);
  };
  // liquid: cylinder that can change colour
  K.liquid = (o) => {
    const {x=0,y=.06,z=0,rb,rt=rb,h,from,to,at=[.1,.8],op} = o;
    const deep = c => { const q={}; new THREE.Color(c).getHSL(q, THREE.SRGBColorSpace); return q.s*clamp((.95-q.l)*2.2); };
    const base = op ?? .62, m = liquidMat(from, base + (.9-base)*deep(from));
    const body = add(g, cyl(rt,rb,h), m, x, y+h/2, z); body.renderOrder = 2;
    const top = add(g, cyl(rt,rt,.02), liquidMat(from, .35), x, y+h, z); top.renderOrder = 3;
    if (to) ticks.push(p => { const u = ease((p-at[0])/(at[1]-at[0])); mixColor(m, from, to, u); m.opacity = base + (.9-base)*(deep(from)*(1-u)+deep(to)*u); mixColor(top.material, from, to, u); });
    return {body, top, mat:m};
  };
  // bubbles rising inside a round column
  K.bubbles = (n, {x=0,z=0,r,y0,y1,color='#8cc4ee',size=.07,when=[.03,.97]}) => {
    const mesh = new THREE.InstancedMesh(ball(1,10), std(color,{transparent:true,opacity:.85,roughness:.1}), n);
    const q = rng(n*13+7), seeds = Array.from({length:n}, () => [q()*Math.PI*2, Math.sqrt(q())*r*.86, q(), .5+q()]);
    const o = new THREE.Object3D(); g.add(mesh); mesh.renderOrder = 3; mesh.frustumCulled = false;
    ticks.push((p,t) => {
      const live = p>when[0] && p<when[1];
      seeds.forEach(([a,d,ph,s],i) => { const u = (t*.45*s+ph)%1;
        o.position.set(x+Math.cos(a)*d+Math.sin(t*5+i)*.025, y0+(y1-y0)*u, z+Math.sin(a)*d);
        o.scale.setScalar(live ? size*(.45+u*.8)*s : 0); o.updateMatrix(); mesh.setMatrixAt(i,o.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  // grains that form in the liquid and settle to the bottom
  K.precip = (n, {x=0,z=0,r,y0,y1,color,size=.085,shine=0}) => {
    const mesh = new THREE.InstancedMesh(shine? new THREE.OctahedronGeometry(1) : ball(1,8), shine? metal(color,{metalness:.7}) : std(color,{roughness:.9, envMapIntensity:.2, emissive:color, emissiveIntensity:.12}), n);
    const q = rng(n*31+3), seeds = Array.from({length:n}, () => [q()*Math.PI*2, Math.sqrt(q())*r*.9, q(), q(), .6+q()*.7]);
    const o = new THREE.Object3D(); g.add(mesh); mesh.frustumCulled = false;
    ticks.push((p,t) => {
      seeds.forEach(([a,d,born,h,s],i) => {
        const b = .05+born*.7, age = clamp((p-b)/.28), shown = p>b;
        const floor = y0+h*h*(y1-y0)*.28, start = y0+(y1-y0)*(.35+h*.6);
        o.position.set(x+Math.cos(a+t*.1*(1-age))*d, start+(floor-start)*ease(age), z+Math.sin(a+t*.1*(1-age))*d);
        o.scale.setScalar(shown ? size*s : 0); o.rotation.set(i+t*shine, i*2, 0); o.updateMatrix(); mesh.setMatrixAt(i,o.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  K.foam = (n, {x=0,z=0,y,r,h,color,spill=0}) => {
    K.need.push([x, y+(spill||h)+.3, z]);
    const mesh = new THREE.InstancedMesh(ball(1,10), std(color,{roughness:.7}), n);
    const q = rng(n+91), seeds = Array.from({length:n}, (_,i) => { const u=i/n; return [q()*Math.PI*2, Math.sqrt(q()), u, .6+q()*.8]; });
    const o = new THREE.Object3D(); g.add(mesh); mesh.frustumCulled = false;
    ticks.push((p,t) => { const top = ease(p/.8);
      seeds.forEach(([a,d,u,s],i) => { const shown = u<top;
        const rise = u*h, out = spill && rise>spill ? (rise-spill)*1.1 : 0;
        const py = out ? y+spill+.1-(rise-spill)*1.4 : y+rise;
        const rr = r*d + out*(1.1);
        o.position.set(x+Math.cos(a)*rr, Math.max(.1,py)+Math.sin(t*2+i)*.02, z+Math.sin(a)*rr);
        o.scale.setScalar(shown ? .1*s : 0); o.updateMatrix(); mesh.setMatrixAt(i,o.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  // rising steam or smoke
  K.puffs = (n, {x=0,z=0,y,h=2,r=.5,color='#c9d3dd',size=.55,op=.6,when=[.08,1],dir=1}) => {
    const q = rng(n+17), list = Array.from({length:n}, () => { const s = sprite(color,size,0); g.add(s); return [s,q()*6.28,q(),q(),.7+q()*.6]; });
    ticks.push((p,t) => list.forEach(([s,a,d,ph,sc]) => { const u = (t*.22*sc+ph)%1, on = p>when[0]&&p<=when[1];
      s.position.set(x+Math.cos(a)*r*(d+u), y+h*u*dir, z+Math.sin(a)*r*(d+u)); s.scale.setScalar(size*(.5+u*1.3)*sc);
      s.material.opacity = on ? op*(1-u) : 0; }));
  };
  K.flame = ({x=0,y=0,z=0,h=1,r=.3,color,when=[0,1],down=0}) => {
    const f = new THREE.Group(); f.position.set(x,y,z); if (down) f.rotation.x = Math.PI; g.add(f);
    const cone = (rr,hh,c,op) => add(f, lathe([[0,0],[rr*.75,hh*.08],[rr,hh*.25],[rr*.6,hh*.62],[0,hh]]),
      new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    const white = new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.75);
    cone(r,h,color,.55); cone(r*.55,h*.62,white,.85); const glow = sprite(color, r*5, .35); glow.position.y = h*.4; f.add(glow);
    ticks.push((p,t) => { f.visible = p>=when[0] && p<=when[1]; const k = 1+Math.sin(t*23)*.06+Math.sin(t*37)*.04;
      f.scale.set(1+Math.sin(t*19)*.03, k, 1+Math.cos(t*17)*.03); });
    return f;
  };
  K.burner = (x=0,z=0,lit=1,color='#4f8dff') => {
    add(g, cyl(.6,.68,.16), metal('#8e98a6'), x,.08,z); add(g, cyl(.17,.2,1.1), metal('#b9c2cf'), x,.7,z);
    add(g, torus(.19,.04), metal('#6f7987'), x,1.25,z, Math.PI/2);
    add(g, tube([[x-.2,.3,z],[x-1.1,.12,z+.2],[x-2,.1,z-.3]],.07), std('#d9822b'));
    if (lit) K.flame({x,y:1.28,z,h:.75,r:.19,color});
  };
  // a bottle or small beaker that pours during the first part
  K.pour = (color, {x=-1.6,y=3.6,z=0,tx=-.3,ty=2.4}) => {
    const j = new THREE.Group(); j.position.set(x,y,z); g.add(j);
    add(j, cyl(.34,.34,.9,true), glassMat(), 0,0,0); add(j, cyl(.3,.3,.45), liquidMat(color,.75), 0,-.2,0);
    add(j, torus(.34,.025), std('#a9cde6'), 0,.45,0, Math.PI/2);
    const stream = add(g, tube([[x+.45,y+.05,z],[(x+tx)/2+.3,(y+ty)/2+.35,z],[tx,ty-1,z]],.055), liquidMat(color,.85));
    ticks.push(p => { const on = p>.01 && p<.3; j.rotation.z = on ? -1.25 : -.15; stream.visible = on; });
  };
  K.thermo = (x, exo) => { if (!exo) return;
    add(g, cyl(.09,.09,2.6,true,16), glassMat(), x,1.6,.4); add(g, ball(.17), std('#e0342f'), x,.3,.4);
    const col = add(g, cyl(.05,.05,1,false,12), std('#e0342f'), x,1,.4);
    for (let i=0;i<9;i++) add(g, box(.12,.015,.015), std('#667788'), x+.14, .6+i*.25, .4);
    ticks.push(p => { const h = 1 + (exo>0?1:-.65)*ease(p)*1.1; col.scale.y = h; col.position.y = .3+h/2; });
  };
  return K;
}

// ---------- the bench scenes ----------
// Each returns the space inside, used by the x-ray view: {c:[x,y,z], r:[rx,ry,rz]}.
const inRound = (y0,y1,r,x=0) => ({c:[x,(y0+y1)/2,0], r:[r,(y1-y0)/2,r]});
const S = {
  jar(K,o){ // gas jar with a spoon holding the burning element
    K.glass([[0,0],[1.15,0],[1.25,.12],[1.25,2.7],[.85,3.0],[.85,3.15]]);
    add(K.g,cyl(.03,.03,3.2,false,8),metal('#59616e'),.1,2.6,0); add(K.g,cyl(1,1,.07),std('#8fb7cf',{transparent:true,opacity:.45}),.1,3.2,0);
    add(K.g,new THREE.SphereGeometry(.3,24,12,0,6.29,Math.PI/2,Math.PI/2),metal('#59616e',{side:THREE.DoubleSide}),.1,1.15,0);
    const m=std(o.item,{roughness:.6}); const bits=add(K.g,new THREE.DodecahedronGeometry(.22),m,.1,1.1,0);
    K.ticks.push(p=>bits.scale.setScalar(Math.max(.35,1-ease(p)*.6)));
    K.flame({x:.1,y:1.15,h:.9,r:.3,color:o.flame,when:[.1,.86]});
    const glow=sprite(o.flame,2.6,0); glow.position.set(.1,1.4,.2); K.g.add(glow); K.ticks.push((p,t)=>glow.material.opacity=p>.1&&p<.86?.5+Math.sin(t*14)*.12:0);
    K.puffs(20,{y:1.3,h:1.5,r:.55,color:o.smoke,size:.55,when:[.15,1]});
    K.precip(90,{r:1.05,y0:.1,y1:2.2,color:o.smoke,size:.05});
    return inRound(.2,2.5,.95);
  },
  dish(K,o){ // a powder in a dish under a lamp
    K.glass([[0,0],[1.5,0],[1.6,.1],[1.65,.55]]);
    const m=std(o.from,{roughness:.9}); const q=rng(15); for(let i=0;i<260;i++){ const a=q()*6.28, d=Math.sqrt(q())*1.35; add(K.g,new THREE.DodecahedronGeometry(.1),m,Math.cos(a)*d,.12+q()*.14*(1.4-d),Math.sin(a)*d,q()*3,q()*3,0); }
    K.ticks.push(p=>mixColor(m,o.from,o.to,ease((p-.12)/.8)));
    add(K.g,cyl(.5,.32,.55),std('#444c58'),1.7,2.7,0,0,0,.8); add(K.g,ball(.3),new THREE.MeshBasicMaterial({color:'#ffe066',toneMapped:false}),1.45,2.45,0);
    const rays=[]; for(let i=0;i<8;i++) rays.push(add(K.g,cyl(.025,.025,.4,false,6),new THREE.MeshBasicMaterial({color:'#ffc400',toneMapped:false}),0,0,0,0,0,-.75));
    K.ticks.push((p,t)=>rays.forEach((s,i)=>{ const u=(t*.6+i/8)%1; s.position.set(1.35-u*1.5+(i%3-1)*.35,2.3-u*1.9,(i%3-1)*.3); s.visible=p>.05; }));
    return inRound(.08,.7,1.3);
  },
  coal(K,o){
    add(K.g,box(3,.6,1.6),metal('#4a505b'),0,.8,0); for(const x of [-1.3,1.3]) for(const z of [-.6,.6]) add(K.g,box(.12,.5,.12),metal('#30343c'),x,.25,z);
    const q=rng(52), mats=[]; for(let i=0;i<60;i++){ const m=std('#232326',{roughness:1,emissive:'#ff5a00',emissiveIntensity:0}); mats.push(m); add(K.g,new THREE.DodecahedronGeometry(.18+q()*.08),m,(q()-.5)*2.6,1.15+q()*.18,(q()-.5)*1.2,q()*3,q()*3,0); }
    K.ticks.push((p,t)=>mats.forEach((m,i)=>m.emissiveIntensity=p>.03?ease(p*2)*(.35+.3*Math.sin(t*3+i*1.7))*(i%3?1:.3):0));
    for(let i=0;i<9;i++) add(K.g,cyl(.025,.025,1.7,false,8),metal('#9aa4b2'),-1.3+i*.325,1.62,0,Math.PI/2);
    for(const x of [-.8,0,.8]) K.flame({x,y:1.3,h:.45,r:.14,color:o.flame,when:[.1,.95]});
    K.puffs(14,{y:1.9,h:1.7,r:.8,color:'#c3cbd6'});
    return inRound(1.0,1.6,1.1);
  },
  plate(K,o){
    K.beaker(0,0,0,1.5,2.3); K.liquid({rb:1.42,h:1.7,from:o.liq,to:o.liqTo,op:.5});
    add(K.g,box(.34,2.2,.12),metal('#3f4652'),-.6,1.7,0); add(K.g,box(.34,2.2,.12),metal('#3f4652'),.6,1.7,0);
    const c=add(K.g,box(.44,1.45,.2),metal(o.coat,{transparent:true,roughness:.55}),-.6,1.33,0); K.ticks.push(p=>{ c.material.opacity=ease(p); c.visible=p>.03; });
    K.bubbles(34,{x:.6,r:.25,y0:.7,y1:1.75,size:.055});
    add(K.g,tube([[-.6,2.8,0],[-.9,3.6,0],[-.2,3.8,0]],.035),std('#222')); add(K.g,tube([[.6,2.8,0],[.9,3.6,0],[.2,3.8,0]],.035),std('#d33'));
    add(K.g,box(.7,.45,.4),std('#2f7d4a'),0,3.8,0);
    return inRound(.2,1.8,1.2);
  },
  battery(K,o){
    for(const [x,el,liq] of [[-1.05,o.a,o.la],[1.05,o.b,o.lb]]){ K.beaker(x,0,0,.72,1.6); K.liquid({x,rb:.66,h:1.05,from:liq,op:.55}); add(K.g,box(.3,1.8,.14),metal(el),x,1.35,0); }
    add(K.g,tube([[-.75,1.0,0],[-.6,1.95,0],[0,2.15,0],[.6,1.95,0],[.75,1.0,0]],.12),std('#f1e4bd',{transparent:true,opacity:.85}));
    const pts=[[-1.05,2.25,0],[-1.2,3.1,0],[-.5,3.45,0],[0,3.3,0],[.5,3.45,0],[1.2,3.1,0],[1.05,2.25,0]];
    add(K.g,tube(pts,.04),std('#2b2f36'));
    add(K.g,cyl(.26,.26,.2),std('#777f8c'),0,3.3,0); const lm=std('#ffd23a',{transparent:true,opacity:.92}); add(K.g,ball(.27),lm,0,3.55,0);
    const glow=sprite('#ffd23a',1.8,0); glow.position.set(0,3.6,.1); K.g.add(glow);
    K.ticks.push(p=>{ const on=p>.08&&p<.97; glow.material.opacity=on?.65:0; lm.emissive.set('#ffb000'); lm.emissiveIntensity=on?.9:0; });
    const curve=new THREE.CatmullRomCurve3(pts.map(a=>V(...a))), e=[]; for(let i=0;i<9;i++) e.push(add(K.g,ball(.075,8),new THREE.MeshBasicMaterial({color:'#1d8cff',toneMapped:false}),0,0,0));
    K.ticks.push((p,t)=>e.forEach((s,i)=>{ s.position.copy(curve.getPoint((t*.18+i/9)%1)); s.visible=p>.08&&p<.97; }));
    return inRound(.2,1.2,1.6);
  },
  mirror(K){
    K.glass([[0,0],[.4,.08],[.68,.3],[.8,.65],[.8,3.3]],0,.35,0);
    add(K.g,cyl(1.15,1.15,.8,true),glassMat(),0,.5,0);
    const l=K.liquid({rb:.73,y:.62,h:1.9,from:'#eef4f6',to:'#d9d2c4',op:.4});
    const sm=metal('#e8edf3',{roughness:.04,metalness:1,envMapIntensity:1.6,transparent:true,opacity:0});
    const coat=add(K.g,lathe([[0,0],[.39,.09],[.66,.31],[.775,.65],[.775,2.2]]),sm,0,.36,0);
    K.ticks.push(p=>{ const u=ease((p-.15)/.75); sm.opacity=u; coat.visible=u>.01; });
    add(K.g,cyl(.18,.18,.6),std('#c9975f'),0,3.9,0);
    return inRound(.6,2.4,.6);
  },
  campfire(K){
    for(let i=0;i<9;i++){ const a=i/9*6.283; add(K.g,new THREE.DodecahedronGeometry(.27),std('#8d929b',{roughness:1}),Math.cos(a)*1.55,.2,Math.sin(a)*1.55,i,i*2,0); }
    const logs=std('#7a4a26',{roughness:.95}); for(let i=0;i<5;i++){ const a=i/5*6.283; add(K.g,cyl(.17,.2,1.9),logs,Math.cos(a)*.45,.72,Math.sin(a)*.45,Math.sin(a)*.62,0,-Math.cos(a)*.62); }
    K.ticks.push(p=>mixColor(logs,'#7a4a26','#2a2522',ease((p-.2)/.75)));
    for(const [x,z,h,r] of [[0,0,2.1,.55],[-.45,.25,1.3,.34],[.45,-.15,1.4,.34]]) K.flame({x,y:.35,z,h,r,color:'#ff7a12',when:[.04,.93]});
    K.puffs(22,{y:2.2,h:2,r:.5,color:'#aab2bd'}); K.precip(60,{r:1,y0:.06,y1:.5,color:'#c9c6c0',size:.06});
    return inRound(.3,2.0,.9);
  },
  car(K){
    const body=std('#d9434a',{metalness:.45,roughness:.28});
    add(K.g,box(3.6,.7,1.5),body,0,.95,0); add(K.g,box(2,.65,1.4),body,-.2,1.6,0);
    for(const x of [-.75,.35]) add(K.g,box(.85,.45,1.44),std('#8fc7e8',{metalness:.5,roughness:.1}),x,1.62,0);
    const wheels=[]; for(const x of [-1.15,1.15]) for(const z of [-.78,.78]){ const w=new THREE.Group(); w.position.set(x,.55,z); K.g.add(w); add(w,cyl(.45,.45,.28),std('#22252b'),0,0,0,Math.PI/2); add(w,box(.55,.09,.3),metal('#cfd6de'),0,0,0); wheels.push(w); }
    add(K.g,cyl(.11,.11,.9),metal('#8b929d'),-2.1,.65,.35,0,0,Math.PI/2);
    K.ticks.push((p,t)=>wheels.forEach(w=>w.rotation.z=-t*(p>.02&&p<.99?5:0)));
    K.puffs(20,{x:-2.6,y:.65,z:.35,h:1.3,r:.4,color:'#b9c2cd',size:.45});
    add(K.g,box(5,.08,2.6),std('#7d8591'),0,.04,0);
    return {c:[0,.95,0], r:[1.5,.4,.6]};
  },
  rain(K){
    add(K.g,cyl(2.6,2.6,.14),std('#79b86a'),0,.07,0); add(K.g,cyl(1.1,1.1,.05),liquidMat('#4aa8e8',.75),.6,.17,.5);
    for(const [x,y,z,s] of [[-1,3.3,0,.6],[-.2,3.5,0,.8],[.7,3.3,0,.65],[1.4,3.2,-.2,.45]]) add(K.g,ball(s),std('#9aa3b4',{roughness:1}),x,y,z);
    add(K.g,box(.5,1.5,.5),std('#a36a4a'),-1.6,.85,-.5); K.puffs(12,{x:-1.6,y:1.6,z:-.5,h:1.5,r:.25,color:'#8b919c'});
    for(const [x,z] of [[1.7,-.6],[1.3,-1.2]]) add(K.g,new THREE.ConeGeometry(.45,1.1,8),std('#3f8f4a'),x,.7,z);
    const q=rng(61), drops=[]; for(let i=0;i<70;i++) drops.push([add(K.g,cyl(.018,.018,.18,false,5),liquidMat('#2f8fe0',.9),0,0,0),(q()-.5)*3,(q()-.5)*1.6,q()]);
    K.ticks.push((p,t)=>drops.forEach(([d,x,z,ph])=>{ const u=(t*.8+ph)%1; d.position.set(x,3-u*2.8,z); d.visible=p>.1; }));
    return inRound(1.0,3.0,1.4);
  },
  statue(K){
    const m=std('#e9e4d8',{roughness:.55});
    add(K.g,box(1.5,.8,1.2),std('#b9b2a4',{roughness:.9}),0,.4,0);
    add(K.g,lathe([[0,0],[.55,0],[.42,.5],[.3,1.0],[.38,1.35],[.14,1.55]]),m,0,.8,0); const head=add(K.g,ball(.3),m,0,2.6,0);
    for(const s of [-1,1]) add(K.g,cyl(.08,.1,.9),m,s*.45,1.85,0,0,0,s*.55);
    const q=rng(63), pits=[]; for(let i=0;i<80;i++){ const a=q()*6.28, h=q(); const r=.55-h*.2; pits.push(add(K.g,ball(.035+q()*.03,8),std('#8c8373',{roughness:1}),Math.cos(a)*r*.93,.85+h*1.2,Math.sin(a)*r*.93)); }
    K.ticks.push(p=>{ pits.forEach((d,i)=>d.visible=p>.1+i/100); mixColor(m,'#e9e4d8','#b9b09c',ease(p)); head.scale.setScalar(1-ease(p)*.08); });
    for(const [x,y,z,s] of [[-.7,3.7,0,.45],[0,3.85,0,.6],[.7,3.7,0,.45]]) add(K.g,ball(s),std('#9aa3b4',{roughness:1}),x,y,z);
    const drops=[]; for(let i=0;i<40;i++) drops.push([add(K.g,cyl(.016,.016,.16,false,5),liquidMat('#2f8fe0',.9),0,0,0),(q()-.5)*2,(q()-.5)*1.2,q()]);
    K.ticks.push((p,t)=>drops.forEach(([d,x,z,ph])=>{ const u=(t*.8+ph)%1; d.position.set(x,3.4-u*3.2,z); }));
    return inRound(.9,2.8,.6);
  },
  coat(K,o){ // an object whose surface slowly changes
    const m=metal(o.from,{roughness:.22});
    add(K.g,box(2.2,.25,1.4),std('#c9975f'),0,.12,0);
    const g=new THREE.Group(); g.position.set(0,.25,0); K.g.add(g);
    add(g,cyl(.75,.85,.3),m,0,.15,0); add(g,lathe([[0,0],[.5,0],[.34,.5],[.24,1.0],[.34,1.35],[.12,1.55]]),m,0,.3,0); add(g,ball(.34),m,0,2.05,0); add(g,torus(.34,.06),m,0,1.65,0,Math.PI/2);
    const q=rng(71), bits=[]; for(let i=0;i<140;i++){ const a=q()*6.28, h=q(); const r=h<.45?.55-h*.6:.29; bits.push(add(g,ball(.03+q()*.035,6),std(o.to,{roughness:.95}),Math.cos(a)*r,.35+h*1.4,Math.sin(a)*r)); }
    K.ticks.push(p=>{ const u=ease(p); bits.forEach((b,i)=>b.visible=p>.08+i/170); mixColor(m,o.from,o.to,u); m.metalness=.85-.55*u; m.roughness=.22+.6*u; });
    add(K.g,box(.95,.7,.06),std('#ffffff'),1.9,.45,.2,-.25,-.3,0); const marks=[]; for(let i=0;i<7;i++) marks.push(add(K.g,box(.08,.3,.02),std('#e5804a'),1.58+i*.11,.46,.34,-.25,-.3,0));
    K.ticks.push(p=>marks.forEach((d,i)=>d.visible=p>=i/7));
    return inRound(.4,2.3,.8);
  },
  soil(K){
    add(K.g,box(4,1.4,1.6),liquidMat('#8a5a34',.55),0,.7,0); add(K.g,box(4,.2,1.6),std('#5f3d22',{roughness:1}),0,.1,0);
    const g=std('#2f9e44',{roughness:.6,side:THREE.DoubleSide}), stems=new THREE.Group(); K.g.add(stems);
    for(const x of [-1.2,0,1.2]){ add(stems,cyl(.05,.07,1.3),g,x,2,0); for(let i=0;i<6;i++){ const a=i*2.3; const l=add(stems,ball(.25,10),g,x+Math.cos(a)*.3,1.7+i*.18,Math.sin(a)*.3,0,-a,.4); l.scale.set(1.3,.12,.6); }
      for(let i=0;i<4;i++) add(K.g,tube([[x,1.4,0],[x+(i-1.5)*.2,1.0,.82],[x+(i-1.5)*.4,.45,.83]],.022),std('#e8d9b5')); }
    K.ticks.push(p=>stems.scale.set(1,.75+ease(p)*.3,1));
    const q=rng(73), bugs=[]; for(let i=0;i<50;i++){ const b=add(K.g,new THREE.CapsuleGeometry(.04,.1,4,8),std(i%2?'#9ee04f':'#f2b01e'),0,0,0,0,0,q()*3); bugs.push([b,(q()-.5)*3.7,.3+q()*.9,q()*6]); }
    K.ticks.push((p,t)=>bugs.forEach(([b,x,y,ph],i)=>{ b.position.set(x+Math.sin(t+ph)*.08,y+Math.cos(t*1.3+ph)*.05,.82); b.visible=p>i/80; }));
    return {c:[0,.75,0], r:[1.7,.55,.6]};
  },
  apple(K){
    add(K.g,cyl(2.1,2.0,.14),std('#eef1f4'),0,.07,0);
    const skin=std('#d62f3a',{roughness:.35});
    const halves=[-.95,.95].map((x,i)=>{ const g=new THREE.Group(); g.position.set(x,.14,0); g.rotation.y=i?-.3:.3; K.g.add(g);
      add(g,new THREE.SphereGeometry(.85,40,20,0,6.29,Math.PI/2,Math.PI/2),skin,0,.85,0);
      const m=std('#fbf3d0',{roughness:.8}); add(g,cyl(.83,.83,.04),m,0,.87,0);
      for(let k=0;k<5;k++){ const a=k*1.256; add(g,ball(.07,8),std('#5a3418'),Math.cos(a)*.2,.9,Math.sin(a)*.2).scale.y=.4; }
      return m; });
    K.ticks.push(p=>{ mixColor(halves[0],'#fbf3d0','#a8733c',ease((p-.1)/.85)); mixColor(halves[1],'#fbf3d0','#efe2b2',ease((p-.1)/.85)*.5); });
    add(K.g,ball(.28),std('#ffd834'),1.8,.4,1.0).scale.x=1.4;
    return inRound(.6,1.1,1.6);
  },
  tooth(K){
    const m=new THREE.MeshPhysicalMaterial({color:'#fbfaf2',roughness:.18,clearcoat:1,envMapIntensity:.6});
    const crown=add(K.g,lathe([[0,0],[.75,.05],[1.0,.5],[.98,1.05],[.7,1.3],[0,1.18]]),m,0,1.5,0);
    for(const s of [-1,1]) add(K.g,lathe([[0,0],[.12,.2],[.3,1.0],[.42,1.6]]),std('#efe6cf'),s*.42,.1,0,0,0,-s*.12);
    add(K.g,box(2.8,.7,1.5),liquidMat('#ef8f9a',.7),0,1.2,0);
    const hole=add(K.g,ball(.3),std('#5a3a1c',{roughness:1}),.3,2.72,.45); K.ticks.push(p=>{ const u=ease((p-.3)/.65); hole.scale.set(u,u*.5,u); hole.visible=u>.02; mixColor(m,'#fbfaf2','#e9dfb8',ease(p)); });
    const q=rng(81), bugs=[]; for(let i=0;i<26;i++) bugs.push([add(K.g,ball(.075,8),std('#7ac74f'),0,0,0),q()*6.28,q(),q()]);
    K.ticks.push((p,t)=>bugs.forEach(([b,a,h,ph],i)=>{ b.position.set(Math.cos(a+t*.3)*1.05,1.7+h*1.1+Math.sin(t*2+ph*6)*.08,Math.sin(a+t*.3)*1.05); b.visible=p>i/40; }));
    return inRound(1.7,2.7,.85);
  },
  lungs(K){
    const wall=new THREE.MeshPhysicalMaterial({color:'#f08f9a',transparent:true,opacity:.42,roughness:.45,clearcoat:.5,side:THREE.DoubleSide,depthWrite:false});
    for(const s of [-1,1]){ const l=add(K.g,ball(1,40),wall,s*1.05,1.7,0); l.scale.set(.85,1.45,.7); l.renderOrder=4; K.ticks.push((p,t)=>{ const b=1+Math.sin(t*2)*.04; l.scale.set(.85*b,1.45*b,.7*b); }); }
    add(K.g,cyl(.18,.18,1.3),std('#e8c7b0'),0,3.35,0); add(K.g,tube([[0,2.75,0],[-.4,2.3,0],[-.9,2.1,0]],.1),std('#e8c7b0')); add(K.g,tube([[0,2.75,0],[.4,2.3,0],[.9,2.1,0]],.1),std('#e8c7b0'));
    const q=rng(83), cells=[]; for(let i=0;i<56;i++){ const m=std('#7a1830',{roughness:.4}); const c=add(K.g,torus(.085,.05),m,0,0,0,q()*3,q()*3,0); cells.push([c,m,i%2?1:-1,q()*6.28,Math.sqrt(q()),q()]); }
    K.ticks.push((p,t)=>cells.forEach(([c,m,s,a,d,ph],i)=>{ const u=(t*.14+ph)%1; c.position.set(s*1.05+Math.cos(a)*d*.6,.7+u*2.0,Math.sin(a)*d*.45); c.rotation.x+=.02; mixColor(m,'#7a1830','#ff2f3a',ease(p*1.6-i/90)); }));
    return inRound(.6,2.9,1.6);
  },
  bread(K){
    add(K.g,cyl(2.1,2.0,.14),std('#eef1f4'),0,.07,0);
    const crumb=std('#f3e3bd',{roughness:1}), crust=std('#b5732f',{roughness:.9});
    const g=new THREE.Group(); g.position.set(0,.14,0); K.g.add(g);
    add(g,box(1.8,.5,1.3),crumb,0,.27,0); add(g,box(1.9,.46,.14),crust,0,.27,-.7); add(g,box(.14,.46,1.3),crust,-.95,.27,0); add(g,box(.14,.46,1.3),crust,.95,.27,0);
    const q=rng(85), sweet=[]; for(let i=0;i<60;i++) sweet.push([add(K.g,new THREE.OctahedronGeometry(.07),metal('#ffd23a',{metalness:.5}),0,0,0),(q()-.5)*1.7,(q()-.5)*1.2,q()]);
    K.ticks.push((p,t)=>sweet.forEach(([s,x,z,ph],i)=>{ const u=(t*.25+ph)%1; s.position.set(x,.75+u*1.1,z); s.rotation.y=t+i; s.visible=p>.15+i/90; }));
    return inRound(.2,.75,.9);
  },
  beaker(K,o,r){
    K.beaker(); K.liquid({rb:1.17,h:1.55,from:o.liq,to:o.liqTo});
    if (o.lumps){ const q=rng(5); for (let i=0;i<9;i++){ const m=add(K.g,new THREE.DodecahedronGeometry(.28),std(o.lumps,{roughness:.95}),(q()-.5)*1.3,.3+q()*.2,(q()-.5)*1.3,q(),q(),q()); K.ticks.push(p=>m.scale.setScalar(1-ease(p)*.8)); } K.precip(160,{r:1.1,y0:.14,y1:1.5,color:o.ppt}); }
    if (o.strip){ add(K.g,box(.5,2.9,.09),metal(o.strip),0,1.9,0);
      if (o.coat){ const c=add(K.g,box(.6,1.5,.2),std(o.coat,{roughness:.95,transparent:true}),0,1.18,0); const q=rng(8), bits=[]; for(let i=0;i<60;i++){ bits.push(add(K.g,new THREE.DodecahedronGeometry(.08),std(o.coat,{roughness:.9}),(q()-.5)*.62,.5+q()*1.4,(q()<.5?1:-1)*.11)); }
        K.ticks.push(p=>{ c.material.opacity=ease(p); c.visible=p>.02; bits.forEach((b,i)=>b.visible=p>i/65); }); }
      if (o.tree){ const q=rng(12); for(let i=0;i<110;i++){ const y=.4+q()*1.25, side=q()<.5?-1:1, len=.15+q()*.5;
          const n=add(K.g,cyl(.004,.035,len,false,6),metal(o.tree),side*(.22+len*.45),y,(q()-.5)*.5,0,0,-side*(1+q()*.7)); const b=q()*.8; K.ticks.push(p=>{const u=clamp((p-b)*5); n.visible=u>0; n.scale.setScalar(u||.01);}); } }
    }
    if (o.bubbles) K.bubbles(o.bubbles,{r:1.1,y0:.2,y1:1.6});
    if (o.steam) K.puffs(16,{y:1.8,h:2.2,r:.6});
    K.thermo(1.75, r.exo);
    return inRound(.15,1.6,1.05);
  },
  tube(K,o,r){
    add(K.g,box(1.9,.22,1),std('#c9975f'),0,.11,0); add(K.g,box(1.9,.16,1),std('#c9975f'),0,1.7,-.55); add(K.g,box(.14,1.6,.14),std('#b07f49'),-.85,.9,-.55); add(K.g,box(.14,1.6,.14),std('#b07f49'),.85,.9,-.55);
    K.tube(0,.2,0); K.liquid({rb:.55,y:.48,h:1.6,from:o.liq,to:o.liqTo,op:o.jelly?.5:.6});
    if (o.lumps){ const q=rng(3); for(let i=0;i<7;i++){ const m=add(K.g,box(.34,.07,.16),metal(o.lumps),(q()-.5)*.5,.55+i*.07,(q()-.5)*.4,q(),q()*3,q()); K.ticks.push(p=>m.scale.setScalar(Math.max(.001,1-ease((p-i*.05)/.6)))); } }
    if (o.bubbles) K.bubbles(o.bubbles,{r:.5,y0:.55,y1:2.1,size:.06});
    if (o.ppt){ if (o.jelly) K.precip(230,{r:.5,y0:.5,y1:1.9,color:o.ppt,size:.11}); else K.precip(230,{r:.5,y0:.5,y1:2,color:o.ppt,size:.06}); }
    if (o.pour) K.pour(o.pour,{x:-1.5,y:4.1,tx:-.15,ty:3.4});
    K.thermo(1.45, r.exo);
    return inRound(.5,2.1,.45);
  },
  flask(K,o,r){
    K.flask(); const rAt = y => 1.4-y*.46;
    K.liquid({rb:1.33,rt:rAt(1.05),h:1,from:o.liq,to:o.liqTo});
    if (o.lumps){ const q=rng(4); for(let i=0;i<10;i++){ const m=add(K.g,new THREE.DodecahedronGeometry(.2),std(o.lumps,{roughness:.9}),(q()-.5)*1.5,.26,(q()-.5)*1.5,q(),q(),q()); if(o.shrink) K.ticks.push(p=>m.scale.setScalar(1-ease(p)*.75)); } }
    if (o.bubbles) K.bubbles(o.bubbles,{r:.95,y0:.2,y1:1.06});
    if (o.ppt) K.precip(o.glitter?200:300,{r:1.05,y0:.14,y1:1.05,color:o.ppt,size:o.glitter?.075:.05,shine:o.glitter?1:0});
    if (o.foam) K.foam(300,{y:1.1,r:.55,h:3.4,color:o.foam,spill:1.9});
    if (o.balloon){ const b=add(K.g,ball(.5,32),std('#e5484d',{roughness:.35}),0,3.4,0); add(K.g,cyl(.46,.5,.22),std('#c73a3f'),0,2.95,0);
      K.ticks.push(p=>{ const s=.45+ease(p)*1.25; b.scale.set(s,s*1.15,s); b.position.y=3.0+.5*s*1.1; }); }
    if (o.straw){ add(K.g,tube([[1.35,4.3,0],[.6,3.7,0],[.12,2.6,0],[.06,.5,0]],.055),std('#ff7a59')); }
    if (o.pour) K.pour(o.pour,{x:-1.7,y:4,tx:-.1,ty:3});
    K.thermo(1.95, r.exo);
    return inRound(.15,1.1,.85);
  },
  volcano(K,o){
    add(K.g,cyl(.75,2.1,1.9,true),std('#9a6b4f',{roughness:.95,side:THREE.DoubleSide,transparent:true,opacity:.95}),0,.95,0);
    K.beaker(0,.05,0,.6,2.3); K.liquid({rb:.54,h:1.2,from:o.liq,y:.1});
    K.bubbles(o.bubbles,{r:.5,y0:.2,y1:1.5}); K.foam(340,{y:1.3,r:.45,h:2.6,color:o.foam,spill:.8});
    const spoon=new THREE.Group(); K.g.add(spoon); add(spoon,box(1.2,.05,.12),metal('#aab4c2'),.75,0,0); add(spoon,ball(.2),std('#ffffff'),0,.05,0);
    K.ticks.push(p=>{ spoon.position.set(.2,3.3,0); spoon.rotation.z=p<.12?.6:-.1; spoon.visible=p<.16; });
    return inRound(.2,1.9,.5);
  },
  flame(K,o){ // ribbon held in tongs over a burner
    K.burner(-.3,0,1);
    add(K.g,tube([[2.3,2.9,0],[1.2,2.5,.08],[.35,2.25,0]],.05),metal('#59616e')); add(K.g,tube([[2.3,2.65,0],[1.2,2.3,-.08],[.35,2.15,0]],.05),metal('#59616e'));
    const rib=add(K.g,box(1.1,.07,.16),metal(o.from),-.15,2.2,0); const ash=add(K.g,box(1.1,.1,.18),std(o.to,{roughness:1}),-.15,2.2,0);
    K.ticks.push(p=>{ const u=ease((p-.1)/.75); rib.scale.x=Math.max(.001,1-u); rib.position.x=.4-.55*(1-u); ash.scale.x=Math.max(.001,u); ash.position.x=-.7+.55*u; });
    K.flame({x:-.35,y:2.15,h:1.15,r:.34,color:'#eaf6ff',when:[.1,.85]});
    const glare=sprite('#ffffff',4.2,.85); glare.position.set(-.35,2.45,.1); K.g.add(glare);
    K.ticks.push((p,t)=>{ glare.visible=p>.1&&p<.85; glare.scale.setScalar(3.8+Math.sin(t*30)*.4); });
    K.puffs(14,{x:-.3,y:2.6,h:1.8,color:'#dde4ee',when:[.15,1]});
    add(K.g,cyl(.9,.75,.14),std('#e9edf2'),1.5,.07,.4);
    const pile=add(K.g,ball(.45),std(o.to,{roughness:1}),1.5,.14,.4); K.ticks.push(p=>pile.scale.set(ease(p),ease(p)*.35,ease(p)));
    return inRound(1.7,2.8,.75,-.2);
  },
  rocket(K,o){
    const body=new THREE.Group(); K.g.add(body);
    add(body,cyl(.62,.62,2.1),std('#f2f4f8',{metalness:.3}),0,3.0,0); add(body,lathe([[.62,0],[.45,.55],[0,1.0]]),std('#e5484d'),0,4.05,0);
    add(body,cyl(.3,.55,.55),metal('#6b7280'),0,1.68,0);
    add(body,ball(.19),std('#3b82f6',{metalness:.4}),0,3.4,.55);
    for(const a of [0,2.09,4.18]) add(body,box(.08,.9,.6),std('#e5484d'),Math.sin(a)*.74,2.2,Math.cos(a)*.74,0,a,0);
    K.ticks.push((p,t)=>body.position.y=ease((p-.35)/.65)*.5+(p>.05?Math.sin(t*40)*.012:0));
    K.flame({y:1.45,h:1.3,r:.36,color:o.flame,down:1,when:[.05,1]});
    K.puffs(26,{y:.35,h:.5,r:1.8,size:.8,color:'#b9c6d6',when:[.1,1]});
    add(K.g,box(3,.14,3),std('#9aa4b2'),0,.07,0); add(K.g,box(.18,3.6,.18),std('#c0504d'),1.5,1.8,-.3);
    return inRound(2.0,4.0,.5);
  },
  nail(K,o){
    K.beaker(); K.liquid({rb:1.17,h:1.7,from:o.liq,to:'#e7d3b0',at:[.2,1],op:.4});
    const m=metal(o.from), n=new THREE.Group(); n.position.set(0,1.15,0); n.rotation.z=.55; K.g.add(n);
    add(n,cyl(.13,.13,1.9),m,0,0,0); add(n,cyl(.34,.34,.12),m,0,1,0); add(n,new THREE.ConeGeometry(.13,.34,24),m,0,-1.11,0,Math.PI);
    const q=rng(22), flakes=[]; for(let i=0;i<150;i++){ const a=q()*6.28, y=(q()-.5)*1.9; flakes.push(add(n,new THREE.DodecahedronGeometry(.035+q()*.04),std(i%3?o.to:'#8a3b12',{roughness:1}),Math.cos(a)*.135,y,Math.sin(a)*.135)); }
    K.ticks.push(p=>{ flakes.forEach((f,i)=>f.visible=p>.05+i/170); mixColor(m,o.from,'#7d5a45',ease(p)); m.metalness=.85-.6*ease(p); m.roughness=.3+.6*ease(p); });
    K.precip(60,{r:1,y0:.12,y1:1.2,color:o.to,size:.035});
    add(K.g,box(.95,.7,.06),std('#ffffff'),2.0,.45,0,-.25,-.3,0); const marks=[]; for(let i=0;i<7;i++) marks.push(add(K.g,box(.08,.3,.02),std('#e5804a'),1.68+i*.11,.46,.14,-.25,-.3,0));
    K.ticks.push(p=>marks.forEach((d,i)=>d.visible=p>=i/7));
    return inRound(.2,1.8,1.0);
  },
  reactor(K,o){
    add(K.g,cyl(1,1,2.8,true),new THREE.MeshPhysicalMaterial({color:'#b9c7d6',transparent:true,opacity:.28,metalness:.5,roughness:.25,side:THREE.DoubleSide,depthWrite:false}),0,1.9,0);
    add(K.g,new THREE.SphereGeometry(1,32,16,0,6.29,0,Math.PI/2),metal('#aab6c4'),0,3.3,0); add(K.g,new THREE.SphereGeometry(1,32,16,0,6.29,Math.PI/2,Math.PI/2),metal('#aab6c4'),0,.55,0);
    for(const y of [.55,1.45,2.4,3.3]) add(K.g,torus(1.02,.05),metal('#7b8797'),0,y,0,Math.PI/2);
    add(K.g,tube([[-2.6,.9,0],[-1.7,.9,0],[-1,1.0,0]],.14),metal('#4f8fd0')); add(K.g,tube([[1,2.8,0],[1.8,2.8,0],[2.3,2.2,0],[2.4,.6,0]],.14),metal('#d9822b'));
    for(const x of [-.75,.75]) add(K.g,box(.18,.6,.18),std('#5b6573'),x,.3,0);
    for(const y of [1.3,2.05,2.75]){ add(K.g,cyl(.9,.9,.06),std('#5f6672',{metalness:.6}),0,y,0); }
    const q=rng(2); for(let i=0;i<40;i++) add(K.g,new THREE.DodecahedronGeometry(.07),metal('#4b5260'),(q()-.5)*1.4,[1.37,2.12,2.82][i%3],(q()-.5)*1.1);
    K.puffs(18,{x:0,y:.8,h:2.4,r:.55,color:o.gas,size:.5,op:.8,when:[0,1]});
    if (o.pellets){ add(K.g,cyl(.55,.45,.5,true),metal('#8d99a8',{side:THREE.DoubleSide}),2.4,.27,0);
      const q2=rng(6); const bits=[]; for(let i=0;i<60;i++) bits.push(add(K.g,ball(.085,10),std('#fbfbfb',{roughness:.3}),2.4+(q2()-.5)*.75,.12+i*.008,(q2()-.5)*.75)); K.ticks.push(p=>bits.forEach((b,i)=>b.visible=p>i/62)); }
    else { add(K.g,cyl(.32,.32,.8),std('#e8edf3',{metalness:.3}),2.4,.4,0); add(K.g,cyl(.1,.1,.18),metal('#7b8797'),2.4,.9,0); }
    return inRound(.7,3.2,.85);
  },
  sky(K,o){
    add(K.g,cyl(3,3,.12),std('#79b86a'),0,.06,0);
    const panel=add(K.g,new THREE.PlaneGeometry(6,4.2),new THREE.MeshBasicMaterial({color:o.sky,transparent:true,opacity:.82,toneMapped:false}),0,2.3,-1.6);
    for(const [x,y,z,s] of [[-1.3,3.4,-.4,.55],[-.6,3.55,-.3,.75],[.3,3.4,-.5,.6],[1.5,3.0,-.8,.45]]) add(K.g,ball(s),std(o.bolt?'#8b93a5':'#f4f7fb',{roughness:1}),x,y,z);
    add(K.g,new THREE.ConeGeometry(.5,1.1,8),std('#3f8f4a'),-1.8,.65,0); add(K.g,new THREE.ConeGeometry(.4,.9,8),std('#3f8f4a'),1.9,.55,.3);
    if (o.bolt){ const m=new THREE.MeshBasicMaterial({color:'#fff6a8',toneMapped:false});
      const b=new THREE.Group(); K.g.add(b); const pts=[[-.3,3.1,0],[.2,2.3,0],[-.15,2.2,0],[.45,1.3,0],[.1,1.25,0],[.55,.15,0]];
      for(let i=1;i<pts.length;i++){ const a=V(...pts[i-1]), c=V(...pts[i]), d=c.clone().sub(a); const s=add(b,cyl(.06,.06,d.length(),false,8),m,0,0,0); s.position.copy(a).addScaledVector(d,.5); s.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); }
      const flash=sprite('#fffbd0',4,.7); flash.position.set(.1,1.9,0); K.g.add(flash);
      K.ticks.push((p,t)=>{ const on=(t%1.4)<1.05&&!((t%1.4)>.3&&(t%1.4)<.45); b.visible=on&&p>.03; flash.visible=b.visible; });
    } else { const sun=add(K.g,ball(.5),new THREE.MeshBasicMaterial({color:'#ffd93d',toneMapped:false}),2,3.7,-.9);
      const rays=[]; for(let i=0;i<7;i++){ const s=add(K.g,cyl(.022,.022,.55,false,6),new THREE.MeshBasicMaterial({color:'#c9a5ff',toneMapped:false}),0,0,0,0,0,-.85); rays.push(s); }
      K.ticks.push((p,t)=>rays.forEach((s,i)=>{ const u=(t*.5+i/7)%1; s.position.set(1.8-u*3.2+(i%3)*.3, 3.6-u*2.4+(i%2)*.4, -.3); })); }
    return inRound(1.0,3.0,1.4);
  },
  oven(K){
    add(K.g,box(3.6,2.9,1.7),std('#dfe4ea',{metalness:.4}),0,1.5,-.35); add(K.g,box(2.7,2,.06),std('#2b2f36'),-.25,1.45,.53);
    add(K.g,box(2.5,1.8,.04),new THREE.MeshBasicMaterial({color:'#ffb259',transparent:true,opacity:.55,toneMapped:false}),-.25,1.45,.57);
    add(K.g,box(2.3,.08,.9),metal('#7c8591'),-.25,.85,.85);
    for(let i=0;i<3;i++) add(K.g,ball(.09),metal('#555d68'),1.45,2.2-i*.45,.55);
    const cake=add(K.g,new THREE.SphereGeometry(.85,32,16,0,6.29,0,Math.PI/2),std('#d99a4e',{roughness:.9}),-.25,1.1,.85);
    add(K.g,cyl(.85,.72,.35),std('#b06a3b'),-.25,1.05,.85);
    const q=rng(9), holes=[]; for(let i=0;i<34;i++){ const a=q()*6.28, e=q()*1.3; holes.push([add(K.g,ball(.05,8),std('#8a5526'),0,0,0),a,e]); }
    K.ticks.push(p=>{ const h=.25+ease(p)*.95; cake.scale.y=h; cake.position.y=1.2; holes.forEach(([m,a,e])=>{ m.position.set(-.25+Math.cos(a)*Math.cos(e)*.84, 1.2+Math.sin(e)*.84*h, .85+Math.sin(a)*Math.cos(e)*.84); m.visible=p>.35; }); });
    K.puffs(12,{x:-.25,y:2.1,z:1,h:1.6,r:.4,color:'#cfd8e2'});
    return {c:[-.25,1.45,.85], r:[.75,.5,.6]};
  },
  burner(K,o){
    const stand=metal('#6b7480');
    add(K.g,cyl(.03,.03,2.4,false,8),stand,-1.35,1.2,0); add(K.g,box(1.3,.08,.1),stand,-.7,2.2,0); add(K.g,box(.7,.06,.5),stand,-1.35,.03,0);
    K.glass([[0,0],[.5,.06],[.68,.3],[.7,.75]],0,1.95,0);
    K.burner(0,0,1);
    const m=std(o.from,{roughness:.95}); const q=rng(14), bits=[];
    for(let i=0;i<110;i++){ const a=q()*6.28, d=Math.sqrt(q())*.52, y=2.08+q()*.24*(1-d); const geo=o.item==='crystal'?new THREE.OctahedronGeometry(.13):new THREE.DodecahedronGeometry(.07);
      bits.push([add(K.g,geo,m,Math.cos(a)*d,y,Math.sin(a)*d,q()*3,q()*3,0),y,q()]); }
    K.ticks.push((p,t)=>{ mixColor(m,o.from,o.to,ease((p-.1)/.75)); if(o.bubbles) bits.forEach(([b,y,s])=>b.position.y=y+(p>.1&&p<.9?Math.abs(Math.sin(t*9+s*20))*.09*s:0)); });
    if (o.steam) K.puffs(16,{y:2.5,h:1.8,r:.35,color:'#bfd2e6',when:[.1,.9]});
    else K.puffs(8,{y:2.6,h:1.4,r:.3,color:'#dbe2ea',op:.35,when:[.15,.9]});
    return inRound(2.0,2.55,.55);
  },
  kiln(K){
    const g=new THREE.Group(); g.position.set(0,1.75,0); g.rotation.z=-.14; K.g.add(g);
    const shell=new THREE.Group(); g.add(shell);
    add(shell,cyl(.85,.85,4,true),std('#8b929d',{metalness:.6,side:THREE.DoubleSide,transparent:true,opacity:.45,depthWrite:false}),0,0,0,0,0,Math.PI/2);
    for(const x of [-2,-1,0,1,2]) add(shell,torus(.88,.06),metal('#59616e'),x,0,0,0,Math.PI/2,0);
    const q=rng(7), rocks=[]; for(let i=0;i<60;i++){ const x=(q()-.5)*3.6; const m=std('#8f8a80',{roughness:1}); rocks.push([add(g,new THREE.DodecahedronGeometry(.13+q()*.07),m,x,-.62+q()*.15,(q()-.5)*.8,q()*3,q()*3,0),x,m]); }
    K.ticks.push((p,t)=>rocks.forEach(([r,x,m],i)=>{ const u=ease(p*1.5-(1.8-x)/8); mixColor(m,'#8f8a80','#fbf3e0',u); m.emissive.set('#ff6a00'); m.emissiveIntensity=p>.05&&p<.95?.25*(1-u)+.1:0; r.rotation.x=t*.7+i; }));
    for(const x of [-1.2,1.2]) add(K.g,box(.5,1,1.4),std('#a7adb6'),x,.5,0);
    K.flame({x:2.35,y:1.45,h:1.2,r:.3,color:'#ff7a1a'}).rotation.z=Math.PI/2+.0;
    K.puffs(16,{x:-2.3,y:2.4,h:1.6,r:.4,color:'#b4bcc7'});
    return {c:[0,1.45,0], r:[1.6,.45,.45]};
  },
  electro(K,o){
    K.beaker(0,0,0,1.55,2.1); K.liquid({rb:1.47,h:1.6,from:o.liq,op:.45});
    for(const [x,n,gas] of [[-.65,46,0],[.65,23,1]]){
      K.glass([[.36,0],[.36,2.3],[.28,2.5],[0,2.58]],x,.55,0);
      add(K.g,box(.1,.8,.1),metal(x<0?'#3f4652':'#8a3b2a'),x,.7,0);
      K.bubbles(n,{x,r:.26,y0:1.05,y1:2.7,size:.06});
      const gm=std('#ffffff',{transparent:true,opacity:.45}); const pocket=add(K.g,cyl(.33,.33,1),gm,x,2.8,0);
      K.ticks.push(p=>{ const h=.02+ease(p)*(gas?.55:1.1); pocket.scale.y=h; pocket.position.y=2.85-h/2; });
      add(K.g,tube([[x,.3,0],[x,.02,.6],[x*.5,.05,1.9]],.035),std(x<0?'#222':'#d33'));
    }
    add(K.g,box(1.2,.5,.6),std('#2f7d4a'),0,.25,2.1); add(K.g,cyl(.08,.08,.14),std('#111'),-.35,.57,2.1); add(K.g,cyl(.08,.08,.14),std('#d33'),.35,.57,2.1);
    return inRound(.2,1.7,1.3);
  },
  smelter(K){
    add(K.g,box(3.8,.3,2.2),std('#4b525d'),0,.25,0); for(const [x,z,w,d] of [[0,-1.05,3.8,.1],[-1.85,0,.1,2.2],[1.85,0,.1,2.2]]) add(K.g,box(w,1.6,d),std('#6d7581',{metalness:.6}),x,1.05,z);
    add(K.g,box(3.8,1.6,.08),glassMat(),0,1.05,1.05);
    add(K.g,box(3.6,.95,2),liquidMat('#ff8a2a',.5),0,1.1,0);
    const pool=add(K.g,box(3.6,1,2),metal('#dfe5ee'),0,.5,0); K.ticks.push(p=>{ const h=.05+ease(p)*.35; pool.scale.y=h; pool.position.y=.4+h/2; });
    for(const x of [-1,0,1]){ add(K.g,box(.6,1.4,1.1),std('#2a2d33',{roughness:.8}),x,2.0,0); add(K.g,cyl(.06,.06,.8),metal('#c9752f'),x,3.0,0); }
    add(K.g,box(2.6,.14,.14),metal('#c9752f'),0,3.4,0);
    K.bubbles(36,{r:1.2,y0:1.15,y1:1.7,color:'#fff3d0'}); K.puffs(12,{y:2.2,h:1.6,r:1.2,color:'#c4ccd6'});
    return {c:[0,1.05,0], r:[1.4,.5,.8]};
  },
  trough(K,o){
    add(K.g,cyl(2.3,2.3,1,true),glassMat(),0,.5,0).renderOrder=4; add(K.g,torus(2.3,.04),std('#a9cde6'),0,1,0,Math.PI/2);
    K.liquid({rb:2.22,h:.66,from:o.liq,to:o.liqTo,at:[.15,.9],op:.55});
    const na=add(K.g,ball(.38),metal(o.ball,{roughness:.2}),0,.85,0); const trail=[]; for(let i=0;i<16;i++){ const s=sprite('#ffffff',.3,.5*(1-i/16)); K.g.add(s); trail.push(s); }
    const path=u=>V(Math.sin(u*2.3)*1.5+Math.sin(u*5.1)*.3,.8,Math.cos(u*3.1)*1.2);
    K.ticks.push((p,t)=>{ const sz=Math.max(.001,1-ease(p)*.85); na.scale.setScalar(sz); na.position.copy(path(t)); trail.forEach((s,i)=>{ s.position.copy(path(t-i*.05)); s.visible=p>.02&&p<.95; }); });
    K.puffs(10,{y:.9,h:1.4,r:.8,color:'#dbe4ee'});
    return inRound(.15,1.0,1.8);
  },
  lemon(K){
    const skin=new THREE.MeshPhysicalMaterial({color:'#ffd834',transparent:true,opacity:.92,roughness:.55,clearcoat:.3});
    const l=add(K.g,ball(1,40),skin,0,1.05,0); l.scale.set(1.55,1,1.1); add(K.g,ball(.16),skin,1.58,1.05,0); add(K.g,ball(.16),skin,-1.58,1.05,0);
    add(K.g,box(.16,1.5,.3),metal('#9aa0b8'),-.7,2.0,0); add(K.g,box(.16,1.5,.3),metal('#c8732f'),.7,2.0,0);
    add(K.g,tube([[-.7,2.75,0],[-1.6,3.4,0],[-.4,3.9,0],[-.14,3.6,0]],.04),std('#222'));
    add(K.g,tube([[.7,2.75,0],[1.6,3.4,0],[.4,3.9,0],[.14,3.6,0]],.04),std('#d33'));
    add(K.g,cyl(.22,.22,.18),std('#777f8c'),0,3.55,0); const lm=std('#ff4d4d',{transparent:true,opacity:.9}); add(K.g,new THREE.SphereGeometry(.22,24,12,0,6.29,0,Math.PI/2),lm,0,3.64,0);
    const glow=sprite('#ff6060',1.6,.6); glow.position.set(0,3.75,0); K.g.add(glow);
    K.ticks.push(p=>{ const on=p>.12; glow.visible=on; lm.emissive.set('#ff2020'); lm.emissiveIntensity=on?.8:0; });
    const e=[]; for(let i=0;i<9;i++){ const s=add(K.g,ball(.07,8),new THREE.MeshBasicMaterial({color:'#1d8cff',toneMapped:false}),0,0,0); e.push(s); }
    const curve=new THREE.CatmullRomCurve3([[-.7,2.75,0],[-1.6,3.4,0],[-.4,3.9,0],[0,3.6,0],[.4,3.9,0],[1.6,3.4,0],[.7,2.75,0]].map(a=>V(...a)));
    K.ticks.push((p,t)=>e.forEach((s,i)=>{ s.position.copy(curve.getPoint((t*.18+i/9)%1)); s.visible=p>.05; }));
    K.bubbles(16,{x:.7,r:.22,y0:.6,y1:1.9,size:.05});
    return {c:[0,1.05,0], r:[1.2,.65,.75]};
  },
  furnace(K,o){
    add(K.g,lathe([[.9,0],[1.35,1.2],[1.15,2.6],[.6,3.7],[.6,3.9]]),new THREE.MeshPhysicalMaterial({color:'#a8552f',transparent:true,opacity:.34,roughness:.6,side:THREE.DoubleSide,depthWrite:false}),0,.2,0).renderOrder=4;
    for(const [r,y] of [[.92,.2],[1.36,1.4],[1.16,2.8],[.62,3.9]]) add(K.g,torus(r,.07),metal('#6e3b25'),0,y,0,Math.PI/2);
    const q=rng(31), lumps=[]; for(let i=0;i<70;i++){ const h=q(), a=q()*6.28; const col=i%2?(o.c1||'#7e3f2a'):(o.c2||'#30343b'); lumps.push([add(K.g,new THREE.DodecahedronGeometry(.15),std(col,{roughness:1}),0,0,0),a,Math.sqrt(q())*.8,h]); }
    K.ticks.push((p,t)=>lumps.forEach(([m,a,d,h])=>{ const u=1-((h+t*.05)%1); m.position.set(Math.cos(a)*d,.9+u*2.7,Math.sin(a)*d*(1-u*.4)); }));
    const iron=add(K.g,cyl(.95,.85,.6),std(o.out||'#ff9a2e',{emissive:o.out||'#ff6200',emissiveIntensity:o.out?.35:.8}),0,.5,0); K.ticks.push(p=>{ iron.scale.y=.15+ease(p); iron.position.y=.22+.3*(.15+ease(p)); });
    const out=add(K.g,tube([[.9,.45,0],[1.7,.35,.2],[2.4,.12,.3]],.1),std('#ffb02e',{emissive:'#ff7a00',emissiveIntensity:1})); K.ticks.push(p=>out.visible=p>.55);
    add(K.g,tube([[-2.5,.9,0],[-1.6,.9,0],[-1,.8,0]],.16),metal('#7b8797'));
    K.puffs(16,{y:4.1,h:1.3,r:.35,color:'#aab3bf'});
    return inRound(.5,3.4,.85);
  },
  stomach(K){
    const wall=new THREE.MeshPhysicalMaterial({color:'#f08f9a',transparent:true,opacity:.4,roughness:.45,clearcoat:.5,side:THREE.DoubleSide,depthWrite:false});
    const b=add(K.g,ball(1.45,40),wall,0,1.7,0); b.scale.set(1.15,1,.8); b.rotation.z=.45; b.renderOrder=4;
    add(K.g,tube([[-.25,4.3,0],[-.35,3.6,0],[-.55,2.9,0]],.24),wall); add(K.g,tube([[1.1,1.0,0],[1.9,.8,0],[2.0,.25,.2]],.27),wall);
    const m=liquidMat('#d9e85a',.6); const pool=add(K.g,new THREE.SphereGeometry(1.33,40,20,0,6.29,Math.PI*.5,Math.PI*.5),m,0,1.7,0); pool.scale.set(1.13,.85,.76);
    const lid=add(K.g,new THREE.CircleGeometry(1.33,40),m,0,1.7,0,-Math.PI/2); lid.scale.set(1.13,.76,1);
    K.ticks.push((p,t)=>{ mixColor(m,'#d9e85a','#e7efe9',ease(p)); b.scale.x=1.15+Math.sin(t*2)*.02; });
    K.precip(130,{r:1,y0:.75,y1:1.65,color:'#ffffff',size:.06});
    const meter=[]; const cols=['#e5484d','#f08c2e','#f2c94c','#8ac926','#2fbf71']; cols.forEach((c,i)=>add(K.g,box(.3,.44,.1),std(c),2.35,1+i*.46,0)); const arrow=add(K.g,new THREE.ConeGeometry(.14,.3,4),std('#222'),2.0,1,0,0,0,-Math.PI/2);
    K.ticks.push(p=>arrow.position.y=1+ease(p)*1.5);
    return inRound(.7,1.65,1.0);
  },
  glasses(K,o){
    add(K.g,ball(.55),std('#6d2a86',{roughness:.8}),-2.1,.5,-.9).scale.y=.9;
    o.colors.forEach((c,i)=>{ const x=(i-1.5)*1.12; K.beaker(x,0,0,.48,1.7); const m=K.liquid({x,rb:.43,h:1.15,from:'#7b47b8',op:.75});
      const b=.08+i*.2; K.ticks.push(p=>{ const u=ease((p-b)/.18); mixColor(m.mat,'#7b47b8',c,u); mixColor(m.top.material,'#7b47b8',c,u); });
      const d=add(K.g,ball(.09),liquidMat(c,.9),x,2.6,0); K.ticks.push(p=>{ const u=(p-b+.08)/.1; d.visible=u>0&&u<1; d.position.y=2.6-u*1.4; }); });
    return {c:[0,.65,0], r:[1.9,.5,.3]};
  },
  glass(K,o){
    K.beaker(0,0,0,1.35,1.9); K.liquid({rb:1.27,h:1.25,from:o.liq,to:'#d9eef2',op:.35});
    const m=metal(o.coin[0],{metalness:.7,roughness:.7}); const coin=add(K.g,cyl(.72,.72,.14),m,0,.55,0,.5,0,0); add(coin,torus(.6,.035),m,0,.08,0,Math.PI/2); add(coin,cyl(.24,.24,.17,false,6),m,0,0,0);
    K.ticks.push(p=>{ const u=ease((p-.1)/.8); mixColor(m,o.coin[0],o.coin[1],u); m.roughness=.75-.55*u; });
    K.precip(50,{r:1,y0:.12,y1:1.2,color:'#ffffff',size:.03});
    add(K.g,cyl(.35,.35,.9),std('#f4f1e6'),2.1,.45,-.3); add(K.g,cyl(.16,.16,.2),std('#c94a3a'),2.1,1,-.3);
    return inRound(.2,1.3,1.1);
  },
  sea(K){
    add(K.g,box(4.6,1.7,2.4),liquidMat('#2e86c9',.45),0,.9,0); add(K.g,box(4.6,.18,2.4),std('#e3cf9a'),0,.09,0);
    for(const [x,c] of [[-1.5,'#ff6b6b'],[-.3,'#ffa94d'],[1.4,'#f783ac']]){ for(let i=0;i<6;i++){ const a=i*1.1; add(K.g,tube([[x,.15,0],[x+Math.cos(a)*.25,.5,Math.sin(a)*.25],[x+Math.cos(a)*.42,.85,Math.sin(a)*.4]],.07),std(c,{roughness:.8})); } }
    for(const x of [-.9,.6]) add(K.g,new THREE.SphereGeometry(.25,16,8,0,6.29,0,Math.PI/2),std('#f3e2c7'),x,.18,.8);
    const fish=new THREE.Group(); K.g.add(fish); add(fish,ball(.22),std('#ffd43b'),0,0,0).scale.x=1.5; add(fish,new THREE.ConeGeometry(.18,.28,4),std('#f59f00'),-.42,0,0,0,0,-Math.PI/2);
    K.ticks.push((p,t)=>fish.position.set(Math.sin(t*.5)*1.6,1.2+Math.sin(t*2)*.08,.5));
    add(K.g,box(1.3,.7,.9),std('#8b8f98'),2.6,.35,-1.6);
    const q=rng(41), gas=[]; for(let i=0;i<26;i++){ const s=add(K.g,ball(.07,8),std('#8795a8'),0,0,0); gas.push([s,(q()-.5)*4,(q()-.5)*2,q()]); }
    K.ticks.push((p,t)=>gas.forEach(([s,x,z,ph])=>{ const u=(t*.15+ph)%1; s.position.set(x,3.4-u*2.4,z); s.visible=u<.4+p*.6; }));
    return {c:[0,.95,0], r:[2,.65,.9]};
  },
  cave(K){
    const rock=std('#b7a58c',{roughness:1});
    add(K.g,box(4.8,.7,2),rock,0,3.85,-.2); add(K.g,box(.6,3.6,2),rock,-2.4,1.8,-.2); add(K.g,box(.6,3.6,2),rock,2.4,1.8,-.2); add(K.g,box(4.8,3.9,.2),std('#8d7d68',{roughness:1}),0,1.9,-1.3);
    add(K.g,box(4.8,.3,2),std('#a08f76'),0,.15,-.2);
    const tips=[[-1.4,1.3],[-.3,.8],[.7,1.5],[1.6,.9]];
    tips.forEach(([x,len],i)=>{ const top=add(K.g,new THREE.ConeGeometry(.3,1,14),std('#e4d6bd',{roughness:.8}),x,3,0,Math.PI,0,0); const bot=add(K.g,new THREE.ConeGeometry(.36,1,14),std('#d9c9ac',{roughness:.8}),x,.5,0);
      const drop=add(K.g,ball(.07,10),liquidMat('#4aa8e8',.95),x,0,0);
      K.ticks.push((p,t)=>{ const l=len*(.35+.65*ease(p)); top.scale.y=l; top.position.y=3.5-l/2; const h=len*.8*ease(p)+.05; bot.scale.y=h; bot.position.y=.3+h/2; const u=(t*.7+i*.27)%1; drop.position.y=3.5-l-u*u*Math.max(0,3.2-l-h); }); });
    add(K.g,cyl(.7,.7,.04),liquidMat('#6fc0ee',.6),.2,.33,.4);
    K.puffs(12,{y:4.4,h:.6,r:1.6,color:'#9fc4e8'});
    return {c:[0,1.9,.1], r:[1.8,1.2,.5]};
  },
  stove(K,o){
    if (o.lamp){ K.glass([[0,0],[.95,0],[1.05,.5],[.7,1.1],[.25,1.3],[.25,1.5]],0,0,0); K.liquid({rb:.95,rt:.82,h:.7,from:'#dfeefc',op:.5});
      add(K.g,cyl(.3,.3,.14),metal('#9aa4b2'),0,1.55,0); add(K.g,cyl(.08,.08,1.5),std('#f4f1e6'),0,.95,0);
      K.flame({y:1.68,h:o.torch?1.9:1.25,r:o.torch?.22:.3,color:o.flame}); }
    else { add(K.g,box(4,.5,2.6),std('#c9d0d9',{metalness:.6,roughness:.3}),0,.25,0); add(K.g,cyl(.85,.95,.2),std('#2f333a'),0,.58,0);
      for(let i=0;i<16;i++){ const a=i/16*6.283; K.flame({x:Math.cos(a)*.62,y:.68,z:Math.sin(a)*.62,h:.55,r:.11,color:o.flame}); }
      for(let i=0;i<4;i++){ const a=i*1.5708+.78; add(K.g,box(.9,.1,.12),metal('#22262d'),Math.cos(a)*.95,1.28,Math.sin(a)*.95,0,-a,0); }
      K.glass([[0,0],[1.05,0],[1.15,.1],[1.15,1.05]],0,1.34,0); K.liquid({rb:1.08,y:1.4,h:.7,from:'#cfeaff',op:.45});
      K.bubbles(30,{r:1,y0:1.45,y1:2.1,when:[.4,1]}); add(K.g,cyl(.3,.3,.3),std('#111'),1.6,.55,.95);
      if (o.soot){ const sm=std('#141414',{roughness:1,transparent:true,opacity:0}); add(K.g,cyl(1.17,1.07,.3,true),sm,0,1.5,0); K.ticks.push(p=>sm.opacity=ease(p)*.92); K.puffs(12,{y:2.4,h:1.6,r:.5,color:'#3a3a3a',size:.3}); } }
    K.puffs(12,{y:o.lamp?3:2.3,h:1.5,r:.35,color:'#c6d6e8'});
    return inRound(o.lamp?1.6:.55,o.lamp?2.8:1.3,.75);
  },
  leaf(K){
    K.beaker(0,0,0,1.5,3); K.liquid({rb:1.42,h:2.55,from:'#d4eefb',op:.32});
    const lm=std('#2f9e44',{roughness:.6,side:THREE.DoubleSide}); const q=rng(19);
    for(const [sx,sz] of [[-.5,0],[.15,-.3],[.6,.2]]){ add(K.g,tube([[sx,.1,sz],[sx+.12,.9,sz],[sx-.06,1.7,sz]],.035),std('#2b8a3e'));
      for(let i=0;i<14;i++){ const y=.3+i*.1, a=i*2.4; const l=add(K.g,ball(.2,10),lm,sx+Math.cos(a)*.2,y,sz+Math.sin(a)*.2,0,-a,q()*.5-.25); l.scale.set(1.2,.12,.5); } }
    K.bubbles(34,{r:.9,y0:1.3,y1:2.55,size:.06});
    add(K.g,cyl(.45,.3,.5),std('#444c58'),2.4,3.2,0,0,0,.8); add(K.g,ball(.28),new THREE.MeshBasicMaterial({color:'#ffe066',toneMapped:false}),2.15,2.95,0);
    const rays=[]; for(let i=0;i<6;i++) rays.push(add(K.g,cyl(.025,.025,.4,false,6),new THREE.MeshBasicMaterial({color:'#ffc400',toneMapped:false}),0,0,0,0,0,-.85));
    K.ticks.push((p,t)=>rays.forEach((s,i)=>{ const u=(t*.6+i/6)%1; s.position.set(2.05-u*1.3+(i%2)*.2,2.85-u*1.2+(i%3)*.18,(i%3-1)*.3); }));
    return inRound(.2,2.5,1.2);
  },
  cell(K){
    const mem=new THREE.MeshPhysicalMaterial({color:'#ffb3c7',transparent:true,opacity:.28,roughness:.3,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
    const c=add(K.g,ball(2,48),mem,0,2.1,0); c.scale.y=.86; c.renderOrder=4;
    add(K.g,ball(.55),std('#8e5cd9',{roughness:.6}),-.8,2.5,-.3);
    for(const [x,y,z,r] of [[.8,2.6,0,.5],[.2,1.2,.4,-.3],[-1.0,1.4,.2,.9],[.9,1.6,-.7,-.8]]){ const mi=add(K.g,ball(.34),new THREE.MeshPhysicalMaterial({color:'#f08c2e',transparent:true,opacity:.75,clearcoat:.5}),x,y,z,0,0,r); mi.scale.x=1.8;
      for(let i=-3;i<=3;i++) add(mi,box(.02,.34,.1),std('#a8480f'),i*.075,(i%2)*.08,.2);
      const s=sprite('#ffd43b',1.1,0); s.position.set(x,y,z+.3); K.g.add(s); K.ticks.push((p,t)=>{ s.material.opacity=p>.1?(.35+.3*Math.sin(t*5+x*3)):0; }); }
    const q=rng(23), dots=[]; for(let i=0;i<22;i++){ const out=i%2; dots.push([add(K.g,ball(.07,8),std(out?'#59616e':'#e2342b'),0,0,0),q()*6.28,q(),out]); }
    K.ticks.push((p,t)=>dots.forEach(([s,a,ph,out])=>{ const u=(t*.18+ph)%1, d=out?.6+u*2.1:2.7-u*2.1; s.position.set(Math.cos(a)*d,2.1+Math.sin(a)*d*.8,Math.sin(a*3)*.5); s.visible=p>.05; }));
    return inRound(.9,3.3,1.4);
  },
  dough(K){
    K.beaker(0,0,0,1.5,3);
    const m=std('#efd9a8',{roughness:.95}); const body=add(K.g,cyl(1.4,1.4,1),m,0,.5,0); const dome=add(K.g,new THREE.SphereGeometry(1.4,40,20,0,6.29,0,Math.PI/2),m,0,1,0);
    const q=rng(29), holes=[]; for(let i=0;i<60;i++) holes.push([add(K.g,ball(.05+q()*.07,10),std('#c9a86b'),0,0,0),q()*6.28,q(),q()]);
    K.ticks.push(p=>{ const h=.8+ease(p)*1.2; body.scale.y=h; body.position.y=.06+h/2; dome.position.y=.06+h; dome.scale.y=.12+ease(p)*.35;
      holes.forEach(([s,a,y,b])=>{ s.position.set(Math.cos(a)*1.39,.2+y*(h-.2),Math.sin(a)*1.39); s.visible=p>b*.9; }); });
    add(K.g,box(.9,.14,.6),std('#c92a2a'),2.3,.07,.3);
    return inRound(.2,1.8,1.1);
  },
  potato(K){
    add(K.g,cyl(2.1,2.0,.14),std('#f1f3f5'),0,.07,0);
    const p1=add(K.g,cyl(1.15,1.15,.55),std('#f5df9c',{roughness:.8}),-.45,.45,0); add(p1,torus(1.15,.09),std('#b98a52'),0,.2,0,Math.PI/2);
    add(K.g,box(.9,.3,.9),std('#f3e3bd',{roughness:1}),1.25,.3,.6); add(K.g,box(.98,.24,.14),std('#b5732f'),1.25,.3,.1);
    const spots=[[-.45,.74,0],[1.25,.47,.65]].map(([x,y,z])=>{ const m=std('#b86b16',{transparent:true,opacity:.95,roughness:.3}); const s=add(K.g,cyl(1,1,.03),m,x,y,z); return [s,m]; });
    K.ticks.push(p=>spots.forEach(([s,m],i)=>{ const u=ease((p-.25)/.55), sz=p>.18?.22+u*(i?.1:.25):.001; s.scale.set(sz,1,sz); mixColor(m,'#b86b16','#1b1640',u); }));
    const dr=new THREE.Group(); K.g.add(dr); add(dr,cyl(.12,.04,.9),glassMat(),0,.45,0); add(dr,cyl(.08,.03,.5),liquidMat('#a85d10',.9),0,.3,0); add(dr,ball(.22),std('#c92a2a'),0,1.02,0);
    const drop=add(K.g,ball(.08),liquidMat('#a85d10',.95),0,0,0);
    K.ticks.push(p=>{ dr.position.set(-.45,1.7,0); const u=p/.2; drop.visible=u<1; drop.position.set(-.45,1.65-u*.9,0); });
    return {c:[-.45,.5,0], r:[.9,.3,.9]};
  },
  pan(K){
    K.burner(0,0,1);
    add(K.g,cyl(1.6,1.45,1.3,true),metal('#9aa5b3',{side:THREE.DoubleSide,transparent:true,opacity:.28,depthWrite:false}),0,2.25,0).renderOrder=4;
    add(K.g,cyl(1.45,1.45,.06),metal('#8a94a2'),0,1.62,0); add(K.g,torus(1.6,.06),metal('#66707d'),0,2.9,0,Math.PI/2); add(K.g,box(1.4,.14,.22),std('#2b2f36'),2.25,2.75,0);
    const l=K.liquid({rb:1.42,rt:1.5,y:1.66,h:.8,from:'#f2a71b',to:'#f5ecd9',at:[.15,.9],op:.8});
    const spoon=new THREE.Group(); K.g.add(spoon); add(spoon,cyl(.07,.07,2.6),std('#b07f49'),0,1.1,0,0,0,.25); K.ticks.push((p,t)=>spoon.position.set(Math.cos(t*2)*.7,1.8,Math.sin(t*2)*.7));
    const q=rng(33), bars=[]; for(let i=0;i<5;i++) bars.push(add(K.g,box(.6,.28,.4),std(['#f5ecd9','#c8e6c9','#f8c8d8'][i%3],{roughness:.6}),-2.6+q()*.4,.16+Math.floor(i/2)*.3,.9-(i%2)*.6));
    K.ticks.push(p=>bars.forEach((b,i)=>b.visible=p>.6+i*.07));
    K.puffs(10,{y:2.9,h:1.4,r:.7,color:'#d5dde6',op:.45});
    return inRound(1.75,2.4,1.25);
  }
};

function lights(sc){
  sc.environment = ENV;
  sc.add(new THREE.HemisphereLight(0xffffff, 0x7d879c, .7));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(4,8,6); sc.add(d);
}
const freeGroup = g => g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });

export function buildScene(r){
  const g = new THREE.Group(), ticks = [];
  const K = makeKit(g,ticks), inside = S[r.scene.v](K, r.scene, r);
  return {g, ticks, inside, need:K.need, tick:(p,t) => ticks.forEach(f => f(p,t))};
}

// soft round bench shadow
function bench(sc){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8,6), new THREE.MeshBasicMaterial({map:dotTex(), color:'#6b7a92', transparent:true, opacity:.3, depthWrite:false}));
  m.rotation.x = -Math.PI/2; m.position.y = -.01; sc.add(m);
}

// ---------- molecules ----------
const BALL = {};
const atomGeo = e => BALL[e] || (BALL[e] = new THREE.SphereGeometry(EL[e][1], 22, 16));
const atomMat = e => std(EL[e][0], {roughness:.24, envMapIntensity:.95});
const STICK = new THREE.CylinderGeometry(.085,.085,1,10);
STICK.userData.keep = 1;
function stick(mat){ return new THREE.Mesh(STICK, mat); }
function setStick(m, a, b, off){
  const d = b.clone().sub(a), len = d.length()||.001; d.normalize();
  const side = V(0,0,1).cross(d); if (side.lengthSq()<.01) side.set(1,0,0); side.normalize().multiplyScalar(off);
  m.position.copy(a).add(b).multiplyScalar(.5).add(side);
  m.quaternion.setFromUnitVectors(V(0,1,0), d); m.scale.y = len;
}
const offsets = o => o===1 ? [0] : o===2 ? [-.13,.13] : [-.2,0,.2];

export function molecule(key){
  const model = SP[key][1], g = new THREE.Group(), mats = {};
  const pos = model.atoms.map(([e,x,y,z]) => V(x,y,z));
  model.atoms.forEach(([e],i) => { const m = new THREE.Mesh(atomGeo(e), mats[e] || (mats[e] = atomMat(e))); m.position.copy(pos[i]); g.add(m); });
  const bm = std('#b8c0cc', {roughness:.35, metalness:.4});
  model.bonds.forEach(([i,j,o]) => offsets(o).forEach(off => { const s = stick(bm); setStick(s,pos[i],pos[j],off); if(o>1) s.scale.x=s.scale.z=.7; g.add(s); }));
  return g;
}

// ---------- shared view ----------
function base(host){
  const r = renderer(), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34,1,.1,400); lights(sc);
  host.prepend(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.enablePan = false;
  const tags = document.createElement('div'); tags.className = 'tags'; host.append(tags);
  let raf=0, w=0, h=0, last=performance.now();
  const size = () => { const W=host.clientWidth, H=host.clientHeight; if (W&&H&&(W!==w||H!==h)){ w=W; h=H; r.setSize(W,H,false); cam.aspect=W/H; cam.updateProjectionMatrix(); return true; } return false; };
  const place = (el,v) => { const p = v.clone().project(cam); const x=(p.x+1)/2*w, y=(1-p.y)/2*h; el.style.transform = `translate(-50%,-50%) translate(${clamp(x,24,w-24)}px,${clamp(y,12,h-12)}px)`; };
  const loop = (fn,onSize) => { const f = now => { raf=requestAnimationFrame(f); const dt=clamp((now-last)/1000,0,.05); last=now; if (document.hidden) return; if (size()) onSize?.(); fn(dt); ctl.update(); r.render(sc,cam); }; raf=requestAnimationFrame(f); };
  const stop = () => { cancelAnimationFrame(raf); ctl.dispose(); sc.traverse(o => { if (o.geometry && !o.geometry.userData.keep && !Object.values(BALL).includes(o.geometry)) o.geometry.dispose(); o.material?.dispose?.(); }); r.domElement.remove(); tags.remove(); };
  return {sc,cam,ctl,tags,loop,stop,place,size,aspect:()=>cam.aspect,el:r.domElement};
}
const fitDist = (cam, halfW, halfH) => { const t = Math.tan(cam.fov*Math.PI/360); return Math.max(halfH/t, halfW/(t*cam.aspect)); };

// ---------- experiment and x-ray ----------
export function experiment(host, r, st, onTick){
  const b = base(host), S3 = buildScene(r); bench(b.sc); b.sc.add(S3.g);
  S3.g.updateMatrixWorld(true);
  S3.tick(.6, 1);
  const bb = new THREE.Box3();
  S3.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) bb.expandByObject(o); });
  S3.need.forEach(p => bb.expandByPoint(V(...p)));
  const mid = bb.getCenter(V()), sz = bb.getSize(V());
  // ghost copies of the glassware and tools for x-ray
  const solids = []; S3.g.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.material) solids.push(o); });
  const saved = solids.map(o => [o.material.opacity, o.material.transparent, o.material.depthWrite]);
  let xray = false;
  function setXray(on){
    xray = on;
    solids.forEach((o,i) => { const m=o.material, [op,tr,dw] = saved[i];
      m.transparent = on ? true : tr; m.opacity = on ? Math.min(op,.09) : op; m.depthWrite = on ? false : dw; m.needsUpdate = true; o.visible = !(on && o.isInstancedMesh); });
    parts.visible = on; frame();
  }
  // particle soup
  const parts = new THREE.Group(); b.sc.add(parts);
  const I = S3.inside, q = rng(101);
  const perSet = r.left.reduce((s,[n])=>s+n,0) + r.right.reduce((s,[n])=>s+n,0);
  const nSets = clamp(Math.floor(64/perSet), 1, 9);
  const vol = Math.cbrt(I.r[0]*I.r[1]*I.r[2]);
  const scale = clamp(vol*.16, .085, .17);
  const spot = (state) => { const a=q()*6.283, d=Math.sqrt(q()), u=q();
    let y = (u*2-1);
    if (state==='s') y = -1 + u*.45; else if (state==='g') y = .35 + u*.65;
    return V(I.c[0]+Math.cos(a)*d*I.r[0], I.c[1]+y*I.r[1], I.c[2]+Math.sin(a)*d*I.r[2]); };
  const sets = [];
  for (let i=0;i<nSets;i++){
    const when = .08 + .84*(i+.5)/nSets, meet = spot('aq');
    const make = (list, isProd) => list.flatMap(([n,k,state]) => Array.from({length:n}, () => {
      const m = molecule(k); m.scale.setScalar(scale*(SP[k][1].atoms.length>12?.6:1)); parts.add(m);
      return {m, home:spot(state), state, ph:q()*9, spin:V(q()-.5,q()-.5,q()-.5), isProd}; }));
    const flash = sprite(r.exo<0?'#3da5ff':'#ff9d1f', scale*9, 0); flash.position.copy(meet); parts.add(flash);
    sets.push({when, meet, flash, mols:[...make(r.left,false), ...make(r.right,true)]});
  }
  // energy dots: out for heat given off, in for heat taken in
  const heat = []; if (r.exo) for (let i=0;i<26;i++){ const s=sprite(r.exo>0?'#ff8a00':'#2f8fff', scale*.9, 0); parts.add(s); heat.push([s,q()*6.283,q()*2-1,q()]); }
  const tmp = V();
  function particles(p,t){
    sets.forEach(S4 => {
      const near = ease((p-(S4.when-.09))/.09), after = ease((p-S4.when)/.14), done = p>=S4.when;
      S4.flash.material.opacity = Math.max(0, 1-Math.abs(p-S4.when)/.03)*.9;
      S4.mols.forEach(o => {
        o.m.visible = o.isProd ? done : !done;
        if (!o.m.visible) return;
        tmp.copy(o.isProd ? S4.meet : o.home).lerp(o.isProd ? o.home : S4.meet, o.isProd ? after : near);
        tmp.x += Math.sin(t*1.7+o.ph)*scale*.5; tmp.y += Math.sin(t*2.1+o.ph*2)*scale*.5; tmp.z += Math.cos(t*1.3+o.ph)*scale*.5;
        if (o.isProd && o.state==='g' && after>=1) tmp.y += ((t*.25+o.ph)%1)*I.r[1]*.5;
        o.m.position.copy(tmp);
        o.m.rotation.x += o.spin.x*.03; o.m.rotation.y += o.spin.y*.03;
      });
    });
    const active = p>.06 && p<.96;
    heat.forEach(([s,a,y,ph]) => { const u=(t*.35+ph)%1, d = r.exo>0 ? .5+u*1.3 : 1.8-u*1.3;
      s.position.set(I.c[0]+Math.cos(a)*d*I.r[0], I.c[1]+y*I.r[1]*d, I.c[2]+Math.sin(a)*d*I.r[2]); s.material.opacity = active ? (r.exo>0?1-u:u)*.8 : 0; });
  }
  const dir = V(1.6,1.9,8).normalize();
  function frame(){
    b.size();
    const c = xray ? V(...I.c) : mid;
    const hw = xray ? Math.max(I.r[0],I.r[2])*1.35 : Math.max(sz.x,sz.z)*.54, hh = xray ? I.r[1]*1.55 : sz.y*.62;
    const d = fitDist(b.cam, hw, hh);
    b.ctl.target.copy(c); b.cam.position.copy(c).addScaledVector(dir, d); b.ctl.minDistance = d*.35; b.ctl.maxDistance = d*2.2;
  }
  parts.visible = false;
  let t = 0;
  b.loop(dt => {
    t += dt;
    if (st.play){ st.p += dt*st.speed/(st.secs||9); if (st.p>=1){ st.p=1; st.play=false; } }
    S3.tick(st.p, t); if (xray){ solids.forEach(o => { if (o.isInstancedMesh) o.visible=false; }); particles(st.p,t); }
    onTick?.(st.p);
  }, frame);
  frame(); setXray(!!st.xray);
  return {setXray, reset:frame, stop:b.stop};
}

// ---------- atom view ----------
export function atoms(host, r, st, onTick, lang){
  const b = base(host), {sc,cam,ctl} = b;
  const expand = list => list.flatMap(([n,k]) => Array.from({length:n}, () => k));
  const L = expand(r.left), Rr = expand(r.right);
  const radius = k => Math.max(.7, ...SP[k][1].atoms.map(([e,x,y,z]) => Math.hypot(x,y,z)+EL[e][1]));
  function layout(list){
    const aspect = b.aspect()||1;
    const rad = list.map(radius), cell = Math.max(...rad)*2+.45;
    const cols = clamp(Math.round(Math.sqrt(list.length*aspect)), 1, list.length);
    // pack in rows, each molecule taking its own width
    const rows = []; for (let i=0;i<list.length;i+=cols) rows.push(list.slice(i,i+cols).map((k,j)=>i+j));
    const rowH = rows.map(row => Math.max(...row.map(i=>rad[i]*2))+.6), H = rowH.reduce((a,x)=>a+x,0);
    const out = []; let y = H/2, W = 0;
    rows.forEach((row,ri) => { const w = row.reduce((s,i)=>s+rad[i]*2+.5,0); W = Math.max(W,w); let x=-w/2; y -= rowH[ri]/2;
      row.forEach(i => { x += rad[i]+.25; out[i] = V(x,y,0); x += rad[i]+.25; }); y -= rowH[ri]/2; });
    return {at:out, W, H, rad};
  }
  b.size();
  const A = layout(L), B = layout(Rr);
  const collect = (list, lay) => { const at=[], bonds=[]; list.forEach((k,mi) => { const M=SP[k][1], n=at.length;
      M.atoms.forEach(([e,x,y,z,q]) => at.push({e,q,mi,p:V(x,y,z).add(lay.at[mi])})); M.bonds.forEach(([i,j,o]) => bonds.push([i+n,j+n,o,mi])); }); return {at,bonds}; };
  const before = collect(L,A), after = collect(Rr,B);
  // Pair every starting atom with a final atom of the same element: same charge first, then nearest.
  const to = [], taken = new Set(), pairs = [];
  before.at.forEach((a,i) => after.at.forEach((c,j) => { if (a.e===c.e) pairs.push([Math.abs(a.q-c.q)*1000 + a.p.distanceTo(c.p), i, j]); }));
  pairs.sort((x,y)=>x[0]-y[0]).forEach(([,i,j]) => { if (to[i]===undefined && !taken.has(j)){ to[i]=j; taken.add(j); } });
  const back = []; to.forEach((j,i) => back[j]=i);
  const q = rng(77);
  const balls = before.at.map(a => { const m = new THREE.Mesh(atomGeo(a.e), atomMat(a.e)); sc.add(m); return m; });
  const via = before.at.map((a,i) => { const c = after.at[to[i]].p; return a.p.clone().add(c).multiplyScalar(.5).multiplyScalar(.75).add(V((q()-.5)*2.2,(q()-.5)*2.2,(q()-.5)*2.6)); });
  const mkBonds = list => list.map(([i,j,o]) => { const m = std('#aeb7c4',{roughness:.3,metalness:.45,transparent:true}); const s = offsets(o).map(off => { const k=stick(m); if(o>1) k.scale.x=k.scale.z=.7; sc.add(k); return [k,off]; }); return {i,j,m,s}; });
  const bl = mkBonds(before.bonds), br = mkBonds(after.bonds);
  const tag = (cls,text) => { const el=document.createElement('div'); el.className=cls; el.textContent=text; b.tags.append(el); return el; };
  const sub = f => { const [base,q] = f.split('^');
    const t = base.replace(/([A-Za-z\)])(\d+)(?![+]$)/g, (m,a,n) => a+[...n].map(d=>'₀₁₂₃₄₅₆₇₈₉'[d]).join(''));
    return q ? t+[...q].map(c => ({'2':'²','3':'³','4':'⁴','+':'⁺','-':'⁻'})[c]||c).join('') : t.replace(/2\+$/,'²⁺').replace(/\+$/,'⁺').replace(/-$/,'⁻'); };
  // with many molecules, name only the first of each kind
  const names = list => list.map((k,i) => { const el = tag('mlab', sub(SP[k][0])); el.off = list.length>10 && list.indexOf(k)!==i; return el; });
  const labL = names(L), labR = names(Rr);
  const chargeTxt = v => v===0?'':(Math.abs(v)>1?Math.abs(v):'')+(v>0?'+':'−');
  const qtags = before.at.map((a,i) => (a.q || after.at[to[i]].q) ? tag('qlab','') : null);
  // electrons: from atoms that become more positive to atoms that become more negative
  const give=[], get=[];
  before.at.forEach((a,i) => { const d = after.at[to[i]].q - a.q; for (let k=0;k<d;k++) give.push(i); for (let k=0;k<-d;k++) get.push(i); });
  const nE = Math.min(give.length, get.length);
  const electrons = Array.from({length:nE}, (_,k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13,12,10), new THREE.MeshBasicMaterial({color:'#ffb300',toneMapped:false})); const halo = sprite('#ffd54a',.55,.8); m.add(halo); sc.add(m); return m; });
  const P = before.at.map(() => V());
  function update(p,t){
    const approach = ease((p-.04)/.2), move = ease((p-.34)/.42), part = ease((p-.8)/.18);
    before.at.forEach((a,i) => {
      const c = after.at[to[i]];
      const s = a.p.clone().multiplyScalar(1-.3*approach), e = c.p.clone().multiplyScalar(.7+.3*part);
      const v = via[i];
      P[i].set(0,0,0).addScaledVector(s,(1-move)**2).addScaledVector(v,2*(1-move)*move).addScaledVector(e,move**2);
      const shake = (p>.2&&p<.5 ? .07 : .015);
      balls[i].position.copy(P[i]).add(V(Math.sin(t*21+i)*shake, Math.cos(t*17+i*2)*shake, 0));
      const el = qtags[i]; if (el){ const txt = chargeTxt(p<.55?a.q:c.q); el.textContent = txt; el.hidden = !txt; if (txt) b.place(el, balls[i].position.clone().add(V(EL[a.e][1]*.8,EL[a.e][1]*.8,0))); }
    });
    const oa = 1-ease((p-.28)/.16), ob = ease((p-.68)/.16);
    bl.forEach(x => { x.m.opacity=oa; x.s.forEach(([k,off]) => { k.visible=oa>.02; setStick(k,balls[x.i].position,balls[x.j].position,off); }); });
    br.forEach(x => { const i=back[x.i], j=back[x.j]; x.m.opacity=ob; x.s.forEach(([k,off]) => { k.visible=ob>.02; setStick(k,balls[i].position,balls[j].position,off); }); });
    electrons.forEach((m,k) => { const u = ease((p-.4-k*.012)/.2); m.visible = u>0 && u<1;
      m.position.copy(balls[give[k]].position).lerp(balls[get[k]].position, u); m.position.y += Math.sin(u*Math.PI)*1.2; m.position.z += Math.sin(u*Math.PI)*.8; });
    const low = (lay,i,k) => lay.at[i].clone().multiplyScalar(k).add(V(0,-lay.rad[i]-.1,0));
    labL.forEach((el,i) => { el.hidden = el.off || p>.2; if (!el.hidden) b.place(el, low(A,i,1-.3*approach)); });
    labR.forEach((el,i) => { el.hidden = el.off || p<.86; if (!el.hidden) b.place(el, low(B,i,.7+.3*part)); });
  }
  const frame = () => { b.size(); const d = fitDist(cam, Math.max(A.W,B.W)/2*.92+.2, Math.max(A.H,B.H)/2+.2)+1; ctl.target.set(0,0,0); cam.position.set(d*.06,d*.08,d); ctl.minDistance=d*.25; ctl.maxDistance=d*2.4; };
  let t=0;
  b.loop(dt => { t+=dt; if (st.play){ st.p += dt*st.speed/(st.secs||10); if (st.p>=1){ st.p=1; st.play=false; } } update(st.p,t); onTick?.(st.p); }, frame);
  frame();
  return {reset:frame, stop:b.stop, electrons:nE, count:before.at.length, paired:taken.size};
}

// ---------- small still pictures for the cards ----------
let T = null;
export function thumb(r){
  if (!T){ const gl = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); gl.setSize(280,230,false); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = .92;
    const pm = new THREE.PMREMGenerator(gl); const env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); T = {gl, env, cam:new THREE.PerspectiveCamera(32,280/230,.1,100)}; }
  const sc = new THREE.Scene(); sc.environment = T.env; sc.add(new THREE.HemisphereLight(0xffffff,0x9aa3b5,.9)); const d=new THREE.DirectionalLight(0xffffff,1.5); d.position.set(4,8,6); sc.add(d);
  const S3 = buildScene(r); sc.add(S3.g); S3.tick(r.scene.thumbAt ?? .66, .9);
  const bb = new THREE.Box3(); S3.g.updateMatrixWorld(true);
  S3.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) bb.expandByObject(o); });
  const mid = bb.getCenter(V()), sz = bb.getSize(V());
  const dist = fitDist(T.cam, Math.max(sz.x,sz.z)*.46, sz.y*.55);
  T.cam.position.copy(mid).addScaledVector(V(1.6,1.9,8).normalize(), dist); T.cam.lookAt(mid);
  T.gl.render(sc,T.cam); const url = T.gl.domElement.toDataURL('image/webp', .85); freeGroup(S3.g); return url;
}
