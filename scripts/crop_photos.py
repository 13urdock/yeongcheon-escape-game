# scripts/crop_photos.py — photos/의 원본 사진을 4:3(800x600)으로 잘라 photos/cropped/에 저장한다.
# 세로·가로 사진 모두 주제부가 들어오도록 사진마다 자를 위치를 SPEC에 적어 둔다.
#   (cx, cy, zoom): 자를 창의 중심(가로·세로 비율 0~1), zoom<1이면 더 좁게 잘라 확대.
#   SPEC에 없는 새 사진은 가운데를 자른다.
# 사용: python scripts/crop_photos.py   (필요: pip install pillow)  → 그 다음 npm run pixelate -- --force
import os, io
from PIL import Image, ImageOps
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=os.path.join(ROOT,'photos'); OUT=os.path.join(P,'cropped'); os.makedirs(OUT,exist_ok=True)

SPEC={
 'dolhalmae':(.55,.5,1),'dolhalmae_legend':(.55,.5,1),'dolhalmae_lifting_stone':(.4,.5,1),
 'bohyeonsan':(.48,.5,1),'bohyeonsan_forest':(.5,.58,1),'bohyeonsan_museum':(.55,.5,1),'bohyeonsan_stars':(.5,.5,1),
 'bonglimsa':(.5,.5,1),'bonglimsa_early_event':(.43,.5,1),'bonglimsa_hall':(.5,.44,.88),'bonglimsa_lookout':(.5,.5,1),
 'bridge':(.5,.5,1),'cave':(.5,.38,1),'cave_boss':(.5,.5,1),'cave_stele':(.55,.5,1),
 'chwihari':(.5,.5,1),'chwihari_guestbook':(.5,.5,1),'cityhall':(.5,.5,1),'cityhall_finale':(.5,.55,1),
 'cityhall_spot_2':(.5,.5,1),'cityhall_spot_3':(.5,.5,1),'cityhall_spot_4':(.45,.5,1),'cityhall_spot_5':(.5,.5,1),'cityhall_spot_6':(.5,.5,1),
 'ending_riverside':(.45,.5,1),'ending_station':(.53,.5,1),'eunhaesa':(.55,.5,1),'eunhaesa_dawn_prayer':(.45,.5,1),'eunhaesa_walk':(.5,.5,1),
 'hanui':(.5,.52,1),'hanui_constitution':(.6,.5,1),'hanui_footbath':(.5,.5,1),'imgo':(.5,.5,1),
 'market':(.5,.5,1),'market_spot_1':(.5,.43,1),'market_spot_2':(.5,.6,1),'market_spot_3':(.5,.35,1),'market_spot_4':(.48,.5,1),
 'market_spot_5':(.5,.6,1),'market_spot_6':(.5,.45,1),'winery':(.5,.5,1),'winery_cellar':(.48,.5,1),'winery_vineyard':(.45,.5,1),'zipline':(.5,.5,1),
}
# 사진 열기: 회전 정보(EXIF) 반영. 열 수 없는 파일(갤럭시 RAW/DNG 등)은 안에 든 미리보기 JPEG 중 가장 큰 것을 쓴다.
def load(f):
    p=os.path.join(P,f)
    try:
        im=Image.open(p); im=ImageOps.exif_transpose(im)
    except Exception:
        b=open(p,'rb').read(); best=None; i=0
        while (i:=b.find(b'\xff\xd8\xff',i))>=0:
            try:
                c=Image.open(io.BytesIO(b[i:])); c.load()
                if not best or c.size[0]*c.size[1]>best.size[0]*best.size[1]: best=c
            except Exception: pass
            i+=3
        im=best
    return im.convert('RGB')

DEFAULT=(.5,.5,1)
for f in sorted(os.listdir(P)):
    stem,ext=os.path.splitext(f)
    if ext.lower() not in ('.jpg','.jpeg','.png','.webp','.avif'): continue
    cx,cy,z=SPEC.get(stem,DEFAULT)
    im=load(f); W,H=im.size
    w=min(W,H*4/3)*z; h=w*3/4
    x=min(max(cx*W-w/2,0),W-w); y=min(max(cy*H-h/2,0),H-h)
    im.crop((round(x),round(y),round(x+w),round(y+h))).resize((800,600),Image.LANCZOS).save(os.path.join(OUT,stem+'.png'))
    print('cropped', stem, '' if stem in SPEC else '(기본: 가운데)')
