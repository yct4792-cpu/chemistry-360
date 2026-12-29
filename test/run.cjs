const NM='/home/user/deps/node_modules/';
const {chromium}=require(NM+'playwright');const sc=require(NM+'@sparticuz/chromium').default||require(NM+'@sparticuz/chromium');
(async()=>{const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']),headless:true});
const pg=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true});const errs=[];
pg.on('pageerror',e=>errs.push(e.message+' @ '+pg.url().split('#')[1]));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,200))});
const url='file:///home/user/chem/app/index.html',S='/home/user/chem/test/shots/';
await pg.goto(url);await pg.waitForTimeout(8000);await pg.screenshot({path:S+'home.png'});
const all=await pg.evaluate(()=>window.CHEM.REACTIONS.map(x=>x.id));
const ids=process.argv[2]?process.argv[2].split(','):all;const modes=(process.argv[3]||'exp,xray,atoms').split(',');
for(const id of ids){await pg.goto(url+'#r-'+id);await pg.waitForTimeout(300);
 for(const m of modes){await pg.click(`.seg button[data-t=${m}]`);await pg.waitForTimeout(250);
  if(m!=='why'){await pg.$eval('.playbar input',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},m==='atoms'?520:660);await pg.waitForTimeout(500);
   await (await pg.$('.stage')).screenshot({path:S+id+'-'+m+'.png'});
   if(m==='atoms'){await pg.$eval('.playbar input',el=>{el.value=1000;el.dispatchEvent(new Event('input'))});await pg.waitForTimeout(350);await (await pg.$('.stage')).screenshot({path:S+id+'-atoms2.png'});}}
  else await pg.screenshot({path:S+id+'-why.png'});
  const over=await pg.evaluate(()=>document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth);if(over>1)errs.push(id+' '+m+' overflow '+over);}
 process.stdout.write('.');}
console.log('\n'+(errs.length?[...new Set(errs)].slice(0,30).join('\n'):'no errors'),ids.length);await b.close();})();
