// More substances. S(formula shown, SMILES, English, Chinese, key if different from the formula)
import {SP, EL} from './species.js';
import {fromSmiles} from './smiles.js';

Object.assign(EL, {
  Li:['#c77dff',.4,'Lithium','锂'], F:['#9ee493',.36,'Fluorine','氟'], Si:['#c8a86b',.5,'Silicon','硅'], P:['#ff8c1a',.48,'Phosphorus','磷'],
  Br:['#9b2d20',.52,'Bromine','溴'], Cr:['#6c8ebf',.52,'Chromium','铬'], Mn:['#b565a7',.52,'Manganese','锰'], Co:['#e9779a',.52,'Cobalt','钴'],
  Ni:['#4fbf9f',.52,'Nickel','镍'], Sn:['#8fa3ad',.56,'Tin','锡'], Ti:['#a9b4c2',.54,'Titanium','钛'], Hg:['#b9bdd0',.6,'Mercury','汞'],
  Hb:['#c2334d',.95,'Haemoglobin (short form)','血红蛋白（简写）']
});

function S(label, smiles, en, zh, key=label){ if(SP[key]) throw new Error('species twice: '+key); SP[key]=[label, fromSmiles(smiles), en, zh]; }

// elements
for(const [e,en,zh] of [['Li','lithium metal','金属锂'],['K','potassium metal','金属钾'],['Ca','calcium metal','金属钙'],['Pb','lead','铅'],['Sn','tin','锡'],['Ti','titanium','钛'],['Hg','mercury','汞'],['Si','silicon','硅']]) S(e,`[${e}]`,en,zh);
S('C','[C]','carbon (charcoal)','碳（木炭）'); S('S','[S]','sulfur','硫'); S('Cl','[Cl]','single chlorine atom','单个氯原子','Cl·');
S('P4','P12P3P1P23','white phosphorus','白磷');
S('Cl2','ClCl','chlorine gas','氯气'); S('Br2','BrBr','bromine','溴'); S('I2','II','iodine','碘');
// ions on their own
S('Ag^+','[Ag+]','silver ion','银离子'); S('OH^-','[OH-]','hydroxide ion','氢氧根离子'); S('Cu^2+','[Cu+2]','copper(II) ion','铜离子','Cu^2+');
S('Fe^2+','[Fe+2]','iron(II) ion','亚铁离子'); S('Fe^3+','[Fe+3]','iron(III) ion','铁离子'); S('Mn^2+','[Mn+2]','manganese ion','锰离子');
S('Ca^2+','[Ca+2]','calcium ion','钙离子'); S('MnO4^-','[O-][Mn](=O)(=O)=O','permanganate ion','高锰酸根'); S('HCO3^-','OC(=O)[O-]','hydrogencarbonate ion','碳酸氢根');
S('HPO4^2-','OP(=O)([O-])[O-]','hydrogenphosphate ion','磷酸氢根');
// oxides
S('ZnO','[Zn+2].[O-2]','zinc oxide','氧化锌'); S('Na2O','[Na+].[O-2].[Na+]','sodium oxide','氧化钠'); S('KO2','[K+].[O]-[O-]','potassium superoxide','超氧化钾');
S('Fe3O4','[O-2].[Fe+3].[O-2].[Fe+2].[O-2].[Fe+3].[O-2]','black iron oxide','四氧化三铁'); S('HgO','[Hg+2].[O-2]','mercury oxide','氧化汞');
S('P4O10','O=P12OP3(=O)OP(=O)(O1)OP(=O)(O2)O3','phosphorus(V) oxide','五氧化二磷'); S('MnO2','O=[Mn]=O','manganese dioxide','二氧化锰');
S('SiO2','O=[Si]=O','silica (sand)','二氧化硅（沙）'); S('SnO2','O=[Sn]=O','tin ore (tin oxide)','锡石（氧化锡）'); S('Cu2O','[Cu+].[O-2].[Cu+]','copper(I) oxide','氧化亚铜');
S('NO2','O=[N]=O','nitrogen dioxide','二氧化氮'); S('PbO2','O=[Pb]=O','lead dioxide','二氧化铅'); S('Mn2O3','O=[Mn]O[Mn]=O','manganese(III) oxide','三氧化二锰'); S('CoO2','O=[Co]=O','cobalt oxide','二氧化钴');
S('ClO','Cl[O]','chlorine monoxide','一氧化氯');
// acids
S('H2SO4','OS(=O)(=O)O','sulfuric acid','硫酸'); S('H2SO3','OS(=O)O','sulfurous acid','亚硫酸'); S('HNO3','O[N+](=O)[O-]','nitric acid','硝酸');
S('H3PO4','OP(=O)(O)O','phosphoric acid','磷酸'); S('HCOOH','OC=O','formic acid (ant sting)','甲酸（蚁酸）'); S('HI','I','hydrogen iodide','碘化氢');
S('C6H8O7','OC(=O)CC(O)(C(=O)O)CC(=O)O','citric acid','柠檬酸'); S('C4H6O6','OC(=O)C(O)C(O)C(=O)O','tartaric acid','酒石酸');
S('C6H8O6','OCC(O)C1OC(=O)C(O)=C1O','vitamin C','维生素C'); S('C6H6O6','OCC(O)C1OC(=O)C(=O)C1=O','oxidised vitamin C','氧化型维生素C');
S('C3H6O3','CC(O)C(=O)O','lactic acid','乳酸'); S('C6H12O7','OCC(O)C(O)C(O)C(O)C(=O)O','gluconic acid','葡萄糖酸');
// bases
S('KOH','[K+].[OH-]','potassium hydroxide','氢氧化钾'); S('LiOH','[Li+].[OH-]','lithium hydroxide','氢氧化锂');
S('Al(OH)3','[OH-].[Al+3].[OH-].[OH-]','aluminium hydroxide','氢氧化铝'); S('Fe(OH)3','[OH-].[Fe+3].[OH-].[OH-]','iron(III) hydroxide','氢氧化铁');
S('Fe(OH)2','[OH-].[Fe+2].[OH-]','iron(II) hydroxide','氢氧化亚铁'); S('Zn(OH)2','[OH-].[Zn+2].[OH-]','zinc hydroxide','氢氧化锌');
S('Ni(OH)2','[OH-].[Ni+2].[OH-]','nickel hydroxide','氢氧化镍'); S('Co(OH)2','[OH-].[Co+2].[OH-]','cobalt hydroxide','氢氧化钴');
// salts
const two=(f,cat,an,en,zh)=>S(f,[cat,an].join('.'),en,zh);
two('FeCl2','[Cl-].[Fe+2]','[Cl-]','iron(II) chloride','氯化亚铁'); S('FeCl3','[Cl-].[Fe+3].[Cl-].[Cl-]','iron(III) chloride','氯化铁');
S('CuCl2','[Cl-].[Cu+2].[Cl-]','copper chloride','氯化铜'); S('ZnCl2','[Cl-].[Zn+2].[Cl-]','zinc chloride','氯化锌'); S('AlCl3','[Cl-].[Al+3].[Cl-].[Cl-]','aluminium chloride','氯化铝');
S('AlBr3','[Br-].[Al+3].[Br-].[Br-]','aluminium bromide','溴化铝'); S('CoCl2','[Cl-].[Co+2].[Cl-]','cobalt chloride (blue)','氯化钴（蓝）'); S('PbCl2','[Cl-].[Pb+2].[Cl-]','lead chloride','氯化铅');
S('CoCl2·6H2O','[Cl-].[Co+2].[Cl-].O.O.O.O.O.O','pink cobalt chloride crystals','粉红氯化钴晶体');
S('KCl','[K+].[Cl-]','potassium chloride','氯化钾'); S('KBr','[K+].[Br-]','potassium bromide','溴化钾'); S('NH4Cl','[NH4+].[Cl-]','ammonium chloride','氯化铵');
S('AgBr','[Ag+].[Br-]','silver bromide','溴化银'); S('AgI','[Ag+].[I-]','silver iodide','碘化银'); S('NaI','[Na+].[I-]','sodium iodide','碘化钠');
S('FeS','[Fe+2].[S-2]','iron sulfide','硫化亚铁'); S('ZnS','[Zn+2].[S-2]','zinc sulfide','硫化锌'); S('Ag2S','[Ag+].[S-2].[Ag+]','silver sulfide (tarnish)','硫化银（发黑层）');
S('H2S','S','hydrogen sulfide (traces in air)','硫化氢（空气中微量）');
S('Mg3N2','[Mg+2].[N-3].[Mg+2].[N-3].[Mg+2]','magnesium nitride','氮化镁');
S('FeSO4','[Fe+2].[O-]S(=O)(=O)[O-]','iron(II) sulfate','硫酸亚铁'); S('MgSO4','[Mg+2].[O-]S(=O)(=O)[O-]','magnesium sulfate (Epsom salt)','硫酸镁');
S('NiSO4','[Ni+2].[O-]S(=O)(=O)[O-]','nickel sulfate','硫酸镍'); S('CaSO4','[Ca+2].[O-]S(=O)(=O)[O-]','calcium sulfate','硫酸钙');
S('K2SO4','[K+].[O-]S(=O)(=O)[O-].[K+]','potassium sulfate','硫酸钾'); S('PbSO4','[Pb+2].[O-]S(=O)(=O)[O-]','lead sulfate','硫酸铅');
S('(NH4)2SO4','[NH4+].[O-]S(=O)(=O)[O-].[NH4+]','ammonium sulfate','硫酸铵');
S('CaSO4·2H2O','[Ca+2].[O-]S(=O)(=O)[O-].O.O','gypsum','石膏');
S('K2CO3','[K+].[O-]C(=O)[O-].[K+]','potassium carbonate','碳酸钾'); S('MgCO3','[Mg+2].[O-]C(=O)[O-]','magnesium carbonate','碳酸镁');
S('ZnCO3','[Zn+2].[O-]C(=O)[O-]','zinc carbonate','碳酸锌'); S('BaCO3','[Ba+2].[O-]C(=O)[O-]','barium carbonate','碳酸钡');
S('(NH4)2CO3','[NH4+].[O-]C(=O)[O-].[NH4+]','ammonium carbonate','碳酸铵');
S('CaMg(CO3)2','[Ca+2].[O-]C(=O)[O-].[Mg+2].[O-]C(=O)[O-]','dolomite rock','白云石');
S('Cu2(OH)2CO3','[Cu+2].[OH-].[O-]C(=O)[O-].[OH-].[Cu+2]','green copper patina','铜绿');
S('Zn(NO3)2','[O-][N+](=O)[O-].[Zn+2].[O-][N+](=O)[O-]','zinc nitrate','硝酸锌');
S('K2CrO4','[K+].[O-][Cr](=O)(=O)[O-].[K+]','potassium chromate','铬酸钾'); S('Ag2CrO4','[Ag+].[O-][Cr](=O)(=O)[O-].[Ag+]','silver chromate','铬酸银');
S('Na3PO4','[Na+].[O-]P(=O)([O-])[O-].[Na+].[Na+]','sodium phosphate','磷酸钠');
S('Ca3(PO4)2','[Ca+2].[O-]P(=O)([O-])[O-].[Ca+2].[O-]P(=O)([O-])[O-].[Ca+2]','calcium phosphate','磷酸钙');
S('Ca5(PO4)3OH','[Ca+2].[O-]P(=O)([O-])[O-].[Ca+2].[O-]P(=O)([O-])[O-].[Ca+2].[O-]P(=O)([O-])[O-].[Ca+2].[OH-].[Ca+2]','tooth enamel','牙釉质');
S('Na2SiO3','[Na+].[O-][Si](=O)[O-].[Na+]','sodium silicate (water glass)','硅酸钠（水玻璃）'); S('CuSiO3','[Cu+2].[O-][Si](=O)[O-]','copper silicate','硅酸铜');
S('CaSiO3','[Ca+2].[O-][Si](=O)[O-]','calcium silicate','硅酸钙');
S('KMnO4','[K+].[O-][Mn](=O)(=O)=O','potassium permanganate','高锰酸钾'); S('K2MnO4','[K+].[O-][Mn](=O)(=O)[O-].[K+]','potassium manganate','锰酸钾');
S('Na2S2O3','[Na+].[O-]S(=S)(=O)[O-].[Na+]','sodium thiosulfate','硫代硫酸钠'); S('Na2S4O6','[Na+].[O-]S(=O)(=O)SSS(=O)(=O)[O-].[Na+]','sodium tetrathionate','连四硫酸钠');
S('HCOONa','[Na+].[O-]C=O','sodium formate','甲酸钠');
S('Ca(CH3COO)2','CC(=O)[O-].[Ca+2].CC(=O)[O-]','calcium acetate','醋酸钙'); S('Mg(CH3COO)2','CC(=O)[O-].[Mg+2].CC(=O)[O-]','magnesium acetate','醋酸镁');
S('Na3C6H5O7','[Na+].[O-]C(=O)CC(O)(C(=O)[O-])CC(=O)[O-].[Na+].[Na+]','sodium citrate','柠檬酸钠'); S('Na2C4H4O6','[Na+].[O-]C(=O)C(O)C(O)C(=O)[O-].[Na+]','sodium tartrate','酒石酸钠');
S('C2H5ONa','CC[O-].[Na+]','sodium ethoxide','乙醇钠'); S('CaC2','[Ca+2].[C-]#[C-]','calcium carbide','碳化钙（电石）');
S('LiC6','[Li+].[C]1=[C][C]=[C][C]=[C-]1','lithium stored in graphite','石墨里储存的锂'); S('C6','[C]1=[C][C]=[C][C]=[C]1','graphite ring','石墨环');
S('LiCoO2','[Li+].[O-][Co]=O','lithium cobalt oxide','钴酸锂'); S('LiCl','[Li+].[Cl-]','lithium chloride','氯化锂');
// carbon compounds
S('C2H6','CC','ethane','乙烷'); S('C3H8','CCC','propane','丙烷'); S('C4H10','CCCC','butane','丁烷'); S('C8H18','CCCCCCCC','octane (petrol)','辛烷（汽油）');
S('C10H22','CCCCCCCCCC','decane','癸烷'); S('C2H2','C#C','ethyne (acetylene)','乙炔'); S('CH3OH','CO','methanol','甲醇'); S('CH3Cl','CCl','chloromethane','一氯甲烷');
S('C2H4Br2','BrCCBr','dibromoethane','二溴乙烷'); S('CH3COOC2H5','CC(=O)OCC','ethyl ethanoate (nail-remover smell)','乙酸乙酯');
S('C5H11OH','OCCC(C)C','pentyl alcohol','异戊醇'); S('CH3COOC5H11','CC(=O)OCCC(C)C','banana-smell ester','香蕉味的酯');
S('C2H3Cl','C=CCl','vinyl chloride','氯乙烯'); S('(C2H3Cl)4','[CH2]C(Cl)CC(Cl)CC(Cl)C[CH](Cl)','PVC (short piece)','聚氯乙烯（一小段）');
S('C3H6','C=CC','propene','丙烯'); S('(C3H6)4','[CH2]C(C)CC(C)CC(C)C[CH](C)','polypropylene (short piece)','聚丙烯（一小段）');
S('C2F4','FC(F)=C(F)F','tetrafluoroethene','四氟乙烯'); S('(C2F4)4','[C](F)(F)C(F)(F)C(F)(F)C(F)(F)C(F)(F)C(F)(F)C(F)(F)[C](F)F','PTFE non-stick coating (short piece)','不粘锅涂层（一小段）');
S('C6H10O5','OCC1O[CH]C(O)C(O)C1[O]','one unit of starch or wood fibre','淀粉/木纤维的一个单元','C6H10O5');
S('C12H22O11','OCC1OC(OC2(CO)OC(CO)C(O)C2O)C(O)C(O)C1O','table sugar','蔗糖');
S('C4H8N2O3','NCC(=O)NCC(=O)O','a tiny protein (two units)','最小的蛋白质（两节）'); S('NH2CH2COOH','NCC(=O)O','glycine (an amino acid)','甘氨酸（一种氨基酸）');
S('RCOOH','[R]C(=O)O','fatty acid','脂肪酸'); S('C6H4(OH)2','OC1=C(O)C=CC=C1','colourless apple compound','苹果里的无色物质');
S('C6H4O2','O=C1C(=O)C=CC=C1','brown quinone','褐色的醌'); S('CO(NH2)2','NC(=O)N','urea','尿素'); S('SiHCl3','[SiH](Cl)(Cl)Cl','trichlorosilane','三氯硅烷');
S('Hb','[Hb]','haemoglobin','血红蛋白'); S('Hb(O2)4','O=O.O=O.[Hb].O=O.O=O','haemoglobin carrying oxygen','带着氧的血红蛋白');
// colour-change dyes (drawn as one bead)
for(const [k,en,zh] of [['turmeric','turmeric yellow','姜黄色素'],['pea','butterfly pea blue (bunga telang)','蝶豆花色素'],['phph','phenolphthalein','酚酞'],['litmus','litmus','石蕊'],['orange','methyl orange','甲基橙']]){
  S('HIn','[In][H]',en+' (holding H)',zh+'（带着H）','H-'+k); S('In^-','[In-1]',en+' (gave H away)',zh+'（放出H后）','x-'+k);
}
