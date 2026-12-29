# 做場景背景（images/v3/s-代號.webp）：地點場景、人物場景和功能頁用的全螢幕背景。
#
# 用法（在網站資料夾裡）：py tools/make_scenes.py [代號 …]      不寫代號就全部重做
# 原圖在桌面的「墨染櫻雪\AI原圖」（只讀，不會改到）。原圖一格只有 500 像素左右，這裡放大到 1500 像素寬、稍微銳利化，
# 網頁上再蓋一層宣紙紋路。有清楚的大圖（寬 1600 以上）時，把 SRC 那一行換成新圖的路徑，再執行一次就好。
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from to_webp import mark  # noqa: E402

OUT = os.path.join(HERE, '..', 'images', 'v3')
ART = r'C:\Users\User\Desktop\墨染櫻雪\AI原圖'
MAPS = os.path.join(ART, '青丘地圖與場景')
V2 = os.environ.get('QQ_V2', '')  # V2 素材包解開以後的 assets 資料夾；要重做五張區域風景的時候才需要
A = os.path.join(MAPS, '九景水墨幻境画卷.png')      # 青丘的九個地方
B = os.path.join(MAPS, '九景四时幻想山河卷.png')    # 雲野、人間、遠方的九個地方
WORLD = os.path.join(MAPS, '青丘幻境水彩奇境地图.png')
REN = os.path.join(MAPS, '雪岭与花溪幻想地图.png')
ALLEY = os.path.join(ART, '雲野微風Discord', '灯影百鬼夜行：星燈古巷.png')
KEY = os.path.join(ART, '橫幅與合照', '雪樱月下的狐仙灯会.png')
ATLAS = os.path.join(V2, 'source', 'region-atlas.png')


def cell(path, i, rows=((11, 334), (349, 669), (687, 1011))):
    cols = ((12, 503), (520, 1016), (1033, 1523))
    r, c = divmod(i, 3)
    return path, (cols[c][0], rows[r][0], cols[c][1], rows[r][1])


def around(path, x, y, w=330, h=220):
    """地圖上以 (x, y) 為中心切一塊"""
    im = Image.open(path)
    left = min(max(x - w // 2, 26), im.width - w - 26)
    top = min(max(y - h // 2, 26), im.height - h - 26)
    return path, (left, top, left + w, top + h)


SRC = {
    # 青丘（原本就有的風景）
    'songtaoshan': cell(A, 0), 'qingqiu-zhidian': cell(A, 1), 'shiqingxia': cell(A, 2),
    'yuejianyuan': cell(A, 3), 'daoxiangli': cell(A, 4), 'yunqidu': cell(A, 5),
    'nanbian-yinglin': cell(A, 6), 'gujingcun': cell(A, 7), 'leijietai': cell(A, 8),
    # 雲野、人間、遠方
    'yunye': cell(B, 0), 'taolin': cell(B, 1), 'jinghu': cell(B, 2), 'zhuyingpo': cell(B, 3), 'sangxi': cell(B, 4),
    'xinghuacun': cell(B, 5), 'jingcheng': cell(B, 6), 'liehu-xiaowu': cell(B, 7), 'beifang-bingyuan': cell(B, 8),
    # V2 素材包的區域風景
    'north-snow': (os.path.join(V2, 'regions', 'north-snow.webp'), None),
    'jade-peaks': (os.path.join(V2, 'regions', 'jade-peaks.webp'), None),
    'emerald-lake': (os.path.join(V2, 'regions', 'emerald-lake.webp'), None),
    'eastern-sea': (os.path.join(V2, 'regions', 'eastern-sea.webp'), None),
    'south-sakura': (os.path.join(V2, 'regions', 'south-sakura.webp'), None),
    # 星燈巷：昭昭的「星燈巷・每日一謎」（切掉上面的字）
    'xingdengxiang': (ALLEY, (0, 912, 1024, 1532)),
    # 還沒有自己風景的地方：先從地圖上切（木牌的位置在下面的 SIGN，會補成旁邊的風景）
    'zhaozhao-jia': (WORLD, (1100, 738, 1340, 898)),
    'liuduzhen': (REN, (1180, 262, 1500, 476)),
    'shanchaling': (WORLD, (1006, 45, 1291, 235)),
    'xiawuquan': (WORLD, (40, 240, 325, 430)),
    'zhaoxiaan': (WORLD, (288, 272, 525, 430)),
    'cuihulin': (WORLD, (160, 586, 392, 741)),
    'yinghuoxi': (WORLD, (890, 240, 1190, 440)),
    'tingyuting': (WORLD, (1120, 330, 1396, 514)),
    'guhuaizhen': (WORLD, (1130, 460, 1430, 660)),
    'mailangtian': (WORLD, (724, 625, 1000, 809)),
    'fenglinggu': (WORLD, (30, 664, 285, 834)),
}


# 地圖上的木牌：中心點和寬高（跟 js/data/map.js 一樣；人間地圖在原圖的右半邊，x 要加 784）
SIGN = {
    'zhaozhao-jia': (1222, 778, 120, 34), 'liuduzhen': (1372, 325, 130, 38), 'shanchaling': (1115, 112, 110, 38),
    'xiawuquan': (152, 373, 110, 38), 'zhaoxiaan': (415, 341, 110, 38), 'cuihulin': (255, 638, 110, 38),
    'yinghuoxi': (1062, 410, 100, 34), 'tingyuting': (1257, 424, 110, 38), 'guhuaizhen': (1257, 541, 110, 38),
    'mailangtian': (787, 717, 110, 38), 'fenglinggu': (128, 753, 110, 38),
}


def take_off(im, box, sign, half=4):
    """把木牌拿掉：從牌子的邊緣往裡面，一小塊一小塊找附近最像的風景補上（原圖不會改到）"""
    x, y, w, h = sign
    pad = 34
    left, top = max(box[0] - pad, 24), max(box[1] - pad, 24)
    right, bottom = min(box[2] + pad, im.width - 24), min(box[3] + pad, im.height - 24)
    a = np.asarray(im.crop((left, top, right, bottom)), dtype=np.float32).copy()
    hole = np.zeros(a.shape[:2], bool)
    hole[y - top - h // 2 - 7:y - top + h // 2 + 9, x - left - w // 2 - 8:x - left + w // 2 + 9] = True
    size = 2 * half + 1
    win = np.lib.stride_tricks.sliding_window_view
    ok = ~win(hole, (size, size)).any(axis=(2, 3))
    cy, cx = np.nonzero(ok)
    src = win(a.copy(), (size, size), axis=(0, 1))[cy, cx].reshape(len(cy), 3, -1).astype(np.float32)
    conf = (~hole).astype(np.float32)
    while hole.any():
        near = hole.copy()
        near[1:-1, 1:-1] &= ~(hole[:-2, 1:-1] & hole[2:, 1:-1] & hole[1:-1, :-2] & hole[1:-1, 2:])
        ys, xs = np.nonzero(near)
        gray = a.mean(2)
        best, at = -1, None
        for j, i in zip(ys, xs):
            c = conf[j - half:j + half + 1, i - half:i + half + 1]
            g = gray[j - half:j + half + 1, i - half:i + half + 1][c > 0]
            score = c.mean() * (12 + g.std())
            if score > best:
                best, at = score, (j, i)
        j, i = at
        part = (slice(j - half, j + half + 1), slice(i - half, i + half + 1))
        known = ~hole[part]
        t = a[part].transpose(2, 0, 1).reshape(3, -1)
        m = known.reshape(-1).astype(np.float32)
        d = (((src - t) ** 2) * m).sum(axis=(1, 2)) / m.sum()
        d += 0.012 * ((cy + half - j) ** 2 + (cx + half - i) ** 2)
        k = src[int(d.argmin())].reshape(3, size, size).transpose(1, 2, 0)
        fill = ~known
        a[part][fill] = k[fill]
        conf[part][fill] = conf[part].mean()
        hole[part] = False
    out = im.copy()
    out.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)), (left, top))
    return out


def enlarge(im, width):
    """分幾次放大，每次補一點銳利度，水彩的筆觸才不會糊成一片；放大很多倍的（從地圖切的）少補一點，才不會出現白邊"""
    amount = 70 if width / im.width < 3.5 else 28
    while im.width < width:
        w = min(width, round(im.width * 1.75))
        im = im.resize((w, round(im.height * w / im.width)), Image.BICUBIC)
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=amount, threshold=2))
    return im


def title():
    """主畫面的夜色：昭昭畫的「雪櫻月下的狐仙燈會」，電腦一張、手機一張"""
    im = Image.open(KEY).convert('RGB')
    mark(im).convert('RGB').save(os.path.join(OUT, 'title-night.webp'), 'WEBP', quality=82, method=6)
    mark(im.crop((826, 0, 1566, 941))).convert('RGB').save(os.path.join(OUT, 'title-m-night.webp'), 'WEBP', quality=82, method=6)


def main(names):
    os.makedirs(OUT, exist_ok=True)
    if not names or 'title' in names:
        title()
        names = [n for n in names if n != 'title']
        if not names and len(sys.argv) > 1:
            return
    total = 0
    for name in names or SRC:
        path, box = SRC[name]
        if not os.path.exists(path):
            print(name, '找不到原圖，跳過：', path)
            continue
        im = Image.open(path).convert('RGB')
        if name in SIGN:
            im = take_off(im, box, SIGN[name])
        if box:
            im = im.crop(box)
        square = im.width / im.height < 1.2
        im = enlarge(im, 1320 if square else 1500)
        out = os.path.join(OUT, f's-{name}.webp')
        mark(im).convert('RGB').save(out, 'WEBP', quality=74, method=5)
        total += os.path.getsize(out)
        print(name, im.size, os.path.getsize(out) // 1024, 'KB')
    print('合計', total // 1024, 'KB')


def thumbs():
    """探索手帳用的圓印：每張風景裁成 168×168"""
    for f in glob.glob(os.path.join(OUT, 's-*.webp')):
        im = Image.open(f).convert('RGB')
        s = min(im.size)
        x, y = (im.width - s) // 2, int((im.height - s) * .45)
        im.crop((x, y, x + s, y + s)).resize((168, 168), Image.LANCZOS).save(os.path.join(OUT, 't-' + os.path.basename(f)[2:]), 'WEBP', quality=78, method=6)


if __name__ == '__main__':
    if sys.argv[1:] != ['thumbs']:
        main(sys.argv[1:])
    thumbs()
