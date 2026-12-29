// 場景資料：走進一個地方時，畫面長什麼樣子、有什麼可以看
// 這裡只放「畫面」，文字都在 places.js、items.js、chapters.js，不要在這裡寫故事。
//   bg     背景圖 images/v3/s-代號.webp（用 tools/make_scenes.py 做）；不寫就是地點自己的代號
//   view   一開始看哪裡 [x%, y%, 放大幾倍]，可以省略；同一張圖給兩個地方用的時候，用這個分開
//   fx     環境動畫（js/ambience.js：snow blizzard rain petals white red leaves fireflies motes embers mist ripples thunder）
//   sound  環境音（breeze wind snow blizzard rain stream fall lake sea thunder night chimes lanterns）
//   sign   背景是從地圖切的：木牌在圖上的位置 [x%, y%]
//   objs   可以看的東西，位置是圖上的 [x%, y%]：
//            s 第幾個小地方（places.js 的 spots，從 0 算）、b 第幾段介紹（body）、q 第幾句原文（quotes）、
//            to 走到另一個地方；label 是沒讀過會先藏起來的短名字，用原文裡的詞
//   need   還缺的素材（給阿知的清單，docs/V3缺少素材清單.md 用）
// 新增一個地點以後，這裡不寫也可以：背景會用地圖的那一塊，東西會自動排開。

window.QQ = window.QQ || {};

QQ.scenes = {
  // ───────────── 青丘 ─────────────
  chuxuepo: {
    bg: 'north-snow', view: [55, 45], fx: 'snow mist', sound: 'snow',
    objs: [
      { s: 3, at: [68, 24] }, { s: 2, at: [65, 48] }, { s: 1, at: [77, 63] }, { s: 0, at: [87, 84] }, { s: 10, at: [40, 80] },
      { s: 7, at: [30, 27] }, { q: 0, at: [19, 60] }, { q: 1, at: [45, 52] },
      { to: 'shimen', label: '走進山門', at: [55, 34] },
    ],
  },
  songtaoshan: { view: [40, 45], fx: 'snow', sound: 'wind', objs: [{ b: 0, label: '針葉上的雪', at: [20, 34] }, { b: 1, label: '松濤山的影子', at: [66, 26] }, { q: 0, at: [47, 62] }] },
  'qingqiu-zhidian': { view: [45, 40], fx: 'mist thunder', sound: 'thunder', objs: [{ b: 0, label: '山頂的雲', at: [44, 17] }, { to: 'baiyuetai', label: '往拜月台', at: [22, 60] }, { to: 'leijietai', label: '往雷劫台', at: [76, 54] }] },
  baiyuetai: {
    bg: 'jade-peaks', view: [50, 48], fx: 'motes mist', sound: 'night',
    objs: [{ b: 0, label: '白玉石上的月光', at: [49, 68] }, { b: 1, label: '從台上往下看', at: [84, 60] }, { b: 2, label: '南邊那片霧', at: [88, 42] }, { b: 3, label: '雲海的盡頭', at: [79, 80] }, { b: 4, label: '一千零八階', at: [22, 80] }, { q: 0, at: [60, 26] }, { q: 1, at: [29, 50] }],
  },
  leijietai: { view: [50, 55], fx: 'thunder mist', sound: 'thunder', objs: [{ s: 0, at: [83, 62] }, { b: 0, label: '石欄外面', at: [18, 60] }, { b: 1, label: '台的正中間', at: [50, 54] }, { b: 2, label: '雲裡', at: [70, 18] }, { q: 0, at: [33, 72] }] },
  shiqingxia: { view: [55, 42], fx: 'petals mist', sound: 'fall', objs: [{ b: 0, label: '崖頂的老桃樹', at: [76, 24] }, { b: 1, label: '陡峭的崖邊', at: [58, 45] }, { q: 0, at: [30, 58] }] },
  yuejianyuan: { view: [45, 50], fx: 'motes', sound: 'night', objs: [{ b: 0, label: '會唱歌的白兔', at: [55, 68] }, { b: 1, label: '靈氣最濃的草原', at: [27, 58] }] },
  xingdengxiang: {
    view: [50, 50], fx: 'embers', sound: 'lanterns',
    objs: [{ s: 0, at: [89, 62] }, { s: 1, at: [74, 47] }, { s: 2, at: [10, 60] }, { s: 3, at: [60, 74] }, { s: 4, at: [31, 72] }, { b: 0, label: '白天的燈', at: [22, 22] }, { b: 1, label: '燈會那晚', at: [48, 17] }, { b: 2, label: '每年的燈會', at: [66, 25] }, { b: 3, label: '一百多年後的正月十五', at: [47, 56] }, { q: 0, at: [36, 44] }, { q: 1, at: [21, 45] }, { q: 2, at: [83, 32] }],
  },
  daoxiangli: { view: [45, 50], fx: 'fireflies', sound: 'night', objs: [{ b: 0, label: '往南的田', at: [62, 62] }, { b: 1, label: '稻草人', at: [15, 42] }] },
  yunqidu: { view: [60, 55], fx: 'mist leaves', sound: 'breeze', objs: [{ s: 0, at: [83, 30] }, { b: 0, label: '渡口的雲', at: [70, 74] }, { b: 1, label: '岸邊', at: [50, 84] }, { b: 2, label: '那片霧', at: [22, 47] }, { q: 0, at: [54, 62] }, { to: 'renjian', label: '搭老船公的雲，去人間', at: [33, 68] }] },
  'nanbian-yinglin': { view: [45, 50], fx: 'petals', sound: 'breeze', objs: [{ b: 0, label: '最深的樹洞', at: [73, 62] }, { b: 1, label: '櫻樹下的小屋', at: [32, 54] }, { q: 0, at: [50, 28] }] },
  gujingcun: { view: [40, 55], fx: 'mist petals', sound: 'stream', objs: [{ b: 0, label: '白鬍子的老爺爺', at: [36, 66] }] },
  // ───────────── 雲野 ─────────────
  yunye: { view: [40, 50], fx: 'leaves', sound: 'chimes', objs: [{ b: 0, label: '這片草野', at: [58, 66] }, { b: 1, label: '不下雪的地方', at: [66, 34] }, { q: 0, at: [30, 52] }, { to: 'zhaozhao-jia', label: '往昭昭的家', at: [12, 44] }] },
  'zhaozhao-jia': {
    view: [48, 55], fx: 'petals', sound: 'chimes', sign: [50.8, 25], need: true,
    objs: [{ s: 0, at: [16, 74] }, { s: 1, at: [29, 47] }, { s: 2, at: [79, 50] }, { s: 3, at: [89, 32] }, { s: 4, at: [51, 62] }, { s: 5, at: [84, 74] }, { s: 6, at: [40, 74] }, { s: 7, at: [17, 55] }, { s: 8, at: [66, 80] }, { q: 0, at: [7, 57] }, { q: 1, at: [70, 38] }],
  },
  taolin: { view: [40, 45], fx: 'petals leaves', sound: 'breeze', objs: [{ b: 0, label: '最大最紅的蜜桃', at: [22, 24] }, { b: 1, label: '一整個早上的桃子', at: [43, 78] }, { q: 0, at: [66, 52] }] },
  jinghu: { view: [50, 50], fx: 'ripples', sound: 'lake', objs: [{ b: 0, label: '鏡湖邊', at: [18, 76] }, { b: 1, label: '湖邊的兩個人', at: [79, 64] }, { q: 0, at: [48, 58] }] },
  zhuyingpo: { view: [50, 50], fx: 'leaves fireflies', sound: 'night', objs: [{ b: 0, label: '竹影坡上的月亮', at: [69, 20] }] },
  // ───────────── 人間 ─────────────
  liuduzhen: { view: [50, 55], fx: 'rain mist', sound: 'rain', sign: [60, 29], need: true, objs: [{ s: 0, at: [48, 63] }, { s: 1, at: [84, 46] }, { s: 2, at: [64, 53] }, { s: 3, at: [40, 46] }, { b: 0, label: '人間的雨', at: [22, 40] }, { q: 0, at: [75, 66] }] },
  sangxi: { view: [40, 50], fx: 'snow', sound: 'snow', objs: [{ s: 0, at: [32, 34] }, { s: 1, at: [70, 48] }, { b: 0, label: '老桑樹下的娘', at: [54, 60] }, { b: 1, label: '樹底下', at: [40, 76] }, { q: 0, at: [84, 66] }] },
  xinghuacun: { view: [45, 50], fx: 'white', sound: 'breeze', objs: [{ s: 0, at: [36, 54] }, { s: 1, at: [16, 30] }, { s: 2, at: [82, 24] }, { b: 0, label: '搬來的那一年', at: [58, 74] }, { b: 1, label: '那年冬天', at: [66, 48] }, { b: 2, label: '第十二年的春天', at: [88, 58] }] },
  jingcheng: { view: [50, 50], fx: 'embers', sound: 'lanterns', objs: [{ b: 0, label: '寄回杏花村的信', at: [48, 58] }, { q: 0, at: [74, 40] }] },
  'liehu-xiaowu': { view: [40, 50], fx: 'petals motes', sound: 'stream', objs: [{ b: 0, label: '補過的茅草屋頂', at: [22, 34] }, { b: 1, label: '溪水中間的大石頭', at: [62, 72] }, { b: 2, label: '山路的岔口', at: [84, 48] }, { q: 0, at: [45, 28] }] },
  // ───────────── 遠方 ─────────────
  'beifang-bingyuan': { view: [55, 50], fx: 'blizzard', sound: 'blizzard', objs: [{ s: 0, at: [70, 58] }, { s: 1, at: [77, 22] }, { b: 0, label: '一張床、一張桌子、一盞燈', at: [58, 74] }, { b: 1, label: '往北走的路上', at: [38, 60] }, { b: 2, label: '往北望', at: [18, 34] }, { q: 0, at: [30, 46] }] },
  // ───────────── 只在地圖上的地名（小說裡沒有寫到） ─────────────
  shanchaling: { fx: 'red', sound: 'breeze', sign: [38.2, 35.3], need: true },
  xiawuquan: { fx: 'mist', sound: 'fall', sign: [39.3, 70], need: true },
  zhaoxiaan: { view: [50, 50], fx: 'petals ripples', sound: 'lake', sign: [53.6, 43.7], need: true },
  cuihu: { bg: 'emerald-lake', view: [50, 62], fx: 'ripples', sound: 'lake', objs: [{ sign: true, at: [40, 68] }] },
  beichendao: { bg: 'emerald-lake', view: [58, 40, 1.35], fx: 'motes ripples', sound: 'lake', objs: [{ sign: true, at: [58, 50] }], need: true },
  cuihulin: { fx: 'leaves', sound: 'breeze', sign: [40.9, 33.5], need: true },
  yinghuoxi: { fx: 'fireflies', sound: 'stream', sign: [57.3, 85], need: true },
  tingyuting: { fx: 'rain', sound: 'rain', sign: [49.6, 51], need: true },
  guhuaizhen: { fx: 'leaves', sound: 'breeze', sign: [42.3, 40.5], need: true },
  donghai: { bg: 'eastern-sea', view: [60, 40], fx: 'mist', sound: 'sea', objs: [{ sign: true, at: [70, 45] }] },
  chaoyinwan: { bg: 'eastern-sea', view: [38, 28, 1.3], fx: 'mist ripples', sound: 'sea', objs: [{ sign: true, at: [52, 32] }], need: true },
  fubeijiao: { bg: 'eastern-sea', view: [40, 84, 1.3], fx: 'motes', sound: 'sea', objs: [{ sign: true, at: [44, 78] }], need: true },
  mailangtian: { fx: 'leaves', sound: 'wind', sign: [22.8, 50], need: true },
  fenglinggu: { fx: 'leaves mist', sound: 'chimes', sign: [38.4, 52.3], need: true },
};
