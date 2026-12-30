# 做場景背景（images/v3/s-代號.webp）：地點場景、人物場景和功能頁用的全螢幕背景。
#
# 用法（在網站資料夾裡）：py tools/make_scenes.py [代號 …]      不寫代號就全部重做
# 原圖在桌面的「墨染櫻雪\AI原圖」（只讀，不會改到）。寬 1600 以上的大圖縮成 1800，順便做一張卷宗用的插畫；
# 比較小的圖放大到 1500、稍微銳利化。新的大圖放進 V3場景 資料夾，把代號加到 SRC，再執行一次就好。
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
V3 = os.path.join(MAPS, 'V3場景')
KEY = os.path.join(ART, '橫幅與合照', '雪樱月下的狐仙灯会.png')


SRC = {
    # 阿知 2026-12-29～30 補的 V3 場景（2400×1600）
    **{n: (os.path.join(V3, n + '.png'), None) for n in (
        'liuduzhen', 'guhuaizhen', 'mailangtian', 'fenglinggu', 'shanchaling', 'tingyuting', 'xiawuquan',
        'zhaoxiaan', 'yinghuoxi', 'cuihulin', 'beichendao', 'chaoyinwan', 'fubeijiao',
        'chuxuepo', 'baiyuetai', 'xingdengxiang', 'yunye', 'yunye-bloom',
        'yunqidu', 'leijietai', 'xinghuacun', 'daoxiangli', 'beifang-bingyuan',
        'taolin', 'jinghu', 'zhuyingpo', 'jingcheng', 'liehu-xiaowu', 'cuihu', 'donghai',
        'sangxi', 'sangxi-snow',  # snow：第二十五章，下雪、樹底下有兩座墳
        'songtaoshan', 'qingqiu-zhidian', 'shiqingxia', 'yuejianyuan', 'gujingcun',
        'nanbian-yinglin', 'nanbian-yinglin-hut',  # hut：第二十章搭了小屋以後的樣子
        'zhaozhao-jia', 'zhaozhao-jia-bloom')},  # bloom：第三十七章櫻花開了以後的樣子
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
