# 做場景背景（images/v3/s-代號.webp）：地點場景、人物場景和功能頁用的全螢幕背景。
#
# 用法（在網站資料夾裡）：py tools/make_scenes.py [代號 …]      不寫代號就全部重做
# 原圖在桌面的「墨染櫻雪\AI原圖」（只讀，不會改到）。寬 1600 以上的大圖縮成 1800，順便做一張卷宗用的插畫；
# 還沒有大圖的（九宮格的一格只有 500 像素左右）放大到 1500、稍微銳利化。有新的大圖時，把 SRC 那一行換成新圖的路徑，再執行一次就好。
import glob
import os
import sys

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
V3 = os.path.join(MAPS, 'V3場景')
ALLEY = os.path.join(ART, '雲野微風Discord', '灯影百鬼夜行：星燈古巷.png')
KEY = os.path.join(ART, '橫幅與合照', '雪樱月下的狐仙灯会.png')
ATLAS = os.path.join(V2, 'source', 'region-atlas.png')


def cell(path, i, rows=((11, 334), (349, 669), (687, 1011))):
    cols = ((12, 503), (520, 1016), (1033, 1523))
    r, c = divmod(i, 3)
    return path, (cols[c][0], rows[r][0], cols[c][1], rows[r][1])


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
    # 阿知 2026-12-29 補的 V3 場景（2400×1600）
    **{n: (os.path.join(V3, n + '.png'), None) for n in (
        'liuduzhen', 'guhuaizhen', 'mailangtian', 'fenglinggu', 'shanchaling', 'tingyuting', 'xiawuquan',
        'zhaoxiaan', 'yinghuoxi', 'cuihulin', 'beichendao', 'chaoyinwan', 'fubeijiao')},
    # 昭昭的家：只取右邊。左邊那棵樹畫成全黑的，跟小說不一樣（粉色、花瓣邊緣有淡淡的墨色，種在籬笆門旁），而且第三十七章才開花
    'zhaozhao-jia': (os.path.join(V3, 'zhaozhao-jia.png'), (720, 490, 2400, 1600)),
}


def enlarge(im, width):
    """分幾次放大，每次補一點銳利度，水彩的筆觸才不會糊成一片；放大很多倍的少補一點，才不會出現白邊"""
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
        if box:
            im = im.crop(box)
        big = im.width >= 1600
        if big:
            place_pic(name, im)
            im = im.resize((1800, round(1800 * im.height / im.width)), Image.LANCZOS)
        else:
            im = enlarge(im, 1320 if im.width / im.height < 1.2 else 1500)
        out = os.path.join(OUT, f's-{name}.webp')
        mark(im).convert('RGB').save(out, 'WEBP', quality=74, method=5)
        total += os.path.getsize(out)
        print(name, im.size, os.path.getsize(out) // 1024, 'KB')
    print('合計', total // 1024, 'KB')


def place_pic(name, im):
    """卷宗用的插畫（images/places/）：同一張圖的小版"""
    im = im.resize((1200, round(1200 * im.height / im.width)), Image.LANCZOS)
    mark(im).convert('RGB').save(os.path.join(OUT, '..', 'places', name + '.webp'), 'WEBP', quality=80, method=6)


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
