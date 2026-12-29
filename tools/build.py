#!/usr/bin/env python3
"""Build app/index.html (everything in one file) plus manifest, service worker, icons and a zip."""
import json, os, subprocess, hashlib, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent
NM = os.environ.get('NODE_MODULES', '/home/user/deps/node_modules')
js = subprocess.run([f'{NM}/.bin/esbuild', str(R/'src/app.js'), '--bundle', '--format=iife', '--minify', '--charset=utf8'],
                    env={**os.environ, 'NODE_PATH': NM}, capture_output=True, text=True, check=True).stdout
html = (R/'src/index.html').read_text().replace('/*CSS*/', (R/'src/style.css').read_text()).replace('/*JS*/', js.replace('</script', '<\\/script'))
app = R/'app'; app.mkdir(exist_ok=True)
(app/'index.html').write_text(html)
def icon(size, mask=False):
    S = 1024; im = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,S-1,S-1], 0 if mask else 220, fill=(15,138,126,255))
    k = .8 if mask else 1; c = S/2
    P = lambda x, y: (c+(x-c)*k, c+(y-c)*k)
    flask = [P(420,200), P(604,200), P(604,420), P(800,770), P(760,850), P(264,850), P(224,770), P(420,420)]
    d.polygon(flask, fill=(255,255,255,255))
    d.polygon([P(362,540), P(662,540), P(780,760), P(748,818), P(276,818), P(244,760)], fill=(255,159,28,255))
    d.rounded_rectangle([*P(380,160), *P(644,220)], int(28*k), fill=(255,255,255,255))
    for x, y, r in [(440,690,42),(580,620,30),(540,750,24),(512,330,26),(470,110,30),(580,90,20)]:
        d.ellipse([*P(x-r,y-r), *P(x+r,y+r)], fill=(255,255,255,255))
    return im.resize((size,size), Image.LANCZOS)
icon(192).save(app/'icon-192.png'); icon(512).save(app/'icon-512.png'); icon(512,True).save(app/'icon-mask-512.png'); icon(180,True).convert('RGB').save(app/'apple-touch-icon.png')
(app/'manifest.webmanifest').write_text(json.dumps({"name":"化学 360 · Chemistry 360","short_name":"化学360","start_url":"./","scope":"./","display":"standalone","background_color":"#f4f8fb","theme_color":"#0f8a7e",
    "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-mask-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}, ensure_ascii=False))
v = hashlib.sha1(html.encode()).hexdigest()[:8]
(app/'sw.js').write_text("""const C='chem360-%s',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('chem360-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
""" % v)
with zipfile.ZipFile(R/'chemistry-360-app.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(app.iterdir()): z.write(f, f.name)
print('built', len(html.encode())//1024, 'KB')
