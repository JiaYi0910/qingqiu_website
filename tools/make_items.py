# 做信物的物件圖（images/items/代號.webp 是大圖，s-代號.webp 是信物櫃、場景用的小圖）
#
# 用法（在網站資料夾裡）：py tools/make_items.py
# 原圖是阿知 2026-12-30 畫的 11 樣，放在「墨染櫻雪\AI原圖\青丘地圖與場景\V3信物」（只讀，不會改到）。
# 這裡另外做的事：酒罈的紅紙寫上「待好日」、紙條寫上「不走。墨凌」、信封調回墨色、木頭鉛筆改成炭筆；
# 後來才有的樣子也從同一張圖改：平安符只剩一半（第十九章）、紅色的蝴蝶結（第三十七章）。
# 需要 Pillow、numpy（Anaconda 內建）。
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'images', 'items')
SRC = r'C:\Users\User\Desktop\墨染櫻雪\AI原圖\青丘地圖與場景\V3信物'
XING = r'C:\Windows\Fonts\STXINGKA.TTF'  # 行楷：老狐師父龍飛鳳舞的字
KAI = r'C:\Windows\Fonts\kaiu.ttf'       # 標楷體：墨凌端端正正的字


def load(name):
    """讀原圖，順便把透明度補滿（原圖裡面是 253，不是 255）、清掉邊緣外面看不見的殘影"""
    a = np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')).astype(float)
    a[..., 3] = np.clip((a[..., 3] - 10) * 255 / 234, 0, 255)
    return a


def light(a):
    return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114


def blend(a, rgb, m):
    a[..., :3] = a[..., :3] * (1 - m[..., None]) + rgb * m[..., None]
    return a


def area(shape, polys, soft=2):
    im = Image.new('L', (shape[1], shape[0]), 0)
    for p in polys:
        ImageDraw.Draw(im).polygon(p, fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(soft))).astype(float) / 255


def write(a, font, marks, ink, strength):
    """一個字一個字寫上去：marks 是 (字, 中心 x, 中心 y, 大小, 轉幾度)；紙的紋路會透出來"""
    h, w = a.shape[:2]
    layer = Image.new('L', (w, h), 0)
    for ch, x, y, size, turn in marks:
        one = Image.new('L', (size * 2, size * 2), 0)
        ImageDraw.Draw(one).text((size, size), ch, font=ImageFont.truetype(font, size), fill=255, anchor='mm')
        one = one.rotate(turn, resample=Image.BICUBIC)
        layer.paste(255, (int(x - size), int(y - size)), one)
    m = np.asarray(layer.filter(ImageFilter.GaussianBlur(.8))).astype(float) / 255
    tone = light(a)
    grain = np.clip((tone - np.asarray(Image.fromarray(tone.astype('uint8')).filter(ImageFilter.GaussianBlur(9)))) / 40, -.14, .14)
    return blend(a, np.array(ink, float), m * np.clip(strength - grain, 0, 1))


def peach_wine():
    return write(load('peach-wine'), XING, [('待', 786, 400, 292, 3), ('好', 780, 660, 280, -3), ('日', 792, 905, 262, 2)], (30, 16, 14), .93)


def note():
    col = [('不', 250), ('走', 415), ('墨', 660), ('凌', 838)]
    return write(load('note'), KAI, [(c, 1120, y + 60, 176, 0) for c, y in col] + [('。', 1176, 590, 150, 0)], (44, 42, 50), .9)


def letter():
    """信封是墨色的，不是藍的：只動藍色的地方，符紙不動"""
    a = load('letter')
    m = np.clip((a[..., 2] - a[..., 0] - 2) / 10, 0, 1)
    g = light(a)[..., None]
    return blend(a, (g + (a[..., :3] - g) * .3) * np.array([.86, .86, .9]), m)


def enemy_list():
    """小說寫「一截短短的炭筆」：把木頭的顏色改成炭"""
    a = load('enemy-list')
    m = area(a.shape, [[(1229, 500), (1242, 512), (1258, 622), (1255, 690), (1172, 690), (1176, 612), (1216, 512)],
                       [(1168, 806), (1242, 812), (1234, 932), (1222, 950), (1195, 956), (1168, 948), (1160, 920)]])
    g = light(a)[..., None]
    return blend(a, 26 + g * .3 * np.array([1.02, 1, 1]), m)


def amulet_half():
    """撕開以後剩下的那一半：角落的小狐狸還在"""
    a = load('amulet')
    h, w = a.shape[:2]
    rng = np.random.default_rng(8)
    x = np.arange(w)
    edge = 925 + (x - 800) * .1
    for step, size in ((150, 30), (46, 15), (13, 6), (4, 2.5)):
        k = np.arange(0, w + step, step)
        edge = edge + np.interp(x, k, rng.uniform(-size, size, len(k)))
    k = np.arange(0, w + 24, 24)
    band = np.interp(x, k, rng.uniform(9, 26, len(k)))
    y = np.arange(h)[:, None]
    fibre = np.clip((edge + band - y) / 3, 0, 1)
    a = blend(a, np.array([252, 243, 216.]) + rng.normal(0, 4, (h, w, 1)), fibre)
    a[..., 3] *= np.clip(y - edge, 0, 1)
    return a


def bow_red():
    """第三十七章的紅色細布，布的紋路照舊"""
    a = load('bow')
    t = light(a)
    rgb = np.stack([np.interp(t, (40, 130, 215, 250), v) for v in ((52, 124, 184, 212), (6, 14, 30, 62), (12, 20, 36, 60))], -1)
    return blend(a, rgb, np.ones(a.shape[:2]))


MAKE = {
    **{n: (lambda n=n: load(n)) for n in ('lamp', 'bow', 'amulet', 'umbrella-old', 'umbrella-last', 'bracelet', 'peach-necklace')},
    'peach-wine': peach_wine, 'note': note, 'letter': letter, 'enemy-list': enemy_list, 'amulet-half': amulet_half, 'bow-red': bow_red,
}


def main(names):
    os.makedirs(OUT, exist_ok=True)
    for name in names or MAKE:
        im = Image.fromarray(np.clip(MAKE[name](), 0, 255).astype('uint8'), 'RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        for head, side, q in (('', 900, 84), ('s-', 300, 82)):
            k = side / max(im.size)
            f = os.path.join(OUT, f'{head}{name}.webp')
            im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f, 'WEBP', quality=q, method=6)
            print(f'{head}{name}', os.path.getsize(f) // 1024, 'KB', end='   ')
        print()


if __name__ == '__main__':
    main(sys.argv[1:])
