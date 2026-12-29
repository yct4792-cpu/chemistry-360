// Ball-and-stick models. [element, x, y, z, charge]; bonds [i, j, order].
// Ionic compounds are drawn as separate ions (no stick), which is how they behave in water.
export const EL = {
  H:['#f4f6f8',.26,'Hydrogen','氢'], C:['#3d434b',.42,'Carbon','碳'], N:['#2f62d9',.4,'Nitrogen','氮'],
  O:['#e2342b',.4,'Oxygen','氧'], S:['#f2c314',.48,'Sulfur','硫'], Cl:['#2fbf4a',.47,'Chlorine','氯'],
  Na:['#9a5ce0',.44,'Sodium','钠'], Mg:['#7fd14f',.5,'Magnesium','镁'], Al:['#b9a6a8',.5,'Aluminium','铝'],
  K:['#7a3fc8',.55,'Potassium','钾'], Ca:['#49b86b',.56,'Calcium','钙'], Fe:['#c4622d',.52,'Iron','铁'],
  Cu:['#d0802f',.52,'Copper','铜'], Zn:['#7d80b0',.52,'Zinc','锌'], Ag:['#c3c9d3',.56,'Silver','银'],
  I:['#7b1fa2',.58,'Iodine','碘'], Ba:['#1f8f5f',.62,'Barium','钡'], Pb:['#565c66',.62,'Lead','铅'],
  R:['#d9a45b',.55,'Long carbon chain (short form)','长碳链（简写）'], In:['#d6338a',.7,'Colour molecule (short form)','色素分子（简写）'],
  St:['#e9dcae',.9,'Starch coil (short form)','淀粉螺旋（简写）']
};

const a = (e,x=0,y=0,z=0,q=0) => [e,x,y,z,q];
const mono = (e,q=0) => ({atoms:[a(e,0,0,0,q)], bonds:[]});
const dia = (e1,e2,o=1,d=.85) => ({atoms:[a(e1,-d/2),a(e2,d/2)], bonds:[[0,1,o]]});
// Join fragments (ions, or units of a solid) side by side with offsets.
function join(...parts){
  const atoms=[], bonds=[];
  for (const [m,x=0,y=0,z=0] of parts){
    const n=atoms.length;
    m.atoms.forEach(([e,ax,ay,az,q])=>atoms.push([e,ax+x,ay+y,az+z,q]));
    m.bonds.forEach(([i,j,o])=>bonds.push([i+n,j+n,o]));
  }
  return {atoms,bonds};
}
const water = {atoms:[a('O',0,.12),a('H',-.72,-.44),a('H',.72,-.44)], bonds:[[0,1,1],[0,2,1]]};
const co2 = {atoms:[a('C'),a('O',-1.02),a('O',1.02)], bonds:[[0,1,2],[0,2,2]]};
const tet = [[.63,.63,.63],[-.63,-.63,.63],[-.63,.63,-.63],[.63,-.63,-.63]];
const ch4 = {atoms:[a('C'),...tet.map(p=>a('H',...p))], bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]]};
const oh = {atoms:[a('O',0,0,0,-1),a('H',.68,.2)], bonds:[[0,1,1]]};
const no3 = {atoms:[a('N'),a('O',0,.95),a('O',.82,-.48),a('O',-.82,-.48,0,-1)], bonds:[[0,1,2],[0,2,1],[0,3,1]]};
const so4 = {atoms:[a('S'),a('O',.7,.7,.7),a('O',-.7,-.7,.7),a('O',-.7,.7,-.7,-1),a('O',.7,-.7,-.7,-1)], bonds:[[0,1,2],[0,2,2],[0,3,1],[0,4,1]]};
const co3 = {atoms:[a('C'),a('O',0,1),a('O',.87,-.5,0,-1),a('O',-.87,-.5,0,-1)], bonds:[[0,1,2],[0,2,1],[0,3,1]]};
const hco3 = {atoms:[a('C'),a('O',0,1),a('O',.87,-.5,0,-1),a('O',-.87,-.5),a('H',-1.55,-.15)], bonds:[[0,1,2],[0,2,1],[0,3,1],[3,4,1]]};
const acetate = {atoms:[a('C',-.6),a('H',-1,.6,.4),a('H',-1,-.6,.3),a('H',-1,0,-.7),a('C',.45),a('O',.95,.85),a('O',.95,-.85,0,-1)],
  bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1],[4,5,2],[4,6,1]]};
const acetic = join([{atoms:acetate.atoms.map((x,i)=>i===6?['O',x[1],x[2],x[3],0]:x), bonds:acetate.bonds}],[mono('H'),1.65,-.95]);
acetic.bonds.push([6,7,1]);
const h2o2 = {atoms:[a('O',-.44),a('O',.44),a('H',-.75,.6,.2),a('H',.75,-.6,.2)], bonds:[[0,1,1],[0,2,1],[1,3,1]]};
const nh3 = {atoms:[a('N',0,.2),a('H',-.75,-.3,.35),a('H',.75,-.3,.35),a('H',0,-.3,-.82)], bonds:[[0,1,1],[0,2,1],[0,3,1]]};
const ethanol = {atoms:[a('C',-.8),a('C',.2,.35),a('O',1.05,-.35),a('H',-1.5,.65,.2),a('H',-.95,-.6,.7),a('H',-.95,-.6,-.7),a('H',.3,1,.7),a('H',.3,1,-.7),a('H',1.75,.05)],
  bonds:[[0,1,1],[1,2,1],[0,3,1],[0,4,1],[0,5,1],[1,6,1],[1,7,1],[2,8,1]]};
const ethene = {atoms:[a('C',-.5),a('C',.5),a('H',-1,.75),a('H',-1,-.75),a('H',1,.75),a('H',1,-.75)], bonds:[[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]]};
function polymer(n){ // a short piece of a polyethylene chain
  const atoms=[], bonds=[];
  for (let i=0;i<n*2;i++){
    const x=(i-n+.5)*.72, y=i%2?.3:-.3, up=i%2?1:-1, c=atoms.length;
    atoms.push(a('C',x,y), a('H',x,y+up*.55,.55), a('H',x,y+up*.55,-.55));
    bonds.push([c,c+1,1],[c,c+2,1]);
    if (i) bonds.push([c-3,c,1]);
  }
  return {atoms,bonds};
}
function glucose(){ // ring form: five carbons and one oxygen in the ring, one CH2OH outside
  const atoms=[], bonds=[], add=(e,x,y,z)=>atoms.push(a(e,x,y,z))-1;
  const ring=[]; for (let i=0;i<6;i++){ const t=i*Math.PI/3; ring.push(add(i===0?'O':'C',Math.cos(t)*1.2,(i%2?.25:-.25),Math.sin(t)*1.2)); }
  for (let i=0;i<6;i++) bonds.push([ring[i],ring[(i+1)%6],1]);
  for (let i=1;i<6;i++){
    const t=i*Math.PI/3, cx=Math.cos(t), sz=Math.sin(t), y=atoms[ring[i]][2], s=i%2?1:-1;
    const h=add('H',cx*1.35,y-s*.75,sz*1.35); bonds.push([ring[i],h,1]);
    if (i<5){ const o=add('O',cx*2,y+s*.25,sz*2), oh_=add('H',cx*2.45,y+s*.7,sz*2.45); bonds.push([ring[i],o,1],[o,oh_,1]); }
    else { const c=add('C',cx*2.05,y+s*.35,sz*2.05), h1=add('H',cx*2.1,y+s*1.05,sz*2.1), h2=add('H',cx*1.9+.55,y+s*.2,sz*2.2),
      o=add('O',cx*2.9,y,sz*2.7), hh=add('H',cx*3.4,y+s*.45,sz*3); bonds.push([ring[i],c,1],[c,h1,1],[c,h2,1],[c,o,1],[o,hh,1]); }
  }
  return {atoms,bonds};
}
// Ester of glycerol with three fatty chains (chains drawn as one bead "R").
function fat(){
  const atoms=[], bonds=[], add=(e,x,y,z=0)=>atoms.push(a(e,x,y,z))-1;
  const cs=[];
  [-1.5,0,1.5].forEach((y,i)=>{
    const c=add('C',-1.6,y); cs.push(c);
    const hs=i===1?1:2; for (let k=0;k<hs;k++) bonds.push([c,add('H',-2.3,y+(k?-.35:.35),k?-.45:.45),1]);
    const o=add('O',-.7,y), cc=add('C',.25,y), od=add('O',.25,y+.8), r=add('R',1.35,y);
    bonds.push([c,o,1],[o,cc,1],[cc,od,2],[cc,r,1]);
  });
  bonds.push([cs[0],cs[1],1],[cs[1],cs[2],1]);
  return {atoms,bonds};
}
function glycerol(){
  const atoms=[], bonds=[], add=(e,x,y,z=0)=>atoms.push(a(e,x,y,z))-1;
  const cs=[];
  [-1.3,0,1.3].forEach((y,i)=>{
    const c=add('C',0,y); cs.push(c);
    const hs=i===1?1:2; for (let k=0;k<hs;k++) bonds.push([c,add('H',-.7,y+(k?-.35:.35),k?-.45:.45),1]);
    const o=add('O',.9,y), h=add('H',1.55,y+.3); bonds.push([c,o,1],[o,h,1]);
  });
  bonds.push([cs[0],cs[1],1],[cs[1],cs[2],1]);
  return {atoms,bonds};
}
const soap = {atoms:[a('Na',-1.7,0,0,1),a('O',-.8,0,0,-1),a('C'),a('O',0,.85),a('R',1.1)], bonds:[[1,2,1],[2,3,2],[2,4,1]]};

// key: [formula as written, model, English name, Chinese name]
const ion = (f,m,en,zh) => [f,m,en,zh];
export const SP = {
  H2:['H2',dia('H','H',1,.62),'hydrogen gas','氢气'],
  O2:['O2',dia('O','O',2,.82),'oxygen gas','氧气'],
  N2:['N2',dia('N','N',3,.78),'nitrogen gas','氮气'],
  O3:['O3',{atoms:[a('O',0,.25),a('O',-.85,-.3),a('O',.85,-.3)],bonds:[[0,1,2],[0,2,1]]},'ozone','臭氧'],
  H2O:['H2O',water,'water','水'],
  H2O2:['H2O2',h2o2,'hydrogen peroxide','过氧化氢'],
  CO2:['CO2',co2,'carbon dioxide','二氧化碳'],
  CO:['CO',dia('C','O',3,.8),'carbon monoxide','一氧化碳'],
  NO:['NO',dia('N','O',2,.82),'nitrogen monoxide','一氧化氮'],
  NH3:['NH3',nh3,'ammonia','氨'],
  SO2:['SO2',{atoms:[a('S',0,.25),a('O',-.9,-.3),a('O',.9,-.3)],bonds:[[0,1,2],[0,2,2]]},'sulfur dioxide','二氧化硫'],
  SO3:['SO3',{atoms:[a('S'),a('O',0,1.05),a('O',.9,-.52),a('O',-.9,-.52)],bonds:[[0,1,2],[0,2,2],[0,3,2]]},'sulfur trioxide','三氧化硫'],
  H2CO3:['H2CO3',{atoms:[a('C'),a('O',0,1),a('O',.87,-.5),a('O',-.87,-.5),a('H',1.55,-.15),a('H',-1.55,-.15)],bonds:[[0,1,2],[0,2,1],[0,3,1],[2,4,1],[3,5,1]]},'carbonic acid','碳酸'],
  CH4:['CH4',ch4,'methane','甲烷'],
  C2H4:['C2H4',ethene,'ethene','乙烯'],
  PE:['(C2H4)4',polymer(4),'polyethylene (short piece)','聚乙烯（一小段）'],
  C2H5OH:['C2H5OH',ethanol,'ethanol','乙醇'],
  C6H12O6:['C6H12O6',glucose(),'glucose (sugar)','葡萄糖'],
  CH3COOH:['CH3COOH',acetic,'acetic acid','醋酸'],
  HCl:ion('HCl',join([mono('H',1),-.55],[mono('Cl',-1),.55]),'hydrochloric acid','盐酸'),
  NaOH:ion('NaOH',join([mono('Na',1),-.75],[oh,.35]),'sodium hydroxide','氢氧化钠'),
  NaCl:ion('NaCl',join([mono('Na',1),-.55],[mono('Cl',-1),.55]),'sodium chloride (salt)','氯化钠（食盐）'),
  NaHCO3:ion('NaHCO3',join([mono('Na',1),-1.9],[hco3,.2]),'sodium hydrogencarbonate (baking soda)','碳酸氢钠（小苏打）'),
  CH3COONa:ion('CH3COONa',join([mono('Na',1),2],[acetate]),'sodium acetate','醋酸钠'),
  Na2CO3:ion('Na2CO3',join([mono('Na',1),-1.6],[co3],[mono('Na',1),1.6]),'sodium carbonate','碳酸钠'),
  AgNO3:ion('AgNO3',join([mono('Ag',1),-1.6],[no3,.2]),'silver nitrate','硝酸银'),
  AgCl:ion('AgCl',join([mono('Ag',1),-.55],[mono('Cl',-1),.55]),'silver chloride','氯化银'),
  NaNO3:ion('NaNO3',join([mono('Na',1),-1.6],[no3,.2]),'sodium nitrate','硝酸钠'),
  'Pb(NO3)2':ion('Pb(NO3)2',join([no3,-1.7],[mono('Pb',2)],[no3,1.7]),'lead nitrate','硝酸铅'),
  KI:ion('KI',join([mono('K',1),-.6],[mono('I',-1),.6]),'potassium iodide','碘化钾'),
  PbI2:ion('PbI2',join([mono('I',-1),-1.15],[mono('Pb',2)],[mono('I',-1),1.15]),'lead iodide','碘化铅'),
  KNO3:ion('KNO3',join([mono('K',1),-1.7],[no3,.2]),'potassium nitrate','硝酸钾'),
  CuSO4:ion('CuSO4',join([mono('Cu',2),-1.6],[so4,.2]),'copper sulfate','硫酸铜'),
  'Cu(OH)2':ion('Cu(OH)2',join([oh,-1.8],[mono('Cu',2)],[oh,1.2]),'copper hydroxide','氢氧化铜'),
  Na2SO4:ion('Na2SO4',join([mono('Na',1),-1.6],[so4],[mono('Na',1),1.6]),'sodium sulfate','硫酸钠'),
  ZnSO4:ion('ZnSO4',join([mono('Zn',2),-1.6],[so4,.2]),'zinc sulfate','硫酸锌'),
  BaCl2:ion('BaCl2',join([mono('Cl',-1),-1.2],[mono('Ba',2)],[mono('Cl',-1),1.2]),'barium chloride','氯化钡'),
  BaSO4:ion('BaSO4',join([mono('Ba',2),-1.7],[so4,.2]),'barium sulfate','硫酸钡'),
  'Cu(NO3)2':ion('Cu(NO3)2',join([no3,-1.7],[mono('Cu',2)],[no3,1.7]),'copper nitrate','硝酸铜'),
  MgCl2:ion('MgCl2',join([mono('Cl',-1),-1.1],[mono('Mg',2)],[mono('Cl',-1),1.1]),'magnesium chloride','氯化镁'),
  CaCl2:ion('CaCl2',join([mono('Cl',-1),-1.15],[mono('Ca',2)],[mono('Cl',-1),1.15]),'calcium chloride','氯化钙'),
  'Ca(OH)2':ion('Ca(OH)2',join([oh,-1.8],[mono('Ca',2)],[oh,1.2]),'calcium hydroxide (limewater)','氢氧化钙（石灰水）'),
  'Mg(OH)2':ion('Mg(OH)2',join([oh,-1.8],[mono('Mg',2)],[oh,1.2]),'magnesium hydroxide','氢氧化镁'),
  CaCO3:ion('CaCO3',join([mono('Ca',2),-1.5],[co3,.2]),'calcium carbonate (chalk, limestone)','碳酸钙（粉笔、石灰石）'),
  CuCO3:ion('CuCO3',join([mono('Cu',2),-1.5],[co3,.2]),'copper carbonate','碳酸铜'),
  'Ca(HCO3)2':ion('Ca(HCO3)2',join([hco3,-2],[mono('Ca',2)],[hco3,2]),'calcium hydrogencarbonate','碳酸氢钙'),
  CaO:ion('CaO',join([mono('Ca',2),-.5],[mono('O',-2),.45]),'calcium oxide (quicklime)','氧化钙（生石灰）'),
  MgO:ion('MgO',join([mono('Mg',2),-.45],[mono('O',-2),.45]),'magnesium oxide','氧化镁'),
  CuO:ion('CuO',join([mono('Cu',2),-.5],[mono('O',-2),.45]),'copper oxide','氧化铜'),
  'CuSO4·5H2O':ion('CuSO4·5H2O',join([mono('Cu',2),-.9],[so4,.9],[water,-1.9,1.2],[water,-1.9,-1.2],[water,-.4,1.8],[water,-.4,-1.8],[water,2.4,0]),'blue copper sulfate crystals','蓝色硫酸铜晶体'),
  Fe2O3:ion('Fe2O3',join([mono('O',-2),-1.6],[mono('Fe',3),-.8],[mono('O',-2),0],[mono('Fe',3),.8],[mono('O',-2),1.6]),'iron oxide (rust, iron ore)','氧化铁（铁锈、铁矿）'),
  Al2O3:ion('Al2O3',join([mono('O',-2),-1.6],[mono('Al',3),-.8],[mono('O',-2),0],[mono('Al',3),.8],[mono('O',-2),1.6]),'aluminium oxide','氧化铝'),
  Na:['Na',mono('Na'),'sodium metal','金属钠'], Mg:['Mg',mono('Mg'),'magnesium metal','金属镁'],
  Al:['Al',mono('Al'),'aluminium metal','金属铝'], Fe:['Fe',mono('Fe'),'iron','铁'],
  Cu:['Cu',mono('Cu'),'copper','铜'], Zn:['Zn',mono('Zn'),'zinc','锌'], Ag:['Ag',mono('Ag'),'silver','银'],
  'H+':['H+',mono('H',1),'hydrogen ion (from acid)','氢离子（来自酸）'],
  'Zn2+':['Zn2+',mono('Zn',2),'zinc ion','锌离子'],
  'Cu2+':['Cu2+',mono('Cu',2),'copper ion','铜离子'],
  'Ac-':['CH3COO-',acetate,'acetate ion','醋酸根离子'],
  HIn:['HIn',{atoms:[a('In',-.35),a('H',.65)],bonds:[[0,1,1]]},'cabbage colour (holding H)','紫甘蓝色素（带着H）'],
  'In-':['In-',{atoms:[a('In',0,0,0,-1)],bonds:[]},'cabbage colour (gave H away)','紫甘蓝色素（放出H后）'],
  Starch:['Starch',mono('St'),'starch','淀粉'],
  'I3-':['I3-',{atoms:[a('I',-1.05),a('I',0,0,0,-1),a('I',1.05)],bonds:[[0,1,1],[1,2,1]]},'iodine (as I3−)','碘（I3−形式）'],
  'Starch·I3-':['Starch·I3-',{atoms:[a('St'),a('I',-.95,.1,.7),a('I',0,.1,.9,-1),a('I',.95,.1,.7)],bonds:[[1,2,1],[2,3,1]]},'blue-black starch–iodine','蓝黑色的淀粉–碘'],
  Fat:['C3H5(OOCR)3',fat(),'fat or oil','油脂'],
  Glycerol:['C3H5(OH)3',glycerol(),'glycerol','甘油'],
  Soap:['RCOONa',soap,'soap','肥皂']
};
