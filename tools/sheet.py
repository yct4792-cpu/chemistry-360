import sys, glob
from PIL import Image, ImageDraw
files=sys.argv[2:]; W,H=300,330
cols=min(6,len(files)); rows=(len(files)+cols-1)//cols
s=Image.new('RGB',(cols*W,rows*H),'white'); d=ImageDraw.Draw(s)
for i,f in enumerate(files):
    im=Image.open(f).convert('RGB'); im.thumbnail((W,H-20)); x,y=(i%cols)*W,(i//cols)*H
    s.paste(im,(x,y+16)); d.text((x+4,y+3),f.split('/')[-1][:-4],fill='black')
s.save(sys.argv[1])
