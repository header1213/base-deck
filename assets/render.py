# 로고·아이콘 PNG 다시 뽑기: python3 assets/render.py (playwright, Pillow 필요)
from playwright.sync_api import sync_playwright
from PIL import Image
import pathlib
A=str(pathlib.Path(__file__).resolve().parent)+'/'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1800,'height':1900})
    pg.goto('file://'+A+'logo-src.html');pg.wait_for_timeout(800)
    pg.locator('#word').screenshot(path=''+A+'_word.png',omit_background=True)
    pg.locator('#symL').screenshot(path=''+A+'_sym.png',omit_background=True)
    pg.locator('#icon').screenshot(path=A+'icon-1024.png')
    b.close()
W=Image.open(''+A+'_word.png');W=W.crop(W.getbbox())
S=Image.open(''+A+'_sym.png');S=S.crop(S.getbbox())
H=W.height;S=S.resize((round(S.width*H*1.02/S.height),round(H*1.02)),Image.LANCZOS)
gap=60;pad=30;out=Image.new('RGBA',(pad*2+S.width+gap+W.width,pad*2+max(S.height,W.height)),(0,0,0,0))
out.paste(S,(pad,pad+(out.height-2*pad-S.height)//2),S);out.paste(W,(pad+S.width+gap,pad+(out.height-2*pad-W.height)//2),W)
out.save(A+'logo.png');print(out.size)
# 로딩 화면용 작은 로고(600px, webp)
out.resize((600,round(600*out.height/out.width)),Image.LANCZOS).save(A+'logo-sm.webp',quality=88,method=6)
