import math
from PIL import Image, ImageDraw
A='/home/user/catan/design/rebrand/assets-phoenicia/'
P='/tmp/claude-0/s/313611140588/scratchpad/portraits/pick2/'
rob=Image.open(A+'robber/robber.png'); body=Image.open(A+'robber/robber-body.png')
tile=Image.open(A+'tiles/fields.webp').convert('RGBA')
# Phoenicia geometry in hex units (hex radius 1): same height as the live robber (1.153), hood top at -0.62
BH=1.153; BW=BH*body.width/body.height; BY=-0.62
collar=BY+BH*(381-156)/(1293-156)
HR=0.27; HY=collar-HR+0.07
print('bw %.3f collar %.3f head y %.3f r %.2f top %.3f'%(BW,collar,HY,HR,HY-HR))
def hexagon(S):
    t=tile.resize((int(2.2*S),int(2.2*S))); m=Image.new('L',t.size,0); c=t.width/2
    ImageDraw.Draw(m).polygon([(c+S*math.sin(math.pi/3*i),c-S*math.cos(math.pi/3*i)) for i in range(6)],fill=255)
    out=Image.new('RGBA',t.size,(0,0,0,0)); out.paste(t,(0,0),m); return out,c
def scene(S, face=None):
    hx,c=hexagon(S)
    d=ImageDraw.Draw(hx)
    tr=0.3*S; d.ellipse((c-tr,c-tr+0.05*S,c+tr,c+tr+0.05*S),fill=(244,232,200,255),outline=(90,60,30,255),width=max(1,int(S*0.02)))
    im=(body if face else rob).resize((int(BW*S),int(BH*S)),Image.LANCZOS)
    hx.alpha_composite(im,(int(c-BW*S/2),int(c+BY*S)))
    if face:
        f=Image.open(P+face+'.jpg').convert('RGBA').resize((int(2*HR*S),int(2*HR*S)),Image.LANCZOS)
        m=Image.new('L',f.size,0); ImageDraw.Draw(m).ellipse((0,0,f.width-1,f.height-1),fill=255)
        ring=int(0.025*S)+1; R=Image.new('RGBA',(f.width+2*ring,f.height+2*ring),(0,0,0,0))
        ImageDraw.Draw(R).ellipse((0,0,R.width-1,R.height-1),fill=(42,26,10,255))
        R.paste(f,(ring,ring),m)
        hx.alpha_composite(R,(int(c-R.width/2),int(c+HY*S-R.height/2)))
    return hx
cv=Image.new('RGBA',(1500,760),(18,30,58,255))
for i,f in enumerate([None,'M5','A18','M26']):
    s=scene(170,f); cv.alpha_composite(s,(10+i*370,10))
for i,f in enumerate([None,'M5','A18','A23','M33','M15']):
    s=scene(48,f); cv.alpha_composite(s,(40+i*130,420))
for i,f in enumerate([None,'M5','A18','A23']):
    s=scene(34,f); cv.alpha_composite(s,(860+i*95,440))
cv.convert('RGB').save('robtest.jpg',quality=88)
