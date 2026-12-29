import sys, subprocess
from PIL import Image, ImageDraw
import json
ids=json.load(open('test/ids.json'))
for n in range(0,len(ids),35):
    part=ids[n:n+35]; W,H=250,270; cols=7
    s=Image.new('RGB',(cols*W,5*H),'white'); d=ImageDraw.Draw(s)
    for i,k in enumerate(part):
        im=Image.open(f'test/shots/{k}-exp.png').convert('RGB'); im.thumbnail((W,H-16)); x,y=(i%cols)*W,(i//cols)*H
        s.paste(im,(x,y+14)); d.text((x+4,y+2),k,fill='black')
    s.save(f'test/s{n//35}.png')
    print(n//35, len(part))
