// 每一頁都會用到的小工具
(function () {
  const QQ = (window.QQ = window.QQ || {});

  // ---------- 文字 ----------
  const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function cnNumber(n) {
    if (n < 10) return DIGITS[n];
    if (n < 20) return '十' + (n % 10 ? DIGITS[n % 10] : '');
    return DIGITS[Math.floor(n / 10)] + '十' + (n % 10 ? DIGITS[n % 10] : '');
  }

  QQ.esc = function (value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  };

  // 章節的稱呼：0 → 序章，99 → 終章，其他 → 第N章
  QQ.chapterLabel = function (no) {
    if (no === 0) return '序章';
    if (no === 99) return '終章';
    return '第' + cnNumber(no) + '章';
  };

  QQ.param = (name) => new URLSearchParams(location.search).get(name);
  // 網址 # 後面的代號（例如 #ch-5）。亂打的網址解不開時回傳空字串，不讓頁面出錯
  QQ.hashId = () => {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch (e) {
      return '';
    }
  };

  // ---------- 這台電腦記得的事（localStorage 的 qingqiu.v2） ----------
  // theme 白天／夜色、motion 動畫開關、visited 去過的地點、volume 音量、tour 糯米介紹過了沒…
  // 讀到第幾章還是存在原本的 qq-progress，舊讀者的進度不會不見。存不了的瀏覽器照樣能看，只是記不住。
  const PREF_KEY = 'qingqiu.v2';
  function readPrefs() {
    try {
      const v = JSON.parse(localStorage.getItem(PREF_KEY));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) {
      return {};
    }
  }
  QQ.prefs = readPrefs();
  QQ.savePrefs = function (patch) {
    // 音樂在播的時候有兩層頁面，存之前先讀一次最新的，才不會蓋掉另一層剛存的
    Object.assign(QQ.prefs, readPrefs(), patch);
    try { localStorage.setItem(PREF_KEY, JSON.stringify(QQ.prefs)); } catch (e) { /* 存不了就算了 */ }
  };

  // ---------- 白天／夜色、動畫開關（一開始的樣子由 js/boot.js 在 <head> 決定） ----------
  const root = document.documentElement;
  QQ.isNight = () => root.dataset.qTheme === 'night';
  QQ.still = () => root.dataset.qMotion === 'off';
  function eachLayer(fn) {
    fn(root);
    try { if (window.top !== window) fn(window.top.document.documentElement); } catch (e) { /* 外面不是我們的網站 */ }
  }
  QQ.setTheme = function (night) {
    eachLayer((el) => { el.dataset.qTheme = night ? 'night' : 'day'; });
    QQ.savePrefs({ theme: night ? 'night' : 'day' });
    syncToggles();
  };
  QQ.setMotion = function (on) {
    eachLayer((el) => { el.dataset.qMotion = on ? 'on' : 'off'; });
    QQ.savePrefs({ motion: on ? 'on' : 'off' });
    syncToggles();
    document.dispatchEvent(new CustomEvent('qq:motion'));
  };
  // 去過的地點（只記這台電腦、只記讀者已經讀得到的地方）
  QQ.visit = function (id) {
    const seen = (readPrefs().visited || QQ.prefs.visited || []).filter((x) => typeof x === 'string');
    if (!seen.includes(id)) QQ.savePrefs({ visited: seen.concat(id) });
  };
  QQ.visited = () => (QQ.prefs.visited || []).filter((id) => QQ.place(id) && QQ.isRead(QQ.placeFirst(id)));

  function syncToggles() {
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = QQ.isNight() ? '#17242c' : '#f8f3e8'; });
    document.querySelectorAll('[data-toggle="theme"]').forEach((b) => b.setAttribute('aria-pressed', String(QQ.isNight())));
    document.querySelectorAll('[data-toggle="motion"]').forEach((b) => b.setAttribute('aria-pressed', String(!QQ.still())));
  }

  // V2 的介面圖示（images/v2/i-*.webp）：只用在導覽和提示，旁邊一定有字
  QQ.art = (name, cls) => `<img class="art${cls ? ` ${cls}` : ''}" src="images/v2/i-${name}.webp" alt="" aria-hidden="true" width="160" height="160">`;

  // 小圖示（images/icons/ 裡會動的圖：從糯米的表情符號資料夾複製 GIF，再轉成比較小的 WebP，一樣會動）
  QQ.icon = function (name, cls) {
    if (!name) return '';
    return `<img class="icon${cls ? ' ' + cls : ''}" src="images/icons/${name}.webp" alt="" aria-hidden="true">`;
  };

  // ---------- 找資料 ----------
  QQ.place = (id) => (QQ.places || []).find((p) => p.id === id);
  QQ.character = (id) => (QQ.characters || []).find((c) => c.id === id);
  QQ.chapter = (no) => (QQ.chapters || []).find((c) => c.no === no);
  QQ.region = (id) => (QQ.regions || {})[id];

  // ---------- 著作權 ----------
  // 每一頁的頁尾、看大圖的視窗都會顯示；插畫本身另外印了浮水印（tools/to_webp.py --mark）
  // 網站本身（內容、版面設計、程式）也一樣；完整的聲明在專案裡的 LICENSE
  QQ.copyright = {
    holder: '昭昭⋆.˚✮',
    short: '© 2026 昭昭⋆.˚✮《墨染櫻雪》',
    site: '© 2026 昭昭⋆.˚✮《墨染櫻雪》青丘地圖・版權所有',
    // 每一組固定自己一行；組裡一句一句分開，螢幕窄的時候只在句子之間換行，不會把詞拆開
    long: [
      ['本網站的內容、版面設計與程式，', '以及《墨染櫻雪》的小說文字、', '角色、插畫、地圖、表情貼、音樂與周邊設計，'],
      ['著作權皆屬作者昭昭⋆.˚✮所有。', '未經同意，請勿轉載、複製、修改或商業使用。'],
    ],
  };

  // ---------- 防劇透 ----------
  // 全站只有這一套規則：地圖、抽屜、卡片、搜尋、關係圖、大圖都問 QQ.isRead / QQ.guard，不要自己另外判斷。
  // 讀者選「讀到第幾章」，比那一章更後面的內容會先藏起來（可以一個一個點開看）。
  // 每段內容的「劇透章節」：章節用 ch，段落／事實用 level；沒寫就是 0（序章就知道的事）。
  // 選擇存在這台電腦的瀏覽器裡；存不了的時候改放在網址的 ?read= 上。
  const PROGRESS_KEY = 'qq-progress';
  QQ.ALL = 999; // 全部顯示
  QQ.progress = (function () {
    const fromUrl = new URLSearchParams(location.search).get('read');
    if (fromUrl !== null && fromUrl !== '' && !isNaN(Number(fromUrl))) return Number(fromUrl);
    try {
      const v = localStorage.getItem(PROGRESS_KEY);
      return v === null ? null : Number(v);
    } catch (e) {
      return null;
    }
  })();
  QQ.read = QQ.progress === null ? 0 : QQ.progress; // 還沒選：先當作只讀了序章
  QQ.isRead = (level) => (level || 0) <= QQ.read;
  QQ.setProgress = function (value) {
    let saved = false;
    try {
      localStorage.setItem(PROGRESS_KEY, String(value));
      saved = localStorage.getItem(PROGRESS_KEY) === String(value);
    } catch (e) { /* 瀏覽器不讓存 */ }
    const url = new URL(location.href);
    if (saved) url.searchParams.delete('read');
    else url.searchParams.set('read', String(value));
    // 網址後面有 #ch-5 的時候，換成一樣的網址不會重新載入，所以先換網址再重新整理
    history.replaceState(history.state, '', url);
    location.reload();
  };

  const maxOf = (list) => (list && list.length ? Math.max(...list) : 0);
  const minOf = (list) => (list && list.length ? Math.min(...list) : 0);
  QQ.maxCh = maxOf;
  QQ.minCh = minOf;

  // 地點、角色第一次出現的章節（沒有出現過就當 0）
  QQ.placeFirst = (id) => minOf((QQ.chapters || []).filter((ch) => (ch.places || []).some((p) => p.id === id)).map((ch) => ch.no));
  QQ.charFirst = (id) => minOf((QQ.chapters || []).filter((ch) => ch.written && (ch.characters || []).includes(id)).map((ch) => ch.no));

  function lockLabel(level) {
    const ch = QQ.chapter(level);
    // 那一章還沒寫（或比最後一章還後面）才說「還沒寫」；沒載入章節資料的頁面就照章號寫
    const list = QQ.chapters || [];
    if (ch ? !ch.written : (list.length && level > QQ.maxCh(list.map((c) => c.no)))) return '還沒寫的內容';
    return `${QQ.chapterLabel(level)}的內容`;
  }

  // 還沒讀到就包成「只看這段」；kind：block（段落）、inline（一行裡面）、fig（圖片）、card（整張卡片）
  // 藏起來的內容放在 <template>，沒點開之前不會出現在畫面、圖說或讀螢幕的軟體裡，圖也不會先下載。
  // 點開只會打開那一段，不會改到「讀到第幾章」。
  const OPEN_TEXT = { fig: '只看這張圖', card: '只看這個人' };
  QQ.guard = function (level, html, kind, label) {
    if (QQ.isRead(level)) return html;
    const text = label || lockLabel(level);
    const btn = `<button type="button" class="spoiler__btn">${QQ.art('spoiler-lock')}<span class="spoiler__what">${QQ.esc(text)}</span><span class="spoiler__open">${OPEN_TEXT[kind] || '只看這段'}</span></button>`;
    if (kind === 'inline') return `<span class="spoiler spoiler--inline">${btn}<template>${html}</template></span>`;
    if (kind === 'fig') return `<figure class="spoiler spoiler--fig">${btn}<template>${html}</template></figure>`;
    if (kind === 'card') return `<div class="spoiler spoiler--card">${btn}<template>${html}</template></div>`;
    return `<div class="spoiler">${btn}<template>${html}</template></div>`;
  };

  // 段落：字串（序章就知道）或 { text, level }
  QQ.paras = function (list) {
    return (list || []).map((p) => (typeof p === 'string'
      ? `<p>${QQ.esc(p)}</p>`
      : QQ.guard(p.level, `<p>${QQ.esc(p.text)}</p>`))).join('');
  };

  QQ.quoteHtml = function (q) {
    const ch = QQ.chapter(q.ch) || {};
    return QQ.guard(q.ch, `<blockquote class="quote">「${QQ.esc(q.text)}」<cite>${QQ.chapterLabel(q.ch)}〈${QQ.esc(ch.title || '')}〉</cite></blockquote>`);
  };

  // 地點的一句話介紹、在哪裡：還沒讀到 safe.level 時，用 safe 裡的版本
  QQ.placeView = function (p) {
    const s = p.safe && !QQ.isRead(p.safe.level) ? p.safe : {};
    return { tagline: s.tagline || p.tagline, where: s.where || p.where };
  };

  // 信物：第一次出現、最後提到的章節
  QQ.itemFirst = (it) => minOf(it.ch);
  QQ.itemLast = (it) => maxOf(it.ch);

  // 圖片的劇透章節：spoiler（圖裡畫到的劇情）優先，再來是 ch
  QQ.imageLevel = (im) => (im.spoiler != null ? im.spoiler : (im.ch != null ? im.ch : 0));

  function progressOptions() {
    const opts = (QQ.chapters || []).filter((ch) => ch.written)
      .map((ch) => `<option value="${ch.no}"${QQ.progress === ch.no ? ' selected' : ''}>${QQ.chapterLabel(ch.no)}〈${QQ.esc(ch.title)}〉</option>`);
    opts.push(`<option value="${QQ.ALL}"${QQ.progress === QQ.ALL ? ' selected' : ''}>全部顯示</option>`);
    return opts.join('');
  }

  // 長的給電腦，短的給手機
  function progressText() {
    if (QQ.progress === null) return ['還沒選讀到哪裡', '防劇透'];
    if (QQ.progress >= QQ.ALL) return ['全部顯示', '全部'];
    return [`讀到${QQ.chapterLabel(QQ.progress)}`, QQ.chapterLabel(QQ.progress)];
  }

  // 內容頁最上面的一行：現在顯示到哪裡，旁邊可以改
  QQ.progressLine = function () {
    const ch = QQ.progress !== null && QQ.progress < QQ.ALL ? QQ.chapter(QQ.progress) : null;
    const now = QQ.progress === null ? '還沒選讀到哪裡，先只顯示序章的內容'
      : QQ.progress >= QQ.ALL ? '現在全部顯示，沒有藏任何內容'
        : `目前讀到 <strong>${QQ.chapterLabel(QQ.progress)}${ch ? `〈${QQ.esc(ch.title)}〉` : ''}</strong>`;
    return `<p class="read-line">${QQ.art('bookmark')}<span>${now}</span><button type="button" class="link-btn" data-open-progress>調整</button></p>`;
  };

  function setupProgress() {
    // 頁首的「讀到哪裡」按鈕（搜尋按鈕的右邊）
    const tools = document.querySelector('.site-tools');
    if (tools) {
      const [long, short] = progressText();
      tools.insertAdjacentHTML('beforeend', `<button type="button" class="tool progress-btn" data-open-progress aria-haspopup="dialog" aria-label="防劇透：${long}">${QQ.art('bookmark')}<span class="pt-long">${long}</span><span class="pt-short">${short}</span></button>`);
    }
    const dlg = document.createElement('dialog');
    dlg.className = 'dlg progress-dlg';
    dlg.setAttribute('aria-labelledby', 'progress-title');
    dlg.innerHTML = `<form method="dialog">
      <h2 id="progress-title">${QQ.art('bookmark')}你讀到哪裡？</h2>
      <p>選你讀到的章節，後面的內容會先藏起來，整個網站都照這個設定。</p>
      <label>我讀到 <select name="read">${progressOptions()}</select></label>
      <p class="dlg__note">只想偷看一小段的話，點那一段的「只看這段」就好，不會改到這裡。</p>
      <div class="dlg__actions">
        <button type="submit" value="cancel" class="btn btn--ghost">取消</button>
        <button type="submit" value="ok" class="btn">好了</button>
      </div>
    </form>`;
    document.body.appendChild(dlg);
    const sel = dlg.querySelector('select');
    if (QQ.progress === null) sel.value = '0';
    dlg.addEventListener('close', () => {
      if (dlg.returnValue === 'ok') QQ.setProgress(Number(sel.value));
    });
    QQ.openProgress = () => { dlg.returnValue = ''; dlg.showModal(); };
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-progress]')) QQ.openProgress();
      else if (e.target === dlg) dlg.close('cancel');
    });
    const title = document.querySelector('.page-title');
    if (title && document.body.hasAttribute('data-spoiler')) title.insertAdjacentHTML('afterend', QQ.progressLine());

    // 點開藏起來的內容：只打開這一段
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.spoiler__btn');
      if (!btn) return;
      const box = btn.closest('.spoiler');
      const tpl = box.querySelector(':scope > template');
      if (!tpl) return;
      const part = tpl.content.cloneNode(true);
      const first = part.firstElementChild;
      const host = box.parentElement;
      box.replaceWith(part);
      // 用鍵盤點開的人，焦點留在剛打開的地方
      if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
      QQ.enhance(host);
      document.dispatchEvent(new CustomEvent('qq:reveal', { detail: { host } }));
    });
  }

  // 某個地點（含它底下的小地方）出現過的章節，依章節順序
  QQ.chaptersAt = function (placeId) {
    return (QQ.chapters || [])
      .map((ch) => ({ ch, hits: (ch.places || []).filter((p) => p.id === placeId) }))
      .filter((x) => x.hits.length);
  };

  // 某個角色出現過的章節（只算已經寫好、而且讀者讀過的）
  QQ.chaptersWith = function (charId) {
    return (QQ.chapters || []).filter((ch) => ch.written && QQ.isRead(ch.no) && (ch.characters || []).includes(charId));
  };

  // ---------- 小元件（回傳 HTML 字串） ----------
  QQ.lineTag = function (line) {
    const map = { now: ['現在線', 'tag--now'], past: ['過去線', 'tag--past'], both: ['兩條線', 'tag--both'] };
    const [text, cls] = map[line] || ['', ''];
    return text ? `<span class="tag ${cls}">${text}</span>` : '';
  };

  QQ.placeHref = (id) => `place.html?id=${encodeURIComponent(id)}`;
  QQ.charHref = (id) => `characters.html#${encodeURIComponent(id)}`;
  QQ.chapterHref = (no) => `chapters.html#ch-${no}`;

  QQ.placeChip = function (id) {
    const p = QQ.place(id);
    if (!p) return '';
    if (p.kind === 'map') return `<span class="chip chip--muted">${QQ.esc(p.name)}</span>`;
    return `<a class="chip" href="${QQ.placeHref(id)}">${QQ.esc(p.name)}</a>`;
  };

  QQ.avatarHtml = function (c, size) {
    const cls = 'avatar' + (size === 'sm' ? ' avatar--sm' : '');
    if (c.avatar) return `<img class="${cls}" style="--c:${c.color}" src="${QQ.esc(c.avatar)}" alt="">`;
    return `<span class="${cls}" style="--c:${c.color}">${QQ.esc(c.mark || c.name.slice(-1))}</span>`;
  };

  QQ.charChip = function (id) {
    const c = QQ.character(id);
    if (!c) return '';
    return `<a class="chip" href="${QQ.charHref(id)}">${QQ.avatarHtml(c, 'sm')}${QQ.esc(c.name)}</a>`;
  };

  // compact = true 時只寫「第N章」，章名放在滑鼠提示裡
  QQ.chapterChip = function (no, compact) {
    const ch = QQ.chapter(no);
    const label = QQ.chapterLabel(no);
    const title = ch ? `〈${ch.title}〉` : '';
    if (compact === true) return `<a class="chip" href="${QQ.chapterHref(no)}" title="${QQ.esc(label + title)}">${label}</a>`;
    return `<a class="chip" href="${QQ.chapterHref(no)}">${label}${QQ.esc(title)}</a>`;
  };

  // ---------- 看大圖 ----------
  // 可以放大的圖：滑鼠點、鍵盤 Enter 都可以；關掉以後焦點回到原本那張
  const ZOOM = 'img[data-full], button[data-full]';
  QQ.enhance = function (host) {
    (host || document).querySelectorAll('img[data-full]:not([tabindex])').forEach((im) => {
      im.tabIndex = 0;
      im.setAttribute('role', 'button');
      im.setAttribute('aria-label', `放大看：${im.alt || '圖片'}`);
    });
  };
  function setupLightbox() {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', '看大圖');
    dlg.innerHTML = `<button type="button" class="lightbox__close">關閉</button><img alt=""><p></p><small class="lightbox__copy">${QQ.copyright.short}</small>`;
    document.body.appendChild(dlg);
    const img = dlg.querySelector('img');
    const cap = dlg.querySelector('p');
    let from = null;
    dlg.querySelector('button').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { img.removeAttribute('src'); if (from) from.focus({ preventScroll: true }); from = null; });
    const open = (t) => {
      from = t;
      img.src = t.dataset.full;
      img.alt = t.alt || t.textContent.trim();
      cap.textContent = t.dataset.caption ?? t.alt ?? '';
      dlg.showModal();
    };
    document.addEventListener('click', (e) => { const t = e.target.closest(ZOOM); if (t) open(t); });
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('img[data-full]')) { e.preventDefault(); open(e.target); }
    });
  }

  // 圖片：{ src, caption, ch, spoiler, full }；plain = true 時圖片底下不寫字
  QQ.figureHtml = function (im, plain) {
    const chText = im.ch != null ? `・${QQ.chapterLabel(im.ch)}` : '';
    const cap = QQ.esc(im.caption) + chText;
    const full = QQ.esc(im.full || im.src); // 點開看大圖時用原圖（full 可省略）
    const html = plain === true
      ? `<figure><img src="${QQ.esc(im.src)}" data-full="${full}" data-caption="" alt="${QQ.esc(im.caption)}" loading="lazy"></figure>`
      : `<figure><img src="${QQ.esc(im.src)}" data-full="${full}" data-caption="${cap}" alt="${QQ.esc(im.caption)}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
    return QQ.guard(QQ.imageLevel(im), html, 'fig');
  };

  // ---------- 地點的風景圖 ----------
  // art 是這個地方的風景（放在最前面當大圖），後面接 images 裡的章節插畫
  QQ.placeImages = function (p) {
    const art = p.art ? [{ src: p.art.src, caption: p.name, spoiler: p.art.spoiler || 0 }] : [];
    return art.concat(p.images || []);
  };

  // ---------- 小地圖（初雪坡師門圖、人間地圖） ----------
  // spotsOf：初雪坡的小地方清單，用來把「spot」換成頁面裡的位置；active：要標亮的地點代號
  QQ.miniMapHtml = function (key, opts) {
    const m = (QQ.subMaps || {})[key];
    if (!m) return '';
    const o = opts || {};
    const spots = (o.spotsOf && o.spotsOf.spots) || [];
    const links = m.hotspots.map((h) => {
      let href = '';
      if (h.place) href = QQ.placeHref(h.place);
      else if (h.spot) { const i = spots.findIndex((s) => s.name === h.spot); href = i >= 0 ? `#spot-${i}` : ''; }
      else if (h.ch != null) href = QQ.chapterHref(h.ch);
      if (!href) return '';
      const w = ((h.w || 110) / m.width) * 100;
      const hh = ((h.h || 40) / m.height) * 100;
      const active = o.active && h.place === o.active ? ' is-active' : '';
      // data-place / data-spot：首頁「在地圖上看」用來找這一章的地方（師門圖的小地方都屬於 spotsOf 那個地點）
      const place = h.place || (h.spot && o.spotsOf ? o.spotsOf.id : '');
      const data = `${place ? ` data-place="${place}"` : ''}${h.spot ? ` data-spot="${QQ.esc(h.spot)}"` : ''}`;
      return `<a class="spot${active}" href="${href}"${data} style="left:${(h.x / m.width) * 100}%;top:${(h.y / m.height) * 100}%;width:${w}%;height:${hh}%" aria-label="${QQ.esc(h.label)}"><img class="spot__fire" src="images/v2/i-foxfire-pink.webp" alt="" width="160" height="160"><span class="spot__tip">${QQ.esc(h.label)}</span></a>`;
    }).join('');
    return `<div class="map-frame map-frame--mini${QQ.param('debug') ? ' map-debug' : ''}"><div class="map-inner">
      <img src="${QQ.esc(m.image)}" alt="${QQ.esc(m.title)}" width="${m.width}" height="${m.height}" loading="lazy">
      <div class="map-layer">${links}</div></div></div>`;
  };

  // ---------- 頁面裡的目錄 ----------
  // 桌機是旁邊的一欄，手機是一個可以打開的「跳到…」。list：[{ id, label, icon }]
  QQ.tocHtml = function (list, label) {
    if (list.length < 2) return '';
    return `<details class="toc" open><summary>跳到…</summary><nav aria-label="${QQ.esc(label || '這一頁的目錄')}"><ul>${list.map((x) =>
      `<li><a href="#${QQ.esc(x.id)}">${x.icon ? QQ.icon(x.icon) : ''}<span>${QQ.esc(x.label)}</span></a></li>`).join('')}</ul></nav></details>`;
  };
  const small = window.matchMedia('(max-width: 899px)');
  QQ.setupToc = function () {
    document.querySelectorAll('.toc:not([data-on])').forEach((toc) => {
      toc.dataset.on = '1';
      const fit = () => { toc.open = !small.matches; };
      fit();
      small.addEventListener('change', fit);
      const links = [...toc.querySelectorAll('a')];
      toc.addEventListener('click', (e) => { if (e.target.closest('a') && small.matches) toc.open = false; });
      if (!('IntersectionObserver' in window)) return;
      // 看到哪一段，目錄就亮哪一個
      const io = new IntersectionObserver((all) => all.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-here', a.hash === `#${e.target.id}`));
      }), { rootMargin: '-15% 0px -70% 0px' });
      links.forEach((a) => { const t = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (t) io.observe(t); });
    });
  };
  // 網址後面有 #代號：等內容畫好再捲過去；字型、圖片載好以後位置會變，讀者還沒自己捲動的話再對一次
  QQ.openHash = function (block) {
    const id = QQ.hashId();
    const t = id && document.getElementById(id);
    if (!t) return;
    let mine = true;
    const stop = () => { mine = false; };
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((k) => window.addEventListener(k, stop, { once: true, passive: true }));
    const to = () => { if (mine && t.isConnected) t.scrollIntoView({ block: block || 'start', behavior: 'instant' }); };
    to();
    requestAnimationFrame(to);
    if (document.fonts) document.fonts.ready.then(to);
    window.addEventListener('load', () => { to(); setTimeout(to, 300); }, { once: true });
  };

  // ---------- 搜尋（右上角的放大鏡） ----------
  // 每一頁只載入自己用得到的資料；打開搜尋時，再把缺的資料檔補載進來。
  const DATA_FILES = { places: 'places', characters: 'characters', chapters: 'chapters', items: 'items', lore: 'lore', quotes: 'quotes' };
  function loadData() {
    const [base, ver] = document.querySelector('script[src*="js/common.js"]').getAttribute('src').split('js/common.js');
    return Promise.all(Object.entries(DATA_FILES).filter(([key]) => !QQ[key]).map(([, file]) => new Promise((ok) => {
      const s = document.createElement('script');
      s.src = `${base}js/data/${file}.js${ver}`;
      s.onload = ok; s.onerror = ok;
      document.head.appendChild(s);
    })));
  }

  // 每一筆：kind 類別、title 標題、text 內容、href 連結、level 讀到第幾章才知道
  function searchIndex() {
    const out = [];
    const add = (kind, title, text, href, level) => out.push({ kind, title, text: String(text || ''), href, level: level || 0 });
    (QQ.places || []).forEach((p) => {
      const first = QQ.placeFirst(p.id);
      const href = QQ.placeHref(p.id);
      const v = QQ.placeView(p);
      add('地點', p.name, [p.name, v.tagline, v.where].join(' '), href, first);
      if (p.safe) add('地點', p.name, [p.tagline, p.where].join(' '), href, p.safe.level);
      (p.body || []).forEach((t) => (typeof t === 'string' ? add('地點', p.name, t, href, first) : add('地點', p.name, t.text, href, Math.max(first, t.level))));
      (p.spots || []).forEach((s) => {
        add('地點', `${p.name}・${s.name}`, `${s.name} ${s.text}`, href, Math.max(first, QQ.maxCh(s.ch)));
        (s.more || []).forEach((m) => add('地點', `${p.name}・${s.name}`, m.text, href, Math.max(first, m.level)));
      });
    });
    (QQ.characters || []).forEach((c) => {
      const first = QQ.charFirst(c.id);
      const href = QQ.charHref(c.id);
      add('角色', c.name, `${c.name} ${c.tagline}`, href, Math.max(first, c.level || 0));
      (c.facts || []).forEach(([k, v, lv]) => add('角色', c.name, `${k}：${v}`, href, Math.max(first, lv || 0)));
      (c.body || []).forEach((t) => (typeof t === 'string' ? add('角色', c.name, t, href, first) : add('角色', c.name, t.text, href, Math.max(first, t.level))));
    });
    (QQ.chapters || []).forEach((ch) => {
      const title = `${QQ.chapterLabel(ch.no)}〈${ch.title}〉`;
      add('章節', title, title, QQ.chapterHref(ch.no), 0);
      add('章節', title, [ch.summary, ...(ch.places || []).map((x) => x.what)].join(' '), QQ.chapterHref(ch.no), ch.written ? ch.no : 99);
    });
    (QQ.items || []).forEach((it) => {
      const href = `items.html#${it.id}`;
      add('信物', it.name, it.name, href, QQ.itemFirst(it));
      add('信物', it.name, [it.from, it.to, it.now, it.text].join(' '), href, QQ.itemLast(it));
      (it.more || []).forEach((m) => add('信物', it.name, `${m.text} ${m.now || ''}`, href, Math.max(QQ.itemLast(it), m.level)));
    });
    (QQ.quotes || []).forEach((q, i) => {
      const c = QQ.character(q.who);
      add('名句', `「${q.text}」`, `${q.text} ${q.as || (c && c.name) || ''} ${q.note || ''}`, `quotes.html#q-${i}`, q.ch);
    });
    (QQ.lore || []).forEach((s) => s.entries.forEach((e) => add('小百科', `${s.title}・${e.term}`, `${e.term} ${e.text}`, `lore.html#${s.id}`, e.level != null ? e.level : QQ.minCh(e.ch))));
    return out;
  }

  function snippet(text, terms) {
    const i = Math.max(0, text.indexOf(terms[0]));
    const start = Math.max(0, i - 24);
    let s = (start > 0 ? '…' : '') + text.slice(start, i + 60) + (i + 60 < text.length ? '…' : '');
    s = QQ.esc(s);
    terms.forEach((t) => { s = s.split(QQ.esc(t)).join(`<mark>${QQ.esc(t)}</mark>`); });
    return s;
  }

  const KINDS = ['地點', '角色', '章節', '信物', '名句', '小百科'];
  const HINT = '輸入兩個字以上開始找。只會找你讀到的章節，不會劇透。';
  function setupSearch() {
    const tools = document.querySelector('.site-tools');
    if (!tools) return;
    tools.insertAdjacentHTML('beforeend', `<button type="button" class="tool search-btn" aria-haspopup="dialog" aria-label="搜尋">${QQ.art('search-jade')}<span class="pt-long">搜尋</span></button>`);
    const dlg = document.createElement('dialog');
    dlg.className = 'dlg search-dlg';
    dlg.setAttribute('aria-label', '搜尋');
    dlg.innerHTML = `<div class="search-dlg__head">${QQ.art('search-jade')}<input type="search" placeholder="簪子、寒潭、油豆腐…" aria-label="搜尋地點、章節、角色、信物、名句" role="combobox" aria-expanded="false" aria-controls="search-list" autocomplete="off">
      <button type="button" class="search-dlg__close">關閉</button></div>
      <div class="search-dlg__body" id="search-list"><p class="search-hint">${HINT}</p></div>`;
    document.body.appendChild(dlg);
    const input = dlg.querySelector('input');
    const body = dlg.querySelector('.search-dlg__body');
    let index = null;
    let at = -1; // 方向鍵選到第幾筆

    function run() {
      const q = input.value.trim();
      at = -1;
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', 'false');
      if (!index) { body.innerHTML = '<p class="search-hint">載入中…</p>'; return; }
      if ([...q].length < 2) { body.innerHTML = `<p class="search-hint">${HINT}</p>`; return; }
      const terms = q.split(/\s+/).filter(Boolean);
      const hits = index.filter((e) => terms.every((t) => e.text.includes(t) || e.title.includes(t)));
      const shown = hits.filter((e) => QQ.isRead(e.level));
      const hidden = hits.length - shown.length;
      // 同一個連結最多列兩筆
      const per = {};
      const list = shown.filter((e) => (per[e.href] = (per[e.href] || 0) + 1) <= 2).slice(0, 40);
      let n = 0;
      let html = KINDS.map((kind) => {
        const part = list.filter((e) => e.kind === kind);
        if (!part.length) return '';
        return `<section><h3>${kind}</h3><ul class="search-results">${part.map((e) => `<li><a id="hit-${n++}" href="${e.href}"><strong>${QQ.esc(e.title)}</strong><span class="search-snip">${snippet(e.text, terms)}</span></a></li>`).join('')}</ul></section>`;
      }).join('');
      if (!html) html = `<p class="search-hint">找不到「${QQ.esc(q)}」。換個短一點的詞試試看。</p>`;
      else input.setAttribute('aria-expanded', 'true');
      if (hidden) html += `<p class="search-hidden">${QQ.art('spoiler-lock')}還有 ${hidden} 筆在你還沒讀到的章節裡，先不顯示。</p>`;
      body.innerHTML = html;
    }
    function move(step) {
      const all = [...body.querySelectorAll('.search-results a')];
      if (!all.length) return;
      if (all[at]) all[at].classList.remove('is-on');
      at = (at + step + all.length) % all.length;
      if (at < 0) at = all.length - 1;
      all[at].classList.add('is-on');
      all[at].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', all[at].id);
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-btn')) return;
      dlg.showModal();
      input.focus();
      input.select();
      if (!index) loadData().then(() => { index = searchIndex(); run(); });
    });
    dlg.querySelector('.search-dlg__close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return; // 還在選字
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move(at < 0 ? 0 : -1); }
      if (e.key === 'Enter') { const a = body.querySelectorAll('.search-results a')[Math.max(at, 0)]; if (a) { e.preventDefault(); a.click(); } }
    });
    // 點了同一頁裡的結果（例如 #ch-5）：關掉搜尋再捲過去
    body.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });
  }

  // ---------- 瀏覽人數（GoatCounter） ----------
  // 在 goatcounter.com 註冊後，把你的 Code 填在這裡（例如 'qingqiu'），後台是 https://qingqiu.goatcounter.com
  // 不用 cookie、不記個人資料；只在網路上的網站計數，自己電腦上打開不會算。
  QQ.goatcounter = 'jiayi';
  function setupCounter() {
    if (!QQ.goatcounter || !/github\.io$/.test(location.hostname)) return;
    const s = document.createElement('script');
    s.async = true;
    // 用固定版本的 count.v4.js，加上 integrity：檔案只要被人改過一個字，瀏覽器就不會執行
    s.src = 'https://gc.zgo.at/count.v4.js';
    s.integrity = 'sha384-nRw6qfbWyJha9LhsOtSb2YJDyZdKvvCFh0fJYlkquSFjUxp9FVNugbfy8q1jdxI+';
    s.crossOrigin = 'anonymous';
    s.dataset.goatcounter = `https://${QQ.goatcounter}.goatcounter.com/count`;
    document.head.appendChild(s);
  }

  // ---------- 外部連結（首頁按鈕和每一頁的頁尾都會出現） ----------
  QQ.links = [
    { label: '加入 Discord', icon: 'nuomi_hi', href: 'https://discord.gg/Cu5AFdTFCa' },
    { label: '在 KadoKado 讀《墨染櫻雪》', icon: 'book_open', href: 'https://www.kadokado.com.tw/book/92097?utm_source=kado_creator&utm_medium=book_link' },
    { label: '昭昭的 Instagram', icon: 'zhaozhao_hi', href: 'https://www.instagram.com/1e.0910_/' },
    { label: '昭昭的噗浪', icon: 'chat_bubble', href: 'https://www.plurk.com/zhao_0910' },
    { label: '昭昭的 YouTube', icon: 'wind_chime', href: 'https://www.youtube.com/@zhao-0910' },
  ];

  function linksHtml(cls) {
    return `<nav class="${cls}" aria-label="外部連結">${QQ.links.map((l) =>
      `<a href="${QQ.esc(l.href)}" target="_blank" rel="noopener">${QQ.icon(l.icon)}${QQ.esc(l.label)} ↗</a>`).join('')}</nav>`;
  }

  function renderLinks() {
    const home = document.getElementById('links');
    if (home) home.innerHTML = linksHtml('ext-links ext-links--big');
    document.querySelectorAll('.site-footer').forEach((f) => {
      f.insertAdjacentHTML('afterbegin', linksHtml('ext-links'));
      f.insertAdjacentHTML('beforeend', `<p class="copyright"><span class="copyright__head">${QQ.copyright.site}</span>${QQ.copyright.long.map((g) => `<span class="copyright__line">${g.map((s) => `<span>${s}</span>`).join('')}</span>`).join('')}</p>`);
    });
  }

  // ---------- 導覽（每一頁共用，要加頁面改這裡） ----------
  // nav：頁首那一排；more：「更多」裡的其他頁面；group 是「更多」裡的分組
  QQ.nav = [
    { id: 'map', label: '青丘地圖', href: 'index.html#map' },
    { id: 'characters', label: '人物誌', href: 'characters.html' },
    { id: 'chapters', label: '章節卷軸', href: 'chapters.html' },
    { id: 'route', label: '一章一章看', href: 'index.html?ch=0' },
    { id: 'music', label: '樂曲', href: 'music.html' },
    { id: 'outside', label: '青丘之外', href: 'index.html#outside' },
  ];
  QQ.more = [
    { id: 'timeline', group: '故事', label: '時間軸', note: '照真正發生的順序，四場雪', href: 'timeline.html' },
    { id: 'quotes', group: '故事', label: '名句', note: '每一句都連到出處', href: 'quotes.html' },
    { id: 'people', group: '故事', label: '青丘的人們', note: '昭昭、墨凌和糯米', href: 'index.html#people' },
    { id: 'items', group: '世界', label: '信物', note: '沒說出口的話，都放在東西裡', href: 'items.html' },
    { id: 'lore', group: '世界', label: '小百科', note: '修行和這個世界的規則', href: 'lore.html' },
    { id: 'places', group: '世界', label: '所有地點', note: '不用在地圖上找，直接看清單', href: 'index.html#places' },
    { id: 'renjian', group: '世界', label: '人間地圖', note: '霧的另一邊', href: 'index.html?map=renjian' },
    { id: 'shimen', group: '世界', label: '師門圖', note: '初雪坡的師門', href: 'index.html?map=shimen' },
    { id: 'au', group: '畫廊', label: '番外・現代校園', note: '如果他們在現代', href: 'au.html' },
    { id: 'merch', group: '畫廊', label: '周邊設計', note: '設計圖，沒有販售', href: 'merch.html' },
  ];

  // 頁首的站名：櫻花枝＋「墨染」墨色、「櫻雪」櫻粉＋「青丘地圖」（每一頁共用，改這裡就好）
  function renderBrand() {
    document.querySelectorAll('.site-header .brand').forEach((b) => {
      b.innerHTML = `${QQ.art('sakura', 'brand__mark')}<span class="brand__name"><span class="ink">墨染</span><span class="sakura">櫻雪</span></span><span class="brand__sub">青丘地圖</span>`;
      b.setAttribute('aria-label', '墨染櫻雪・青丘地圖（回首頁）');
    });
  }

  const toggleHtml = (kind, label) => `<button type="button" class="switch" data-toggle="${kind}" aria-pressed="false"><span>${label}</span><i aria-hidden="true"></i></button>`;

  function renderNav() {
    renderBrand();
    const wrap = document.querySelector('.site-header .wrap');
    if (!wrap) return;
    const page = document.body.dataset.page;
    const cur = (p) => (p.id === page ? ' aria-current="page"' : '');
    const inMore = QQ.more.some((p) => p.id === page);
    wrap.querySelector('.site-nav').innerHTML = QQ.nav.map((p) => `<a href="${p.href}" data-nav="${p.id}"${cur(p)}>${p.label}</a>`).join('')
      + `<button type="button" class="more-btn${inMore ? ' is-current' : ''}" data-open-more aria-expanded="false" aria-controls="more">更多</button>`;
    wrap.insertAdjacentHTML('beforeend', '<div class="site-tools"></div>');

    // 「更多」：桌機是頁首下面的一塊，手機是從下面升上來的一頁
    const groups = [...new Set(QQ.more.map((p) => p.group))];
    document.body.insertAdjacentHTML('beforeend', `<div class="more" id="more" hidden>
      <div class="more__main">
        <section class="more__compact"><h2>逛青丘</h2><ul>${[{ id: 'home', label: '首頁', href: 'index.html' }, ...QQ.nav].map((p) => `<li><a href="${p.href}"${cur(p)}><strong>${p.label}</strong></a></li>`).join('')}</ul></section>
        ${groups.map((g) => `<section><h2>${g}</h2><ul>${QQ.more.filter((p) => p.group === g).map((p) => `<li><a href="${p.href}"${cur(p)}><strong>${p.label}</strong><small>${p.note}</small></a></li>`).join('')}</ul></section>`).join('')}
      </div>
      <div class="more__set">
        ${toggleHtml('theme', '夜色')}${toggleHtml('motion', '動畫')}
        <button type="button" class="link-btn" data-tour>請糯米再介紹一次</button>
        <a class="link-btn" href="index.html?intro">重看開場</a>
      </div>
    </div>`);
    // 手機：最下面一排
    const tab = (id, art, label, href) => `<a href="${href}" data-nav="${id}"${id === page ? ' aria-current="page"' : ''}>${QQ.art(art)}<span>${label}</span></a>`;
    document.body.insertAdjacentHTML('beforeend', `<nav class="tabs" aria-label="快速導覽">
      ${tab('map', 'map-scroll', '地圖', 'index.html#map')}${tab('characters', 'sakura', '人物', 'characters.html')}${tab('chapters', 'open-book', '章節', 'chapters.html')}
      <button type="button" data-open-more aria-expanded="false" aria-controls="more"${inMore ? ' class="is-current"' : ''}>${QQ.art('compass')}<span>更多</span></button>
    </nav>`);
    const more = document.getElementById('more');
    const btns = () => document.querySelectorAll('[data-open-more]');
    let from = null;
    QQ.closeMore = function (back) {
      if (more.hidden) return;
      more.hidden = true;
      root.classList.remove('has-more');
      btns().forEach((b) => b.setAttribute('aria-expanded', 'false'));
      if (back && from) from.focus({ preventScroll: true });
    };
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-toggle]');
      if (t) {
        if (t.dataset.toggle === 'theme') QQ.setTheme(!QQ.isNight()); else QQ.setMotion(QQ.still());
        return;
      }
      const b = e.target.closest('[data-open-more]');
      if (b) {
        if (!more.hidden) { QQ.closeMore(true); return; }
        from = b;
        more.hidden = false;
        root.classList.add('has-more');
        btns().forEach((x) => x.setAttribute('aria-expanded', 'true'));
        [...more.querySelectorAll('a')].find((a) => a.offsetParent).focus({ preventScroll: true });
        return;
      }
      if (!e.target.closest('.more') || e.target.closest('.more a, .more [data-tour]')) QQ.closeMore();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !more.hidden) { e.stopPropagation(); QQ.closeMore(true); } }, true);
  }

  // 夜色按鈕放在工具列最後面
  function setupTheme() {
    const tools = document.querySelector('.site-tools');
    if (tools) tools.insertAdjacentHTML('beforeend', `<button type="button" class="tool theme-btn" data-toggle="theme" aria-pressed="false" aria-label="夜色">${QQ.art('cloud-moon')}</button>`);
    syncToggles();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderNav();
    setupLightbox();
    renderLinks();
    setupSearch();
    setupProgress();
    setupTheme();
    setupCounter();
    // 每一頁自己的程式畫好內容以後
    setTimeout(() => { QQ.enhance(); QQ.setupToc(); }, 0);
    document.addEventListener('qq:reveal', () => QQ.setupToc());
  });
})();
