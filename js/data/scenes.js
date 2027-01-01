// 場景資料：走進一個地方時，畫面長什麼樣子、有什麼可以看
// 這裡只放「畫面」，文字都在 places.js、items.js、chapters.js，不要在這裡寫故事。
//   bg     背景圖 images/v3/s-代號.webp（用 tools/make_scenes.py 做）；不寫就是地點自己的代號
//   view   一開始看哪裡 [x%, y%, 放大幾倍]，可以省略；同一張圖給兩個地方用的時候，用這個分開
//   fx     環境動畫（js/ambience.js：snow blizzard rain petals white red leaves gold fireflies motes embers mist ripples thunder）
//   sound  環境音（breeze wind snow blizzard rain stream fall lake sea thunder night chimes lanterns）
//   sign   寫著地名的木牌放在圖上的哪裡 [x%, y%]
//   objs   可以看的東西，位置是圖上的 [x%, y%]：
//            s 第幾個小地方（places.js 的 spots，從 0 算）、b 第幾段介紹（body）、q 第幾句原文（quotes）、
//            to 走到另一個地方；label 是沒讀過會先藏起來的短名字，用原文裡的詞
//   items  信物放在哪裡 { 信物代號: [x%, y%] }；不寫就自己找空位
//   people 站在這裡的人 { c: 人物代號, at: 腳站在哪裡 [x%, y%], h: 多高（圖的百分之幾）, level: 讀到第幾章才看得到 }
//            until 讀到第幾章以後就不在這裡了；img 圖的檔名跟人物代號不一樣的時候才寫（石頭有小時候和老了兩張）
//            level 照原文寫：那一章這個人真的在這裡。昭昭在人間藏著耳朵和尾巴，所以人間不放昭昭；書生老了以後的地方也不放
//            人物圖用 tools/make_people.py 做，尺寸寫在最下面的 QQ.standing
//   later  讀到第幾章以後會變樣子：{ level: 37, bg: …, fx: … }，寫了的欄位換掉，其他照舊
//   need   還缺的素材（給阿知的清單，docs/V3缺少素材清單.md 用）
// 新增一個地點以後，這裡不寫也可以：背景會用地圖的那一塊，東西會自動排開。

window.QQ = window.QQ || {};

QQ.scenes = {
  // ───────────── 青丘 ─────────────
  chuxuepo: {
    view: [44, 50], fx: 'snow mist', sound: 'snow', sign: [77, 56],
    objs: [
      { s: 3, at: [36.7, 21.5] }, { s: 2, at: [52, 52] }, { s: 1, at: [43.5, 50] }, { s: 0, at: [57, 64] }, { s: 10, at: [24, 78] },
      { s: 7, at: [21, 28] }, { q: 0, at: [52, 31] }, { q: 1, at: [30, 49] },
      { to: 'shimen', label: '走進山門', at: [37, 41] },
    ],
    people: [{ c: 'laohu', at: [36.5, 82.5], h: 29, level: 1 }, { c: 'xiaosong', at: [52.5, 82.5], h: 23.5, level: 0 }, { c: 'sanshijie', at: [64, 80.5], h: 28, level: 3 }],
  },
  songtaoshan: { view: [46, 50], fx: 'snow', sound: 'wind', sign: [46, 85], objs: [{ b: 0, label: '針葉上的雪', at: [23, 40] }, { b: 1, label: '松濤山的影子', at: [55, 21] }, { q: 0, at: [48, 60] }] },
  'qingqiu-zhidian': { view: [44, 40], fx: 'mist thunder', sound: 'thunder', sign: [45, 79], objs: [{ b: 0, label: '山頂的雲', at: [36, 15] }, { to: 'baiyuetai', label: '往拜月台', at: [34, 42] }, { to: 'leijietai', label: '往雷劫台', at: [53.5, 17.5] }] },
  baiyuetai: {
    view: [44, 50], fx: 'motes mist', sound: 'night', sign: [55, 80],
    people: [{ c: 'laohu', at: [49.5, 71], h: 20, level: 34 }], // 每天晚上掃完路，上來看雲野那一點燈
    objs: [{ b: 0, label: '白玉石上的月光', at: [37, 67] }, { b: 1, label: '從台上往下看', at: [74, 63] }, { b: 2, label: '南邊那片霧', at: [77, 40] }, { b: 3, label: '雲海的盡頭', at: [85, 78] }, { b: 4, label: '一千零八階', at: [26.5, 82] }, { q: 0, at: [39, 22] }, { q: 1, at: [21, 47] }],
  },
  leijietai: { view: [55, 55], fx: 'thunder mist', sound: 'thunder', sign: [31, 85], objs: [{ s: 0, at: [74, 59] }, { b: 0, label: '石欄外面', at: [19, 76] }, { b: 1, label: '台的正中間', at: [52, 55] }, { b: 2, label: '雲裡', at: [70, 20] }, { q: 0, at: [36, 58] }] },
  shiqingxia: { view: [60, 45], fx: 'gold mist', sound: 'fall', sign: [70, 60], people: [{ c: 'moling', at: [64, 51.5], h: 20, level: 3 }], objs: [{ b: 0, label: '崖頂的老桃樹', at: [70, 20] }, { b: 1, label: '陡峭的崖邊', at: [27, 45] }, { q: 0, at: [50.5, 31] }] },
  yuejianyuan: { view: [43, 50], fx: 'motes', sound: 'night', sign: [50.5, 83], objs: [{ b: 0, label: '會唱歌的白兔', at: [46.5, 63] }, { b: 1, label: '靈氣最濃的草原', at: [33.5, 52] }] },
  xingdengxiang: {
    view: [50, 50], fx: 'embers', sound: 'lanterns', sign: [66, 80],
    objs: [{ s: 0, at: [90, 62] }, { s: 1, at: [29, 48] }, { s: 2, at: [12, 37] }, { s: 3, at: [68, 55] }, { s: 4, at: [38.5, 68] }, { b: 0, label: '白天的燈', at: [19, 15] }, { b: 1, label: '燈會那晚', at: [49.6, 22] }, { b: 2, label: '每年的燈會', at: [57, 41] }, { b: 3, label: '一百多年後的正月十五', at: [61.5, 66] }, { q: 0, at: [75, 42] }, { q: 1, at: [11, 77] }, { q: 2, at: [53.5, 55] }],
    people: [{ c: 'tanghulu-yeye', at: [29.5, 83.5], h: 23, level: 5 }, { c: 'xiaoyaoguai', at: [48, 83.5], h: 13, level: 30 }, { c: 'doufu-laobanniang', at: [78, 79.5], h: 28.5, level: 5 }],
  },
  daoxiangli: { view: [40, 50], fx: 'fireflies', sound: 'night', sign: [41, 80], objs: [{ b: 0, label: '往南的田', at: [60, 56] }, { b: 1, label: '稻草人', at: [17, 44] }] },
  yunqidu: { view: [35.5, 55], fx: 'mist leaves', sound: 'breeze', sign: [47, 85], people: [{ c: 'laochuangong', at: [28.5, 81.5], h: 28, level: 0 }], objs: [{ s: 0, at: [86, 33] }, { b: 0, label: '渡口的雲', at: [72, 78] }, { b: 1, label: '岸邊', at: [54, 86] }, { b: 2, label: '那片霧', at: [14, 42] }, { q: 0, at: [60.5, 65] }, { to: 'renjian', label: '搭老船公的雲，去人間', at: [28.5, 46.5] }] },
  'nanbian-yinglin': {
    view: [57, 55], fx: 'petals', sound: 'breeze', sign: [57, 84],
    later: { level: 20, bg: 'nanbian-yinglin-hut', view: [36, 55], sign: [31, 84] }, // 小屋是第二十章才搭的；兩張圖的位置一樣
    objs: [{ b: 0, label: '最深的樹洞', at: [66.5, 72] }, { b: 1, label: '櫻樹下的小屋', at: [29, 57] }, { q: 0, at: [50, 28] }],
    people: [{ c: 'zhaozhao', at: [43.5, 82], h: 25, level: 20 }],
  },
  gujingcun: { view: [40, 55], fx: 'petals', sound: 'stream', sign: [50, 82], objs: [{ b: 0, label: '白鬍子的老爺爺', at: [35.7, 59] }] },
  // ───────────── 雲野 ─────────────
  // 讀到第三十七章，遠遠就看得到昭昭家門口開了花；兩張圖的位置一樣
  yunye: { view: [40, 50], fx: 'leaves', sound: 'chimes', later: { level: 37, bg: 'yunye-bloom', fx: 'petals' }, objs: [{ b: 0, label: '這片草野', at: [58, 77] }, { b: 1, label: '不下雪的地方', at: [66, 40] }, { q: 0, at: [21, 54] }, { to: 'zhaozhao-jia', label: '往昭昭的家', at: [33.5, 68] }] },
  'zhaozhao-jia': {
    view: [48.8, 52], fx: 'leaves', sound: 'chimes', sign: [73, 85],
    people: [{ c: 'moling', at: [40.5, 81.5], h: 31, level: 30 }, { c: 'zhaozhao', at: [55.5, 81.5], h: 27, level: 1 }, { c: 'nuomi', at: [48, 83], h: 20.5, level: 29 }, { c: 'abo', at: [84.5, 81], h: 23.5, level: 11 }],
    later: { level: 37, bg: 'zhaozhao-jia-bloom', fx: 'petals' }, // 墨色櫻花第三十七章才開花；兩張圖的位置一樣，狐火不用改
    objs: [{ s: 0, at: [67.5, 57] }, { s: 1, at: [75.5, 61] }, { s: 2, at: [60, 34] }, { s: 3, at: [6.5, 41] }, { s: 4, at: [45, 57] }, { s: 5, at: [63, 66] }, { s: 6, at: [24.5, 53] }, { s: 7, at: [15.7, 48] }, { s: 8, at: [88.5, 46] }, { q: 0, at: [69, 74] }, { q: 1, at: [92, 66] }],
  },
  taolin: { view: [62, 50], fx: 'gold', sound: 'breeze', sign: [58, 71], people: [{ c: 'taolin-dashen', at: [72, 81.5], h: 30, level: 17 }], objs: [{ b: 0, label: '最大最紅的蜜桃', at: [39.3, 33] }, { b: 1, label: '一整個早上的桃子', at: [48, 77] }, { q: 0, at: [81, 45] }] },
  jinghu: { view: [50, 50], fx: 'ripples', sound: 'lake', sign: [57.5, 79], objs: [{ b: 0, label: '鏡湖邊', at: [24, 82] }, { b: 1, label: '湖邊的兩個人', at: [70, 50] }, { q: 0, at: [47, 60] }] },
  zhuyingpo: { view: [63, 45], fx: 'leaves fireflies', sound: 'night', sign: [56.5, 77], objs: [{ b: 0, label: '竹影坡上的月亮', at: [69.3, 14] }] },
  // ───────────── 人間 ─────────────
  liuduzhen: { view: [60, 48], fx: 'leaves', sound: 'stream', sign: [49, 62], people: [{ c: 'shusheng', at: [58.5, 66], h: 23, level: 9 }, { c: 'gaodian-daniang', at: [81.5, 66.5], h: 23, level: 10 }], objs: [{ s: 0, at: [23, 44] }, { s: 1, at: [86, 21] }, { s: 2, at: [91, 46] }, { s: 3, at: [64, 46] }, { b: 0, label: '人間的雨', at: [48, 15] }, { q: 0, at: [71, 66] }] },
  sangxi: {
    view: [50, 52], fx: 'leaves', sound: 'breeze', sign: [59.5, 73],
    later: { level: 25, bg: 'sangxi-snow', view: [46, 52], fx: 'snow', sound: 'snow' }, // 兩座墳和雪都是第二十五章的事；兩張圖的位置一樣
    objs: [{ s: 0, at: [40, 38] }, { s: 1, at: [57, 47] }, { b: 0, label: '老桑樹下的娘', at: [60.5, 60] }, { b: 1, label: '樹底下', at: [31.5, 75] }, { q: 0, at: [74, 28] }],
    people: [{ c: 'shusheng-niang', at: [51, 80.5], h: 24, level: 16, until: 25 }, { c: 'shitou', img: 'shitou-old', at: [43, 84], h: 25, level: 25 }], // 第二十五章的桑溪是很多很多年以後
    items: { bracelet: [23, 68], 'umbrella-last': [77, 50] },
  },
  xinghuacun: { view: [34, 50], fx: 'white', sound: 'breeze', sign: [45, 82], people: [{ c: 'shitou', img: 'shitou-child', at: [27, 81.5], h: 19, level: 19 }], objs: [{ s: 0, at: [35, 65] }, { s: 1, at: [15, 31] }, { s: 2, at: [75, 28] }, { b: 0, label: '搬來的那一年', at: [17, 84] }, { b: 1, label: '那年冬天', at: [53, 61] }, { b: 2, label: '第十二年的春天', at: [83, 63] }] },
  jingcheng: { view: [47.5, 45], fx: 'embers', sound: 'lanterns', sign: [57, 73], objs: [{ b: 0, label: '寄回杏花村的信', at: [38.5, 58] }, { q: 0, at: [70, 18] }] },
  'liehu-xiaowu': { view: [39, 45], fx: 'petals motes', sound: 'stream', sign: [35, 77], objs: [{ b: 0, label: '補過的茅草屋頂', at: [29.5, 35] }, { b: 1, label: '溪水中間的大石頭', at: [76, 74] }, { b: 2, label: '山路的岔口', at: [63, 57] }, { q: 0, at: [49.5, 26] }] },
  // ───────────── 遠方 ─────────────
  'beifang-bingyuan': { view: [61, 50], fx: 'blizzard', sound: 'blizzard', sign: [67, 82], people: [{ c: 'moling', at: [55, 82], h: 26, level: 32 }], objs: [{ s: 0, at: [72, 51] }, { s: 1, at: [80, 24] }, { b: 0, label: '一張床、一張桌子、一盞燈', at: [70.5, 66] }, { b: 1, label: '往北走的路上', at: [40, 70] }, { b: 2, label: '往北望', at: [19, 35] }, { q: 0, at: [33, 54] }], items: { letter: [58, 47] } },
  // ───────────── 只在地圖上的地名（小說裡沒有寫到） ─────────────
  shanchaling: { view: [62, 50], fx: 'red', sound: 'breeze', sign: [56, 79] },
  xiawuquan: { view: [58, 50], fx: 'mist', sound: 'fall', sign: [55, 78] },
  zhaoxiaan: { view: [38, 50], fx: 'petals ripples', sound: 'lake', sign: [43, 64] },
  cuihu: { view: [58, 50], fx: 'ripples', sound: 'lake', sign: [57, 66] },
  beichendao: { view: [56, 45], fx: 'motes ripples', sound: 'lake', sign: [59, 60] },
  cuihulin: { view: [38, 50], fx: 'leaves', sound: 'breeze', sign: [37, 74] },
  yinghuoxi: { view: [50, 50], fx: 'fireflies', sound: 'stream', sign: [40, 70] },
  tingyuting: { view: [62, 45], fx: 'rain', sound: 'rain', sign: [61, 53] },
  guhuaizhen: { view: [55, 45], fx: 'leaves', sound: 'breeze', sign: [56, 74] },
  donghai: { view: [39, 45], fx: 'ripples', sound: 'sea', sign: [46, 57] },
  chaoyinwan: { view: [60, 50], fx: 'ripples', sound: 'sea', sign: [54, 70] },
  fubeijiao: { view: [52, 42], fx: 'mist', sound: 'sea', sign: [46, 63] },
  mailangtian: { view: [62, 45], fx: 'leaves', sound: 'wind', sign: [65, 68] },
  fenglinggu: { view: [45, 45], fx: 'leaves mist', sound: 'chimes', sign: [40, 75] },
};

// 站在場景裡的人物圖 images/people/代號.webp（或 people 的 img）：size 圖的寬高，foot 腳底的影子在圖上的 [中間 x%, 多寬 %]（tools/make_people.py 會印出來）
QQ.standing = {
  zhaozhao: { size: [476, 900], foot: [53, 60] },
  moling: { size: [496, 900], foot: [43, 72] },
  nuomi: { size: [473, 900], foot: [49, 56] },
  laohu: { size: [419, 900], foot: [50, 88] },
  xiaosong: { size: [531, 900], foot: [48, 66] },
  laochuangong: { size: [591, 900] }, // 坐在雲上，沒有影子
  shusheng: { size: [407, 900], foot: [60, 52] },
  abo: { size: [486, 900], foot: [57, 83] },
  sanshijie: { size: [512, 900], foot: [35, 33] },
  'doufu-laobanniang': { size: [440, 900], foot: [45, 50] },
  'taolin-dashen': { size: [357, 900], foot: [49, 42] },
  'tanghulu-yeye': { size: [463, 760], foot: [47, 73] },
  xiaoyaoguai: { size: [966, 480], foot: [53, 93] },
  'shitou-child': { size: [253, 640], foot: [38, 53] },
  'shitou-old': { size: [425, 900], foot: [47, 60] },
  'shusheng-niang': { size: [285, 900], foot: [48, 48] },
  'gaodian-daniang': { size: [476, 900], foot: [49, 42] },
};
