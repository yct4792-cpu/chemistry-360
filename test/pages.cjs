const NM='/home/user/deps/node_modules/';
const {chromium}=require(NM+'playwright');const sc=require(NM+'@sparticuz/chromium').default||require(NM+'@sparticuz/chromium');
(async()=>{const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']),headless:true});
const pg=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,200))});
const url='file:///home/user/chem/app/index.html',S='/home/user/chem/test/shots/';const shot=n=>pg.screenshot({path:S+n+'.png'});
await pg.goto(url);await pg.waitForTimeout(12000);await shot('p-home');
console.log('cards',await pg.$$eval('.card',e=>e.length),'groups',await pg.$$eval('.famh',e=>e.length));
await pg.click('.fams button[data-v=life]');await pg.waitForTimeout(1500);await shot('p-fam');
await pg.click('.fams button[data-v=""]');await pg.fill('#q','vinegar');console.log('search vinegar',await pg.$$eval('.card',e=>e.length));
await pg.goto(url+'#mix');await pg.waitForTimeout(500);await shot('p-mix');
const pick=async(a,c)=>{if(await pg.$('#clear'))await pg.click('#clear');await pg.click(`.shelf button[data-k="${a}"]`);await pg.click(`.shelf button[data-k="${c}"]`);await pg.waitForTimeout(900);};
await pg.click('.shelf button[data-k="CH3COOH"]');await shot('p-mix1');
await pick('CH3COOH','NaHCO3');await pg.waitForTimeout(2000);await shot('p-mix2');
for(const [a,c,n] of [['bleach','CH3COOH','p-danger'],['H2O2','CH3COOH','p-danger2'],['Cu','HCl','p-none'],['NaCl','H2O','p-none2'],['Ag','Zn','p-unknown'],['Mg','O2','p-multi']]){await pick(a,c);await shot(n);
 console.log(n,await pg.$eval('#result h2',e=>e.textContent));}
// every tile with every other: no crash
console.log('outcomes',await pg.evaluate(()=>{const k=Object.keys(window.CHEM.ITEM),n={};for(const a of k)for(const b of k)if(a<b){const t=window.CHEM.outcome(a,b).type;n[t]=(n[t]||0)+1;}const lone=window.CHEM.REACTIONS.filter(r=>!r.mix.some(a=>r.mix.some(b=>a!==b&&window.CHEM.outcome(a,b).rs?.includes(r)))).map(r=>r.id);return JSON.stringify([k.length,n,lone]);}));
await pg.click('#clear');await pg.click('.shelf button[data-k="C2H3Cl"]');await pg.waitForTimeout(900);console.log('solo',await pg.$eval('#result h2',e=>e.textContent));await shot('p-solo');
await pg.click('#clear');await shot('p-mix');await pg.fill('#sq','zinc');await pg.waitForTimeout(200);await shot('p-shelfsearch');
await pg.goto(url+'#quiz');await pg.waitForTimeout(300);await pg.click('.opt');await pg.waitForTimeout(200);await shot('p-quiz');
for(let i=0;i<10;i++){if(!(await pg.$('#nx')))await pg.click('.opt');await pg.click('#nx');}
await pg.goto(url+'#safety');await pg.waitForTimeout(300);await shot('p-safety');
for(const id of ['octane','tooth-decay','vinegar-make','permanganate']){await pg.goto(url+'#r-'+id);await pg.waitForTimeout(500);await pg.click('.seg button[data-t=atoms]');await pg.$eval('.playbar input',el=>{el.value=1000;el.dispatchEvent(new Event('input'))});await pg.waitForTimeout(900);await shot('p-'+id);}
await pg.click('#langs button[data-l=en]');await pg.goto(url+'#r-ester');await pg.waitForTimeout(500);await pg.click('.seg button[data-t=why]');await pg.waitForTimeout(300);await shot('p-why');
await pg.setViewportSize({width:320,height:640});await pg.click('#langs button[data-l=both]');
for(const h of ['home','mix','safety','r-tooth-decay','r-octane','r-permanganate','r-bath-bomb']){await pg.goto(url+'#'+h);await pg.waitForTimeout(500);
 const o=await pg.evaluate(()=>[document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth,document.body.scrollWidth-innerWidth]);if(o[0]>1||o[1]>1)errs.push(h+' overflow '+o);}
const nav=await pg.evaluate(()=>[...document.querySelectorAll('#nav a')].map(a=>{const r=a.getBoundingClientRect();return [Math.round(r.right),Math.round(r.bottom)]}));
console.log('nav',JSON.stringify(nav));console.log(errs.length?[...new Set(errs)].join('\n'):'no errors');await b.close();})();
