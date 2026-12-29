const NM='/home/user/deps/node_modules/';
const {chromium}=require(NM+'playwright');const sc=require(NM+'@sparticuz/chromium').default||require(NM+'@sparticuz/chromium');
(async()=>{const b=await chromium.launch({executablePath:await sc.executablePath(),args:sc.args.concat(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']),headless:true});
const pg=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true});const errs=[];
pg.on('pageerror',e=>errs.push(e.message+' @ '+pg.url().split('#')[1]));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,200))});
const url='file:///home/user/chem/app/index.html',S='/home/user/chem/test/shots/';
await pg.goto(url);await pg.waitForTimeout(8000);await pg.screenshot({path:S+'home.png'});
const all=await pg.evaluate(()=>window.CHEM.REACTIONS.map(x=>x.id));
const [from,to]=(process.argv[2]||'0-200').split('-').map(Number);const ids=all.slice(from,to);let seen=0;const flush=()=>{for(;seen<errs.length;seen++)console.log('ERR',errs[seen]);};const modes=(process.argv[3]||'exp,xray,atoms').split(',');
let n=0;for(const id of ids){await pg.goto(url+'#r-'+id);
 for(const m of modes){await pg.click(`.seg button[data-t=${m}]`);
  if(m!=='why'){for(const v of [520,1000]){await pg.$eval('.playbar input',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v);await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}}
  const over=await pg.evaluate(()=>document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth);if(over>1)errs.push(id+' '+m+' overflow '+over);}
 flush();if(++n%25===0)process.stdout.write(n+' ');}
console.log('\n'+(errs.length?[...new Set(errs)].slice(0,30).join('\n'):'no errors'),ids.length);await b.close();})();
