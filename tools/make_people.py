# 做站在場景裡的人物（images/people/代號.webp，背景透明）
#
# 用法（在網站資料夾裡）：py tools/make_people.py            全部重做
#                         py tools/make_people.py shitou-old  只做寫出來的這幾張
# 原圖是阿知 2026-12-31 給的 8 張，和 2027-01-01 給的 9 張配角（石頭有小時候和老了兩張），放在「墨染櫻雪\\AI原圖\\青丘地圖與場景\\V3人物」（只讀，不會改到）。
#   昭昭、墨凌、糯米：阿知只補了被切掉的耳朵、尾巴、衣角。邊緣用原本的人形設定圖（原圖_*.png）重新去背，
#                     把跟白底連在一起的尾巴尖補回來、收掉白邊；裡面每一個像素都跟原本的設定圖一樣。
#   其他人：阿知照原本的立繪畫到腳，直接縮小。
# 需要 Pillow、numpy、scipy（Anaconda 內建）。
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'images', 'people')
SRC = r'C:\Users\User\Desktop\墨染櫻雪\AI原圖\青丘地圖與場景\V3人物'
HIGH = 900  # 縮到這麼高：電腦、手機的螢幕都夠清楚

# 白底上看不出來、但線條圍得起來的尾巴尖（補回去的範圍）
POLY={'zhaozhao':[[(640,392),(660,373),(680,357),(700,347),(720,339),(740,334),(760,330),(776,326),(792,322),(796,336),(794,360),(791,385),(788,410),(786,435),(781,460),(770,485),(700,450)],
  [(745,848),(763,860),(780,877),(794,898),(805,918),(813,942),(819,968),(822,991),(822,1012),(816,1042),(800,1034),(800,1000),(780,950),(755,900)]],
 'nuomi':[[(790,614),(800,608),(814,603),(830,604),(845,612),(850,636),(850,668),(852,700),(857,734),(849,752),(838,766),(824,780),(812,730),(790,650)],
  [(770,872),(783,880),(791,900),(797,925),(800,950),(803,975),(780,990),(740,940),(740,890)]],'moling':[]}
# 新的邊加一點毛尖：(路徑, 毛的方向)
FUR={'zhaozhao':[([(776,326),(792,322),(796,336),(794,360),(791,385),(788,410)],(.25,-1)),([(794,898),(805,918),(813,942),(819,968)],(.5,.9))],
 'nuomi':[([(830,604),(845,612),(850,636),(850,668),(852,700),(857,734)],(.45,-.9)),([(783,880),(791,900),(797,925),(800,950),(803,975)],(.5,.9))],'moling':[]}
CUT={'zhaozhao':[[(796,856),(842,856),(842,824),(832,840),(815,849)]],'nuomi':[],'moling':[]}
def tufts(dr,path,dv,rng):
    for (x0,y0),(x1,y1) in zip(path,path[1:]):
        L=((x1-x0)**2+(y1-y0)**2)**.5;k=max(1,int(L/7))
        for i in range(k):
            t=(i+rng.random()*.6)/k;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t;nx,ny=(y1-y0)/L,-(x1-x0)/L;l=6+rng.random()*7;w=3.2
            dr.polygon([(x-(x1-x0)/L*w-nx*3,y-(y1-y0)/L*w-ny*3),(x+(x1-x0)/L*w-nx*3,y+(y1-y0)/L*w-ny*3),(x+nx*l*.55+dv[0]*l*.6,y+ny*l*.55+dv[1]*l*.6)],fill=1)
def nearest(rgb,ok):
    i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);return rgb[i[0],i[1]]
def run(en,zh):
    base=np.asarray(Image.open(os.path.join(SRC, f'原圖_{zh}.png')).convert('RGB')).astype(float);a=np.asarray(Image.open(os.path.join(SRC, en + '.png'))).astype(float)
    al=a[...,3]/255;patch=nd.binary_dilation((np.abs(a[...,:3]-base).max(2)>8)&(al>.05),iterations=2);rgb=np.where(patch[...,None],a[...,:3],base)  # 阿知補的地方
    M=al>.5;pm=Image.new('L',(1024,1536),0);dr=ImageDraw.Draw(pm)
    for p in POLY[en]: dr.polygon(p,fill=1)
    rng=np.random.default_rng(7)
    for p,v in FUR[en]: tufts(dr,p,v,rng)
    pm=np.asarray(pm)>0;patch&=~pm;rgb[pm]=base[pm];M|=pm
    ct=Image.new('L',(1024,1536),0);dc=ImageDraw.Draw(ct)
    for p in CUT[en]: dc.polygon(p,fill=1)
    ct=np.asarray(ct)>0;M&=~ct;al=np.where(ct,0,al);
    if en!='moling':
        gray=patch&(np.ptp(rgb,axis=2)<14)&(rgb.min(2)<238);rgb[gray]=[255,238,241] if en=='zhaozhao' else [255,246,236];al=np.where(gray&(al>.3),1,al)
    lab,n=nd.label(M);sz=nd.sum(M,lab,range(1,n+1));M=lab==1+int(np.argmax(sz));M=nd.binary_fill_holes(M) if en!='moling' else M
    mn=rgb.min(2)
    if en=='moling':
        # 深色的人：邊緣往裡走，夠亮而且沒有顏色的是白底，照深淺算透明度
        out=~M;ch=np.ptp(rgb,axis=2);yy=np.arange(1536)[:,None];wp=patch&(mn>205)&(ch<13);light=((mn>70)&(ch<13)&~patch)|wp;g=out.copy()
        for k in range(16): g=g|(nd.binary_dilation(g)&light&((yy<470)|(k<6)))
        band=nd.binary_dilation(g,iterations=1)&(~patch|(wp&g))
        alpha=np.where(band,np.clip((250-mn)/(250-55),0,1),M.astype(float));alpha[out&~nd.binary_dilation(M,iterations=3)]=0
        ok=M&~band;fill=nearest(rgb,ok);dark=np.minimum(rgb,fill)
        un=np.clip((rgb-(1-alpha[...,None])*252)/np.maximum(alpha[...,None],.08),0,255);C=np.where(band[...,None],np.where(alpha[...,None]>.12,np.minimum(un,rgb),fill),rgb)
        alpha=np.where(patch&~band,al,alpha)
        lab,n=nd.label(alpha>.15);sz=nd.sum(alpha>.15,lab,range(1,n+1));keep=np.isin(lab,1+np.where(sz>120)[0]);alpha=alpha*nd.binary_dilation(keep,iterations=2)
    else:
        g=~M;white=(mn>243)&~patch&~pm
        for _ in range(7): g=g|(nd.binary_dilation(g)&white)
        m=~g;lab,n=nd.label(m);sz=nd.sum(m,lab,range(1,n+1));m=np.isin(lab,1+np.where(sz>60)[0]);m=nd.binary_opening(m,iterations=1)|(m&patch)
        b=nd.gaussian_filter(m.astype(float),1.5);alpha=np.clip((b-.42)/.4,0,1);soft=patch&(al<.98);alpha=np.where(soft,np.minimum(al,np.maximum(alpha,al)),alpha)
        ok=nd.binary_erosion(m,iterations=2);C=np.where(ok[...,None],rgb,np.where((mn>236)[...,None]|~m[...,None],nearest(rgb,ok),rgb))
        tint=pm&(base.min(2)>250);C[tint]=C[tint]*.5+np.array([255,241,243] if en=='zhaozhao' else [255,248,240])*.5
    o=np.dstack([np.clip(C,0,255),np.clip(alpha,0,1)*255]).round().astype('uint8')
    # 阿知沒動、我也沒動的地方要跟原圖一樣
    core=nd.binary_erosion(alpha>.99,iterations=4)&~patch&~pm;print(zh,'裡面跟原圖不同的像素',int((np.abs(o[...,:3].astype(float)-base).max(2)[core]>1).sum()),'/',int(core.sum()))
    return Image.fromarray(o)


LEADS = {'zhaozhao': '昭昭', 'moling': '墨凌', 'nuomi': '糯米'}
os.makedirs(OUT, exist_ok=True)
ALL = ('zhaozhao', 'moling', 'nuomi', 'laohu', 'xiaosong', 'laochuangong', 'shusheng', 'abo',
       'sanshijie', 'doufu-laobanniang', 'taolin-dashen', 'tanghulu-yeye', 'xiaoyaoguai', 'shitou-child', 'shitou-old', 'shusheng-niang', 'gaodian-daniang')
SMALL = {'xiaoyaoguai': 480, 'tanghulu-yeye': 760, 'shitou-child': 640}  # 在畫面上比較矮的，不用那麼大張
for n in sys.argv[1:] or ALL:
    high = SMALL.get(n, HIGH)
    im = run(n, LEADS[n]) if n in LEADS else Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
    # 先把顏色乘上透明度再縮，邊緣才不會混進看不見的顏色
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255
    size = (round(im.width * high / im.height), high)
    ch = [np.asarray(Image.fromarray(x).resize(size, Image.LANCZOS)) for x in (*np.moveaxis(a[..., :3] * al, 2, 0), al[..., 0])]
    al = np.clip(ch[3], 0, 1); rgb = np.stack(ch[:3], 2) / np.maximum(al, .004)[..., None]
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).round().astype('uint8'))
    path = os.path.join(OUT, n + '.webp'); im.save(path, quality=88, method=6, alpha_quality=95)
    f = np.where((al[-40:] > .5).any(0))[0]; w = size[0]
    print(f"  {repr(n) if '-' in n else n}: {{ size: [{w}, {high}], foot: [{(f.min() + f.max()) / 2 / w * 100:.0f}, {(f.max() - f.min()) / w * 100:.0f}] }},  // {os.path.getsize(path) // 1024} KB")
