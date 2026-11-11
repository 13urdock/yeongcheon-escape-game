# scripts/shrink_bg.py — public/assets/bg/*.png 를 화질 손실 없이 16색 팔레트 PNG(4비트)로 줄인다.
# 픽셀화 결과는 색이 16개뿐인데 사이트가 풀컬러 PNG로 줘서 장당 ~300KB → ~40KB. (QR로 폰에서 여는 속도용)
# pixelate.bat 이 변환 뒤에 자동으로 실행한다. 이미 줄인 파일은 그대로 둔다.
import os
from PIL import Image
D=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public','assets','bg')
before=after=0
for f in sorted(os.listdir(D)):
    if not f.endswith('.png'): continue
    p=os.path.join(D,f); src=Image.open(p)
    if src.mode=='P': continue
    im=src.convert('RGB'); cols=im.getcolors(256)
    if not cols or len(cols)>256: print('건너뜀(색이 너무 많음):',f); continue
    pal=[c for _,c in cols]; idx={c:i for i,c in enumerate(pal)}
    out=Image.new('P',im.size); flat=[v for c in pal for v in c]; out.putpalette(flat+[0]*(768-len(flat)))
    out.putdata([idx[px] for px in im.getdata()])
    before+=os.path.getsize(p); out.save(p+'.tmp',format='PNG',optimize=True,bits=4 if len(pal)<=16 else 8)
    os.replace(p+'.tmp',p); after+=os.path.getsize(p); print('줄임:',f)
if before: print(f'{before//1024}KB -> {after//1024}KB')
