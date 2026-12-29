const NM='/home/user/deps/node_modules/';
const {chromium}=require(NM+'playwright');const sc=require(NM+'@sparticuz/chromium').default||require(NM+'@sparticuz/chromium');
(async()=>{const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']),headless:true});
const pg=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,200))});
const url='file:///home/user/chem/app/index.html',S='/home/user/chem/test/shots/';const shot=n=>pg.screenshot({path:S+n+'.png'});
await pg.goto(url);await pg.waitForTimeout(12000);await shot('p-home');
await pg.goto(url+'#mix');await pg.waitForTimeout(500);await shot('p-mix');
await pg.click('.shelf button[data-k=vinegar]');await pg.waitForTimeout(300);await shot('p-mix1');
await pg.click('.shelf button[data-k=soda]');await pg.waitForTimeout(3500);await shot('p-mix2');
for(const [a,c,n] of [['bleach','vinegar','p-danger'],['cu','hcl','p-none'],['ag','zn','p-unknown']]){await pg.click('#clear');await pg.click(`.shelf button[data-k=${a}]`);await pg.click(`.shelf button[data-k=${c}]`);await pg.waitForTimeout(900);await shot(n);}
await pg.goto(url+'#quiz');await pg.waitForTimeout(300);await pg.click('.opt');await pg.waitForTimeout(200);await shot('p-quiz');
for(let i=0;i<10;i++){if(!(await pg.$('#nx')))await pg.click('.opt');await pg.click('#nx');}await shot('p-score');
await pg.goto(url+'#safety');await pg.waitForTimeout(300);await shot('p-safety');
await pg.goto(url+'#r-soda-vinegar');await pg.waitForTimeout(600);await pg.click('.seg button[data-t=exp]');await pg.waitForTimeout(1500);await shot('p-react');
await pg.click('#langs button[data-l=en]');await pg.waitForTimeout(800);await shot('p-en');
await pg.click('.seg button[data-t=why]');await pg.waitForTimeout(300);await pg.$eval('#view',v=>v.scrollTop=520);await shot('p-why');
await pg.click('#theme');await pg.goto(url+'#home');await pg.waitForTimeout(2500);await shot('p-dark');
await pg.setViewportSize({width:320,height:640});await pg.click('#langs button[data-l=both]');
for(const h of ['home','mix','safety','r-photosynthesis','r-respiration']){await pg.goto(url+'#'+h);await pg.waitForTimeout(400);
 const o=await pg.evaluate(()=>[document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth,document.body.scrollWidth-innerWidth]);if(o[0]>1||o[1]>1)errs.push(h+' overflow '+o);}
await shot('p-small');
const nav=await pg.evaluate(()=>[...document.querySelectorAll('#nav a')].map(a=>{const r=a.getBoundingClientRect();return [Math.round(r.right),Math.round(r.bottom),a.textContent]}));
console.log('nav',JSON.stringify(nav));console.log(errs.length?[...new Set(errs)].join('\n'):'no errors');await b.close();})();
