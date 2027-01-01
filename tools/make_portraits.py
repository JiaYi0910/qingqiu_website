# 做人物誌的半身圖（images/characters/代號.webp）：阿知的透明全身圖，配上他畫的場景當背景。
#
# 用法（在網站資料夾裡）：py tools/make_portraits.py
# 現在只有老了的石頭：舊圖額頭上有紅色的傷、拿木拐杖，跟小說不一樣，2027-01-02 換成新的。
# 舊圖留在「墨染櫻雪\\AI原圖\\青丘地圖與場景\\V3人物\\舊圖_石頭_老了.webp」。原圖都只讀，不會改到。
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from to_webp import mark  # noqa: E402

ART = r'C:\Users\User\Desktop\墨染櫻雪\AI原圖\青丘地圖與場景'
SIZE = (720, 960)
# 代號: (人物圖, 從人物圖的哪裡開始裁 [x, y], 場景圖, 場景裁哪一塊 [左, 上, 右, 下], 背景糊多少, 要不要飄雪)
LIST = {
    'shitou-old': ('shitou-old', (150, 8), 'sangxi-snow', (1085, 190, 1835, 1190), 2.2, True),
}


def flakes(seed, n, r, blur, keep=None):
    """幾片軟軟的雪；keep 是不要落到的地方（臉）"""
    rng = np.random.default_rng(seed)
    a = Image.new('L', SIZE, 0)
    d = ImageDraw.Draw(a)
    for _ in range(n):
        x, y, s = rng.random() * SIZE[0], rng.random() * SIZE[1], r[0] + rng.random() * (r[1] - r[0])
        if keep and keep[0] < x < keep[2] and keep[1] < y < keep[3]:
            continue
        d.ellipse([x - s, y - s, x + s, y + s], fill=int(150 + rng.random() * 90))
    return a.filter(ImageFilter.GaussianBlur(blur))


for name, (person, (x, y), scene, box, blur, snow) in LIST.items():
    bg = Image.open(os.path.join(ART, 'V3場景', scene + '.png')).convert('RGB').crop(box).resize(SIZE, Image.LANCZOS)
    bg = bg.filter(ImageFilter.GaussianBlur(blur))
    white = Image.new('RGB', SIZE, (250, 251, 255))
    if snow:
        bg.paste(white, (0, 0), flakes(3, 90, (1.2, 3.2), 1.1))
    im = Image.open(os.path.join(ART, 'V3人物', person + '.png')).convert('RGBA').crop((x, y, x + SIZE[0], y + SIZE[1]))
    bg.paste(im, (0, 0), im)
    if snow:
        bg.paste(white, (0, 0), flakes(8, 26, (1.4, 3.4), 1.2, (200, 40, 560, 330)))
    out = os.path.join(HERE, '..', 'images', 'characters', name + '.webp')
    mark(bg).convert('RGB').save(out, quality=86, method=6)
    print(name, SIZE, os.path.getsize(out) // 1024, 'KB')
