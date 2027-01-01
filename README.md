# 墨染櫻雪・青丘地圖

把《墨染櫻雪》的青丘搬進網頁：可以點的地圖、地點介紹和插畫、角色、跟每個地點有關的章節。

> © 2026 昭昭⋆.˚✮ 版權所有。本網站的內容、版面設計與程式，以及《墨染櫻雪》的小說文字、角色、插畫、地圖、表情貼與周邊設計，
> 著作權皆屬作者所有；未經同意，請勿轉載、複製、修改或商業使用。詳見 [LICENSE](LICENSE)。

## 怎麼打開

雙擊 `index.html`，用瀏覽器打開就可以了，不需要伺服器或資料庫。
（字型會從 Google Fonts 下載；沒有網路時會改用電腦內建的明體，版面一樣能看。）

## 資料夾

```
qingqiu_website/
├─ index.html          主畫面＋青丘地圖＋地點場景（同一頁的三個樣子，看網址決定；場景是 index.html?place=地點代號）
├─ place.html          卷宗：一個地點的完整資料，網址是 place.html?id=地點代號
├─ journal.html        探索手帳：走過的地方、讀過的章節、收藏
├─ characters.html     角色
├─ chapters.html       章節（依卷排列）
├─ timeline.html       時間軸（照故事真正發生的順序，四場雪）
├─ items.html          信物（重要的東西）
├─ lore.html           青丘小百科（修行和世界規則）
├─ css/style.css       每一頁共用的樣式（顏色、玉佩、羅盤、卷軸、防劇透、糯米、播放器）
├─ css/world.css       只有 index.html 用：主畫面、地圖、地點場景、對話框、開場
├─ css/pages.css       人物、章節、時間軸、信物、小百科、名句、樂曲、番外、周邊、手帳的樣子
├─ js/
│  ├─ data/            ★ 內容都在這裡，平常只要改這幾個檔
│  │  ├─ places.js     地區、地點、小地方、插畫
│  │  ├─ characters.js 角色
│  │  ├─ chapters.js   卷、章節、每章發生在哪裡、誰出場
│  │  ├─ timeline.js   時間軸
│  │  ├─ items.js      信物
│  │  ├─ lore.js       青丘小百科
│  │  ├─ map.js        地圖圖檔和「可以點的地方」座標
│  │  └─ scenes.js     每個地點場景的背景、動畫、聲音，和狐火放在哪裡（只有畫面，沒有故事）
│  │  （角色關係圖在 characters.js 最下面的 QQ.relations）
│  ├─ boot.js          放在 <head> 最先跑：白天／夜色、動畫開關、要不要播開場
│  ├─ common.js        共用小工具（防劇透、搜尋、羅盤、卷軸、看大圖…）
│  ├─ ambience.js      環境動畫（雪、花瓣、雨、螢火…）和環境音
│  ├─ guide.js         糯米導遊（每一頁都有）
│  ├─ player.js        右上角的樂曲
│  ├─ world.js         主畫面和青丘地圖（鏡頭、找地點、轉場、一章一章看）
│  ├─ scene.js         地點場景和對話框；spots.js 決定一個地方有哪些東西可以看
│  └─ 其他             一頁一個（place、characters、chapters、timeline、items、lore、quotes、music、au、merch、journal）
├─ images/             從「墨染櫻雪\插畫」複製出來的縮小版，轉成 WebP（原檔沒動）
│  ├─ v3/              場景背景 s-*、手帳的圓印 t-*、夜色主畫面、卷軸和紙籤的框（用 tools/make_scenes.py 做）
│  ├─ people/          站在場景裡的人物，背景透明（用 tools/make_people.py 做）
│  ├─ items/           信物的物件圖，s-* 是小圖（用 tools/make_items.py 做）
│  ├─ v2/              2026-12 V2 改版的素材（阿知做的：主視覺 hero、頁尾 foot、介面圖示 i-*、六張風景 r-*；night 是夜色版）
│  └─ icons/           小圖示：從「糯米\表情符號」複製的會動 GIF，轉成會動的 WebP（原檔沒動）
└─ tools/             to_webp.py 把新圖轉成 WebP；make_scenes.py 做場景背景；make_items.py 做信物的圖；make_people.py 做站在場景裡的人物；make_portraits.py 做人物誌的半身圖；make_sitemap.mjs 更新 sitemap
```

## 常做的事

**寫好新的一章**：打開 `js/data/chapters.js`，找到那一章，把 `written: false` 改成 `true`，
在 `places` 加上發生的地點，例如 `{ id: 'chuxuepo', spot: '第四十三階', what: '這一章在這裡發生的事' }`，
在 `characters` 加上出場角色的代號。地點頁和角色頁會自動多出這一章。
`places` 請照這一章出現的順序寫：章節頁的「在地圖上看」會打開首頁地圖（`index.html?ch=章號`），照這個順序標 1、2、3。
人間的地方會標在人間地圖；初雪坡的小地方（`spot`）如果師門圖上有木牌，也會標在師門圖。

**換地圖**：把新圖放到 `images/map/`，改 `js/data/map.js` 的 `image`、`width`、`height`，
再用小畫家打開圖，滑鼠移到每個木牌中間，看左下角的座標填進 `x`、`y`。
網址加上 `?debug=1`（`index.html?debug=1`）可以看到每個可以點的範圍。

**地點代號**：在 `js/data/places.js` 裡每個地點的 `id`，例如初雪坡是 `chuxuepo`。

**換場景的背景**：把新圖的路徑寫進 `tools/make_scenes.py` 的 `SRC`，執行 `py tools/make_scenes.py 地點代號`；狐火的位置在 `js/data/scenes.js`。還缺哪些圖，看 `docs/V3缺少素材清單.md`。

**讓人物站進場景**：在 `js/data/scenes.js` 的地點加 `people`，寫人物代號、腳站在哪裡、多高、讀到第幾章才看得到。只放原文裡那一章真的在那裡的人；昭昭在人間藏著耳朵和尾巴，所以人間不放昭昭。後來不在那裡了，加 `until`（讀到第幾章以後就不見）；同一個人有兩張圖，用 `img` 寫檔名。

**換信物的圖**：把透明 PNG 放進原圖資料夾，加到 `tools/make_items.py` 的 `MAKE`，執行 `py tools/make_items.py 代號`，再到 `js/data/items.js` 寫 `pic`。後來樣子變了的寫在 `later`，讀到那一章才會換。

**防劇透**：讀者第一次來，糯米會請他選讀到第幾章，右上角的書籤可以改。比那一章後面的內容會變成「只看這段」；點了只會打開那一段，不會改到讀到哪裡。
資料裡的 `ch`（章節）或 `level`（讀到第幾章才知道）決定一段內容什麼時候出現：
- 段落寫成 `{ level: 25, text: '…' }`；只寫字串 = 序章就知道。
- 事實寫成 `['化形', '第二十八章…', 28]`。
- 圖片可以加 `spoiler: 29`（圖裡畫到第二十九章的劇情）。
- 地點的 `safe: { level, tagline, where }`：還沒讀到時改用這個比較安全的介紹。
寫好新的一章時，新的段落記得標上章節。

**風景圖和小地圖**：地點的風景圖在 `images/places/`（`places.js` 的 `art`）；師門圖和人間地圖在 `images/map/`，可以點的位置在 `js/data/map.js` 的 `QQ.subMaps`。生成指令在 `docs/地點插畫與地圖指令.md`。

**小圖示**：資料裡的 `icon: 'lantern'` 就是 `images/icons/lantern.webp`。想換圖示，從 `糯米\表情符號\圖示\會動的`（或 `糯米表情\會動的`）複製一個 GIF 進 `images/icons/`，照下面「放新圖」轉成 WebP，再把 `icon` 改成它的檔名。

**放新圖**：網站的圖都是 WebP（比 JPG / GIF 小一半左右，畫質看不出差別，會動的圖轉完還是會動），手機用行動網路打開比較快。
新圖放進 `images/` 對應的資料夾後，在網站資料夾執行 `python tools/to_webp.py --mark images/scenes/新的圖.jpg`（要用有 Pillow 的 Python，例如 Anaconda；`--mark` 會在右下角印上著作權浮水印，小圖示不用加），
資料裡的路徑寫 `.webp`，確認網頁上看起來沒問題，再把原本的 JPG / GIF 刪掉。
例外：分享卡片 `images/og/` 要維持 JPG，網站小圖示 `favicon` 維持 PNG（有些 App 不吃 WebP）。

**選單**：在 `js/common.js`。按「羅盤」展開的那一排掛籤是 `QQ.nav`，下面的小路是 `QQ.more`。加新頁面放進 `QQ.nav` 就好。畫面上固定的四顆玉佩（回去、書籤、羅盤、樂曲）在 `renderHud()`、`setupProgress()` 和 `js/player.js`。

**搜尋**：右上角的放大鏡，會搜地點、角色、章節、信物、名句、小百科；只找讀者讀到的章節。新資料不用另外登記，會自動被搜到。

**周邊「想要這個」**：每按一次，GoatCounter 後台會多一筆事件，名稱是 `want-角色-種類`（例如 `want-moling-plush`），在 https://jiayi.goatcounter.com 看。同一台裝置每款只算一次。

**番外・現代校園**：圖和標題在 `js/data/au.js`。

**KadoKado 上架新的一章**：不用手動改了。GitHub 每天下午（台灣時間 14:20，17:20、21:20 再各看一次）會自動跑 `.github/workflows/kado.yml`
（這個檔案是在 GitHub 網頁上建立的，因為電腦上的 GitHub 登入沒有權限改排程檔；要改排程時，也請在 GitHub 網頁上改）：
用 `tools/update_kado.mjs` 去 KadoKado 抓已經上架的章節，把編號寫進 `js/data/chapters.js` 的 `kado:`，有新章節就自己提交。
章節頁會多一顆「去 KadoKado 讀這一章」，首頁的「KadoKado 上架到第幾章」也會跟著更新。想馬上更新，到 GitHub 的 Actions 分頁按「Run workflow」。
全書在 2026-11-04 上架完畢，下面這個電腦排程已經在 2026-11-05 停用（工作排程器裡還留著，要用時按「啟用」）。
GitHub 的排程常常晚 5 小時左右才跑，所以昭昭的電腦上另外有一個 Windows 工作排程「青丘地圖 KadoKado 章節更新」，每天 14:05、14:40 跑 `tools/auto_kado.ps1`
（電腦沒開的話，開機後補跑）。它在 `%USERPROFILE%\.qingqiu-kado\qingqiu_website` 這個只給排程用的資料夾裡做事，不會動到桌面上的網站；紀錄在 `%USERPROFILE%\.qingqiu-kado\log.txt`。
GitHub 的排程留著當備援：電腦那天沒開，晚上還是會補上。
因為 GitHub 會自己提交，**在電腦上改網站之前，先 `git pull` 把它的提交拿回來**，推上去才不會被擋。

**首頁的「最近更新」**：寫在 `js/data/updates.js`，新的放最上面，顯示在主畫面的「青丘之外」裡（最新三筆）。這裡每個人都看得到，不要寫劇情。

**分享卡片**：每一頁 `<head>` 裡的 `og:` 設定，圖片在 `images/og/`（1200×630，只用不劇透的圖）。Discord 會快取卡片，改了以後要過一陣子才會更新。

**音樂**：`music.html`，曲子和歌詞寫在 `js/data/music.js`，聲音檔放在 `music/`（.m4a），封面在 `images/music/`。
加新曲子：把聲音檔放進 `music/`，在 `music.js` 多加一首（有歌詞就照段落寫 `lyrics`；上傳到 YouTube 後填 `youtube`，歌旁邊就會出現「在 YouTube 聽」）。播放器要按了才會下載，手機不會一打開就耗流量；一次只會播一首。
如果拿到的是影片檔（例如從 LINE 存下來的 .mp4），聲音要先從影片裡拿出來，檔案會小很多。
每一頁右上角的「樂曲」在 `js/player.js`：播 `music.js` 裡的曲子，播完接下一首，可以調音量。**不會自己開始播**，要讀者按了播放才有聲音。
音樂在播的時候點網站裡的連結，不會整頁重新載入：新的一頁會放進蓋滿畫面的外框（iframe），播放器留在外面，所以換頁音樂不會斷（網址、標題、上一頁都照常）。
音樂沒在播時照一般方式換頁；重新整理頁面時會從記住的地方接著播（iPhone 要點一下）。

**版面（V3，2026-12 改版）**：可以走進去的 2D 世界，水墨、宣紙、玉石青；改了什麼、測試結果在 `docs/V3改版紀錄.md`（素材的來源在 `docs/V2改版紀錄.md`）。
- 每一頁都是滿版的一個房間（`<main class="room">`），整頁不捲動；長的資料放進卷軸（`QQ.openScroll`）或房間裡自己捲的地方。只有 `place.html`（卷宗）和 404 是一般的長頁。
- **背景、環境動畫、聲音**：`body` 的 `data-fx`、`data-sound`，或 `js/ambience.js` 的 `QQ.stage(背景, 動畫, 聲音)`。環境音預設關著。
- **顏色**都在 `css/style.css` 最上面：`:root` 是白天，`[data-q-theme="night"]` 是夜色。預設白天，讀者在羅盤裡換，會記在這台電腦（`localStorage` 的 `qingqiu.v2`）。加新的顏色時兩邊都要寫，文字和底色的對比至少 4.5：1。
- **主畫面、地圖、場景是同一頁**，看網址決定：`index.html` 主畫面（`#places` 所有地點、`#outside` 青丘之外會展開卷軸，`#people` 會去人物誌）、`#map` 青丘地圖、`?map=renjian` 人間地圖、`?map=shimen` 師門圖、`?place=地點代號` 走進那個地方的場景、`?ch=章號` 一章一章看。上一頁、重新整理、把網址傳給別人都會回到同一個畫面。
- **地圖座標**直接用 `js/data/map.js` 的原圖像素，圖和狐火在同一層一起移動縮放，不用另外換算。粉色狐火是小說裡的地方，藍色是地圖上才有的地名。
- **開場**只有第一次來才播，網址加 `?intro` 可以重看。`<html>` 上面會掛 `intro` 這個 class，所以 css 要寫 `body .intro`，只寫 `.intro` 會把整頁藏起來。
- **糯米**在左下角，羅盤裡的「糯米提示」可以關。她只講畫面怎麼用、不講劇情：每一頁的提示在 `js/guide.js` 的 `LINES`，第一次來的介紹在 `STEPS`。
- 每一頁要有：`<head>` 裡的 `css/style.css`、`js/boot.js`，接著是 `defer` 的資料檔、`common.js`、`ambience.js`、`player.js`、`guide.js`、那一頁自己的程式（順序不能換）；`body` 要有 `data-page`。
- 改了 css 或 js 要讓大家馬上看到新的，就把每一頁的 `?v=12` 一起加一號（每一頁都要同一個數字）。
- **不要讓它變卡**：會動的東西只動 `transform` 和 `opacity`，不要用 `filter: blur`、`drop-shadow`、`backdrop-filter`、`mix-blend-mode`；看不到的時候要停下來。羅盤裡可以關掉動畫，系統設定「減少動態」的人預設就是關的。

**讓 Google 找得到**：
- 每一頁的 `<title>`、`description`、`canonical` 都不一樣；地點頁由 `js/place.js` 的 `setSeo()` 依 `?id=` 設定，只用不劇透的介紹（`safe` 或序章就出現的地點）。
- `sitemap.xml` 和首頁給搜尋引擎看的地點清單是 `node tools/make_sitemap.mjs` 產生的：**新增頁面或地點以後，執行一次再推上去**。
- `robots.txt` 寫了 sitemap 的位置（GitHub Pages 的專案網站，Google 主要是從 Search Console 拿到 sitemap）。
- Google Search Console 的驗證 meta 標籤放在 `index.html` 的 `<head>`。

**網路安全**：每一頁 `<head>` 最上面的 `Content-Security-Policy` 只准載入網站自己、GoatCounter 和 Google 字型的東西。
要加新的外部程式、字型或圖片網址時，每一頁的這一行都要一起加，不然會被擋掉。GoatCounter 用固定版本加 `integrity` 檢查；
`tools/update_kado.mjs` 只會把「正整數」的章節編號寫進網站。

**著作權**：每一頁的頁尾、看大圖的視窗、`<head>` 裡的 `author` / `copyright` 都標了「© 2026 昭昭⋆.˚✮《墨染櫻雪》」，網站本身（內容、版面設計、程式）也包含在內，文字在 `js/common.js` 的 `QQ.copyright`；完整的聲明在 `LICENSE`。
插畫、地圖、周邊、分享卡片和首頁橫幅的右下角都有浮水印（頭像和小圖示太小，不加）；浮水印的字和樣子在 `tools/to_webp.py` 的 `mark()`。

**外部連結**（Discord、KadoKado、Instagram、噗浪、YouTube）：在 `js/common.js` 的 `QQ.links`。首頁的「青丘之外」和每一頁的頁尾都會一起改。

## 地圖生成指令

`docs/地圖生成指令.md` 是用來生成現在這張青丘地圖的指令，之後想重畫可以照著改。
