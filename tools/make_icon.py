# Vygeneruje ikony aplikace z pixelové předlohy (štít se zaškrtnutím).
from PIL import Image
half = [  # levá polovina 20x20, zrcadlí se
"..........","..........","....ooooooo"[:10],"..ooggggggg"[:10],".ogghhhhhhh"[:10],
".oghrrrrrrr"[:10],".oghrrrrrrr"[:10],".oghrrrrrrr"[:10],".oghrrrrrrr"[:10],".oghrrrrrrr"[:10],
".oghrrrrrrr"[:10],".oghrrrrrrr"[:10],"..oghrrrrrr"[:10],"..oghrrrrrr"[:10],"...oghrrrrr"[:10],
"....oghrrrr"[:10],".....oghrrr"[:10],"......oghrr"[:10],".......ogg"[:10],"........oo"[:10]]
pal = {'o':(43,27,46),'g':(255,200,61),'h':(214,140,38),'r':(240,84,68)}
bg1,bg2=(24,84,92),(33,112,112)
im=Image.new('RGB',(20,20),bg1)
px=im.load()
for y in range(20):
    for x in range(20):
        if (x+y)%2==0 and y>9 or y>14: px[x,y]=bg1
        else: px[x,y]=bg2 if y<8 or (x+y)%2 else bg1
for y,row in enumerate(half):
    for x,c in enumerate(row):
        if c in pal:
            px[x,y]=pal[c]; px[19-x,y]=pal[c]
            if c=='r': px[19-x,y]=(205,58,62)
check=[(5,9),(6,10),(7,11),(8,12),(9,11),(10,10),(11,9),(12,8),(13,7),(14,6)]
for x,y in check:
    for d,c in ((2,(120,28,48)),(1,(230,214,190)),(0,(255,246,224))):
        if 0<=y+d<20: 
            px[x,y+d]=c if d else c
for x,y in check:
    px[x,y]=(255,246,224); px[x,y+1]=(255,246,224)
for n in (180,192,512):
    k=(n+19)//20
    im.resize((20*k,20*k),Image.NEAREST).crop((0,0,20*k,20*k)).resize((n,n),Image.NEAREST if n==180 else Image.LANCZOS).save(f'icons/icon-{n}.png')
# Jednobarevný zvonek do stavového řádku Androidu (iPhone použije ikonu aplikace).
bell = [".....w.....","....www....","...wwwww...","..wwwwwww..","..wwwwwww..","..wwwwwww..","..wwwwwww..",".wwwwwwwww.",".wwwwwwwww.","wwwwwwwwwww","wwwwwwwwwww","...........","....www....",".....w....."]
b=Image.new('RGBA',(16,16),(255,255,255,0))
for y,row in enumerate(bell):
    for x,c in enumerate(row):
        if c=='w': b.putpixel((x+2,y+1),(255,255,255,255))
b.resize((96,96),Image.NEAREST).save('icons/zvonek.png')
