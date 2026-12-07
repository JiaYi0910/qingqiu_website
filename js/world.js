// 沉浸式青丘（每一頁共用）
// 整個畫面就是青丘：地圖一直活著；糯米在左下角當嚮導，點她會升起一串狐火（選單）；換頁時夜色從點的地方暈開。
// 首頁（body.w-home）：可以在地圖上走來走去，點地點，鏡頭衝進去就到了那個地方；
//   還有人間地圖、師門圖、「在地圖上看」一章走過的路（?ch=章號）、所有地點、青丘之外。
// 其他頁（body.w-page）：內容攤在一張紙上，背後是模糊的青丘，鏡頭停在跟這一頁有關的地方。
(function () {
  const QQ = window.QQ;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const body = document.body;
  const page = body.dataset.page;
  const isHome = body.classList.contains('w-home');

  // ---------- 地圖：青丘、人間、師門 ----------
  const MAPS = {
    main: { key: 'main', title: '青丘', image: QQ.map.image, width: QQ.map.width, height: QQ.map.height, hotspots: QQ.map.hotspots },
    renjian: { key: 'renjian', ...QQ.subMaps.renjian },
    shimen: { key: 'shimen', ...QQ.subMaps.shimen },
  };
  let M = MAPS.main;
  let route = null; // 首頁的「在地圖上看一章」（下面才建立）
  const onMain = (id) => MAPS.main.hotspots.find((h) => h.place === id);

  // ---------- 外殼：世界、換場景的墨、糯米 ----------
  body.insertAdjacentHTML('afterbegin', `
    <div class="world" id="world">
      <div class="world__cam">
        <div class="world__para"><div class="world__drift">
          <img class="world__map" alt="" draggable="false">
          <div class="world__life" aria-hidden="true"></div>
          <div class="world__clouds" aria-hidden="true"></div>
          <div class="world__spots"></div>
        </div></div>
      </div>
      <div class="world__mist" aria-hidden="true"></div>
      <div class="world__sky" aria-hidden="true"></div>
      <div class="world__vignette" aria-hidden="true"></div>
    </div>`);
  body.insertAdjacentHTML('beforeend', `
    <canvas class="world__fall" aria-hidden="true"></canvas>
    <div class="guide">
      <nav class="ring" id="ring" aria-label="網站" hidden></nav>
      <button type="button" class="guide__nuomi" id="guide" aria-expanded="false" aria-controls="ring" aria-label="糯米（點她打開選單）">
        <span class="guide__say" id="guide-say" aria-live="polite"></span>
        <img class="guide__img" src="images/icons/nuomi_hi.webp" alt="" width="104" height="104">
      </button>
    </div>
    <div class="veil" id="veil" aria-hidden="true"></div>`);
  // 頁尾：首頁放進「青丘之外」，其他頁放進那張紙的最下面
  const footer = $('body > .site-footer');
  if (footer) {
    if (isHome) { const box = $('#outside-footer'); if (box) box.appendChild(footer); } else if ($('body > main')) $('body > main').appendChild(footer);
  }

  const worldEl = $('#world');
  const cam = $('.world__cam');
  const mapImg = $('.world__map');
  const spots = $('.world__spots');

  // ---------- 鏡頭 ----------
  let view = { x: 0, y: 0, zoom: 1 };
  const scaleFor = (zoom) => Math.max(window.innerWidth / M.width, window.innerHeight / M.height) * zoom;
  function place() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = scaleFor(view.zoom);
    // 不讓地圖的邊露出來
    const hw = vw / 2 / s;
    const hh = vh / 2 / s;
    const x = Math.min(Math.max(view.x, hw), M.width - hw);
    const y = Math.min(Math.max(view.y, hh), M.height - hh);
    cam.style.transform = `translate(${vw / 2 - x * s}px, ${vh / 2 - y * s}px) scale(${s})`;
  }
  function flyTo(x, y, zoom) {
    view = { x, y, zoom };
    place();
  }
  function jumpTo(x, y, zoom) {
    cam.classList.add('is-instant');
    flyTo(x, y, zoom);
    void cam.offsetWidth;
    cam.classList.remove('is-instant');
  }
  window.addEventListener('resize', place);
  const homeView = () => (M.key === 'main' ? { x: M.width * 0.5, y: M.height * 0.47 } : { x: M.width / 2, y: M.height / 2 });

  // ---------- 換地圖（青丘、人間、師門） ----------
  function lifeHtml() {
    // 地圖上的生活：雲船、飛鳥、星燈巷的燈火、翠湖和東海的波光（只有青丘的大地圖有）
    let html = '<div class="w-boat"><img src="images/icons/cloud_boat.webp" alt=""></div>';
    const flock = (n) => Array.from({ length: n }, (_, i) => `<span class="w-bird" style="left:${i * 26 - (i % 2) * 10}px;top:${(i % 3) * 12}px;scale:${rand(0.75, 1.05).toFixed(2)}"></span>`).join('');
    html += `<div class="w-birds" style="--d:3s">${flock(4)}</div><div class="w-birds" style="--d:16s;top:120px">${flock(3)}</div>`;
    for (let i = 0; i < 14; i++) html += `<span class="w-glow" style="left:${rand(600, 735).toFixed(0)}px;top:${rand(560, 640).toFixed(0)}px;--d:${rand(-2, 0).toFixed(2)}s"></span>`;
    for (let i = 0; i < 9; i++) html += `<span class="w-glint" style="left:${rand(290, 430).toFixed(0)}px;top:${rand(415, 485).toFixed(0)}px;--d:${rand(0, 4).toFixed(2)}s"></span>`;
    for (let i = 0; i < 12; i++) html += `<span class="w-glint" style="left:${rand(1300, 1520).toFixed(0)}px;top:${rand(60, 300).toFixed(0)}px;--d:${rand(0, 4).toFixed(2)}s"></span>`;
    return html;
  }
  function cloudsHtml() {
    return Array.from({ length: 6 }, (_, i) => {
      const dur = rand(90, 160);
      return `<span class="w-cloud" style="top:${(80 + i * 150 + rand(-40, 40)).toFixed(0)}px;--s:${rand(0.8, 1.5).toFixed(2)};animation-duration:${dur.toFixed(0)}s;animation-delay:${(-rand(0, dur)).toFixed(0)}s"></span>`;
    }).join('');
  }
  // 地圖上已經畫了木牌和地名：按鈕蓋在木牌上，狐火掛在木牌正上方
  function spotsHtml() {
    return M.hotspots.map((h, i) => {
      const p = h.place ? QQ.place(h.place) : null;
      if (M.key === 'main' && !p) return '';
      const name = h.label || (p ? p.name : '');
      const away = M.key !== 'main' && h.place && onMain(h.place); // 往青丘大地圖的出口
      const kind = away || h.arrow ? ' world-spot--away' : p && p.kind === 'map' ? ' world-spot--map' : '';
      const w = h.w || 110;
      const hh = h.h || 38;
      return `<button type="button" class="world-spot${kind}" data-i="${i}"
        style="left:${h.x - w / 2}px;top:${h.y - hh / 2}px;width:${w}px;height:${hh}px;--d:${(-rand(0, 5)).toFixed(2)}s" aria-label="${away ? '' : '走進'}${QQ.esc(name)}">
        <span class="world-spot__fire"></span><span class="world-spot__name">${QQ.esc(name)}</span></button>`;
    }).join('');
  }
  function setMap(key) {
    M = MAPS[key];
    cam.style.width = `${M.width}px`;
    cam.style.height = `${M.height}px`;
    mapImg.src = M.image;
    mapImg.width = M.width;
    mapImg.height = M.height;
    const rich = isHome && key === 'main';
    $('.world__life').innerHTML = rich ? lifeHtml() : '';
    $('.world__clouds').innerHTML = rich || !isHome ? cloudsHtml() : '';
    spots.innerHTML = isHome ? spotsHtml() : '';
    const tag = $('#w-mapname');
    if (tag) {
      tag.hidden = key === 'main';
      tag.textContent = M.title;
    }
    if (isHome && route) route.mark();
  }

  // ---------- 天色：網站的風格是「夜色仙俠」，青丘一直是夜裡（css/world.css 的 .world__sky） ----------

  // ---------- 滑鼠一動，遠近的東西分開移動（有景深） ----------
  // 只在首頁；直接改那幾層的 transform（不改整頁共用的變數，不然每一格畫面整頁都要重算），滑鼠停下來就不再算
  const tilt = { x: 0, y: 0 }; // 滑鼠在畫面上的哪裡（-1～1），飄落的花瓣也會看
  if (isHome && !reduce && window.matchMedia('(pointer: fine)').matches) {
    let tx = 0;
    let ty = 0;
    let busy = false;
    const para = $('.world__para');
    const clouds = $('.world__clouds');
    const mark = $('.w-hero__art');
    const px = (v) => `${v.toFixed(1)}px`;
    function step() {
      tilt.x += (tx - tilt.x) * 0.08;
      tilt.y += (ty - tilt.y) * 0.08;
      const done = Math.abs(tx - tilt.x) < 0.003 && Math.abs(ty - tilt.y) < 0.003;
      if (done) { tilt.x = tx; tilt.y = ty; }
      const { x, y } = tilt;
      if (body.classList.contains('in-scene')) {
        // 背後的地圖是模糊的，不動它；只讓那幅畫跟著滑鼠轉一點點
        const art = $('.scene__painting');
        if (art) art.style.transform = `perspective(900px) rotateY(${(x * -5).toFixed(2)}deg) rotateX(${(y * 4).toFixed(2)}deg)`;
      } else {
        para.style.transform = `translate(${px(x * -14)}, ${px(y * -10)})`;
        clouds.style.transform = `translate(${px(x * -26)}, ${px(y * -18)})`;
        if (mark) mark.style.transform = `translate(${px(x * -10)}, ${px(y * -6)})`;
      }
      busy = !done;
      if (busy) requestAnimationFrame(step);
    }
    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!busy) { busy = true; requestAnimationFrame(step); }
    }, { passive: true });
  }

  // ---------- 夜裡的雪、往上飄的金色狐火、幾片櫻花 ----------
  const canvas = $('.world__fall');
  const ctx = canvas.getContext('2d');
  let flakes = [];
  // 發光的小點先畫好一張（每一格直接貼上去，不用每次重畫漸層）
  function sprite(inner, outer) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.28, inner);
    grd.addColorStop(0.5, outer);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 32, 32);
    return c;
  }
  const FIRE = sprite('#fff3cf', 'rgba(255, 196, 102, 0.55)');
  const SNOW = sprite('#ffffff', 'rgba(210, 225, 255, 0.35)');
  function resize() {
    const dpr = 1; // 會動的小點，用螢幕原本的解析度畫就夠了（高解析度要多畫好幾倍，會卡）
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((window.innerWidth < 720 ? 28 : 52) * (isHome ? 1 : 0.5));
    flakes = Array.from({ length: n }, () => newFlake(true));
  }
  function newFlake(anywhere) {
    const roll = Math.random();
    const kind = roll < 0.3 ? 'fire' : roll < 0.88 ? 'snow' : 'petal';
    const up = kind === 'fire'; // 狐火往上飄，雪和花往下落
    return {
      kind,
      x: Math.random() * window.innerWidth,
      y: anywhere ? Math.random() * window.innerHeight : up ? window.innerHeight + 20 : -20,
      r: kind === 'petal' ? 3.5 + Math.random() * 3 : kind === 'fire' ? 5 + Math.random() * 7 : 3 + Math.random() * 4,
      vy: up ? -(0.18 + Math.random() * 0.35) : 0.3 + Math.random() * 0.55,
      sway: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI,
      a: kind === 'fire' ? 0.55 + Math.random() * 0.4 : 0.45 + Math.random() * 0.45,
      blink: Math.random() * Math.PI * 2,
    };
  }
  function draw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const mx = tilt.x;
    for (const f of flakes) {
      f.y += f.vy;
      f.sway += 0.012;
      f.spin += 0.01;
      const x = f.x + Math.sin(f.sway) * 18 - mx * 30 * (f.r / 8); // 越大的越近，滑鼠一動移得越多
      if (f.kind === 'petal') {
        ctx.globalAlpha = f.a;
        ctx.save();
        ctx.translate(x, f.y);
        ctx.rotate(f.spin);
        ctx.fillStyle = '#e9a9bd';
        ctx.beginPath();
        ctx.ellipse(0, 0, f.r, f.r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        f.blink += 0.03;
        ctx.globalAlpha = f.kind === 'fire' ? f.a * (0.65 + 0.35 * Math.sin(f.blink)) : f.a;
        const s = f.r * 2;
        ctx.drawImage(f.kind === 'fire' ? FIRE : SNOW, x - f.r, f.y - f.r, s, s);
      }
      if (f.y > window.innerHeight + 24 || f.y < -24) Object.assign(f, newFlake(false));
    }
    ctx.globalAlpha = 1;
    if (!document.hidden) requestAnimationFrame(draw);
  }
  if (!reduce) {
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  }

  // ---------- 換場景、換頁時暈開的夜色 ----------
  const veil = $('#veil');
  function veilIn(x, y) {
    veil.style.setProperty('--vx', `${x}px`);
    veil.style.setProperty('--vy', `${y}px`);
    veil.classList.remove('is-out');
    void veil.offsetWidth;
    veil.classList.add('is-in');
    return wait(600);
  }
  function veilOut() {
    veil.classList.remove('is-in');
    veil.classList.add('is-out');
    return wait(800).then(() => veil.classList.remove('is-out'));
  }
  // 從上一頁墨暈過來的：散開
  const root = document.documentElement;
  if (root.classList.contains('veiled')) {
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('unveil')));
    setTimeout(() => root.classList.remove('veiled', 'unveil'), 900);
  }
  // 按上一頁回來時（瀏覽器直接拿出存著的那一頁），把蓋著的墨拿掉
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    veil.classList.remove('is-in', 'is-out');
    root.classList.remove('veiled', 'unveil');
  });
  const playing = () => !!(QQ.player && QQ.player.isPlaying && QQ.player.isPlaying());
  function go(href, x, y) {
    veilIn(x == null ? window.innerWidth / 2 : x, y == null ? window.innerHeight / 2 : y).then(() => {
      try { sessionStorage.setItem('qq-veil', '1'); } catch (e) { /* 沒關係 */ }
      location.href = href;
    });
  }
  // 網站裡的連結：墨暈開再換頁（音樂在播的時候交給播放器，換頁才不會斷）
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      // 首頁裡的 #outside、#places、#people：直接打開那個場景
      if (isHome && url.hash) { e.preventDefault(); openHash(url.hash); }
      return;
    }
    if (playing() || reduce) return;
    e.preventDefault();
    go(url.href, e.clientX, e.clientY);
  });

  // ---------- 糯米：左下角的嚮導 ----------
  const guide = $('.guide');
  const guideBtn = $('#guide');
  const guideImg = $('.guide__img');
  const say = $('#guide-say');
  let sayTimer = 0;
  let idleTimer = 0;
  let sleepTimer = 0;
  const IDLE_LINES = [
    '點地圖上的狐火，我帶你走進去！',
    '星燈巷的油豆腐最好吃了！',
    '要去別的地方的話，點我一下～',
    '師父說不可以亂跑……可是跟我一起就沒關係！',
    '初雪坡有九十九階喔，我以前爬到第四十三階就爬不動了……',
  ];
  let lineNo = 0;
  function face(name) { guideImg.src = `images/icons/${name}.webp`; }
  function talk(text, ms, action) {
    clearTimeout(sayTimer);
    say.textContent = text;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = action.label;
      b.addEventListener('click', (e) => { e.stopPropagation(); guide.classList.remove('is-talking'); action.run(); });
      say.appendChild(b);
    }
    guide.classList.add('is-talking');
    sayTimer = setTimeout(() => guide.classList.remove('is-talking'), ms || 3800);
  }
  function awake() {
    clearTimeout(idleTimer);
    clearTimeout(sleepTimer);
    if (guideImg.src.includes('nuomi_sleepy')) face('nuomi_hi');
    if (!isHome) return; // 內容頁讓人好好看字，糯米不吵
    idleTimer = setTimeout(() => { talk(IDLE_LINES[lineNo++ % IDLE_LINES.length]); awake(); }, 26000);
    sleepTimer = setTimeout(() => { face('nuomi_sleepy'); talk('呼……嚕……', 3500); }, 75000);
  }
  document.addEventListener('pointerdown', awake);
  awake();

  // ---------- 狐火串（選單）：從糯米身邊一顆一顆升上去 ----------
  const ring = $('#ring');
  const pageEntry = (id) => QQ.pages.find((p) => p.id === id);
  const MENU = [
    { id: 'map', icon: 'map', label: '主畫面', href: 'index.html', go: 'map' },
    { id: 'people', icon: 'zhaozhao_hi', label: '青丘的人們', href: 'index.html#people', go: 'people' },
    ...['chapters', 'timeline', 'quotes', 'items', 'lore', 'au', 'music', 'merch'].map(pageEntry).filter(Boolean),
    { id: 'route', icon: 'location', label: '一章一章看', href: 'index.html?ch=0', go: 'route' },
    { id: 'places', icon: 'pin', label: '所有地點', href: 'index.html#places', go: 'places' },
    { id: 'outside', icon: 'megaphone', label: '青丘之外', href: 'index.html#outside', go: 'outside' },
  ];
  function buildRing() {
    // 往上排成微微彎的一串；畫面不夠高就排成兩串
    const per = Math.max(4, Math.floor((window.innerHeight - 190) / 54));
    ring.innerHTML = MENU.map((m, i) => {
      const col = Math.floor(i / per);
      const k = i % per;
      const y = -(70 + k * 54);
      const x = 40 + Math.sin(k * 0.42) * 46 + col * 190;
      const here = m.id === page || (m.id === 'people' && page === 'characters');
      const attrs = `class="ring__item" style="--x:${x.toFixed(0)}px;--y:${y}px;--d:${(i * 0.04).toFixed(2)}s"${here ? ' aria-current="page"' : ''}`;
      const inner = `<span class="ring__fire"><img src="images/icons/${m.icon}.webp" alt=""></span><span class="ring__label">${QQ.esc(m.label)}</span>`;
      return isHome && m.go ? `<button type="button" ${attrs} data-go="${m.go}">${inner}</button>` : `<a ${attrs} href="${m.href}">${inner}</a>`;
    }).join('');
  }
  let dim = null;
  function openRing() {
    buildRing();
    ring.hidden = false;
    guide.classList.add('is-open');
    guideBtn.setAttribute('aria-expanded', 'true');
    dim = document.createElement('div');
    dim.className = 'ring-dim';
    dim.addEventListener('click', closeRing);
    body.appendChild(dim);
    face('nuomi_happy');
    talk('想去哪裡？', 2400);
    const first = ring.querySelector('.ring__item');
    if (first) first.focus({ preventScroll: true });
  }
  function closeRing() {
    ring.hidden = true;
    guide.classList.remove('is-open');
    guideBtn.setAttribute('aria-expanded', 'false');
    if (dim) dim.remove();
    dim = null;
    face('nuomi_hi');
  }
  guideBtn.addEventListener('click', () => (ring.hidden ? openRing() : closeRing()));
  ring.addEventListener('click', (e) => {
    const item = e.target.closest('.ring__item');
    if (!item) return;
    closeRing();
    if (!item.dataset.go) return; // 一般連結：交給上面的「墨暈開再換頁」
    const r = item.getBoundingClientRect();
    homeAction(item.dataset.go, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !ring.hidden) closeRing();
  });

  // 第一次來、還沒選讀到哪裡：糯米問一聲（同一個分頁只問一次）
  function askProgress() {
    let asked = false;
    try { asked = sessionStorage.getItem('qq-asked') === '1'; } catch (e) { /* 沒關係 */ }
    if (QQ.progress !== null || asked || page === '404') return false;
    try { sessionStorage.setItem('qq-asked', '1'); } catch (e) { /* 沒關係 */ }
    talk('先跟我說你讀到第幾章，我才不會劇透！', 9000, { label: '選章節', run: () => { const b = $('.progress-btn'); if (b) b.click(); } });
    return true;
  }

  // ---------- 內容頁：鏡頭停在跟這一頁有關的地方，後面模糊 ----------
  const FOCUS = { characters: 'chuxuepo', chapters: 'qingqiu-zhidian', timeline: 'leijietai', quotes: 'baiyuetai', items: 'zhaozhao-jia', lore: 'shiqingxia', au: 'xingdengxiang', music: 'yunye', merch: 'xingdengxiang' };
  const PAGE_LINES = {
    characters: '這裡是大家的介紹！點名字可以跳過去。',
    chapters: '現在線、過去線，點上面的按鈕可以分開看。',
    timeline: '照真正發生的順序排的喔，從拜師那年開始。',
    quotes: '這些話，我都記得！',
    items: '每一樣東西，都有一個沒說出口的故事。',
    lore: '狐妖怎麼修行，這裡都有寫！',
    au: '如果大家生在現代……墨凌還是很兇。',
    music: '這是昭昭做的曲子，可以邊逛邊聽喔！',
    merch: '想要哪一個，就按「想要這個」！',
    '404': '這裡什麼都沒有……我們回去吧？',
  };
  if (!isHome) {
    let key = 'main';
    let h = onMain(FOCUS[page]);
    if (page === 'map') { // 地點頁：place.html?id=…
      const id = QQ.param ? QQ.param('id') : new URLSearchParams(location.search).get('id');
      h = onMain(id);
      if (!h) {
        const rj = MAPS.renjian.hotspots.find((x) => x.place === id);
        if (rj) { key = 'renjian'; h = rj; }
      }
    }
    setMap(key);
    if (h) jumpTo(h.x, h.y, 1.8); else jumpTo(M.width / 2, M.height / 2, 1.2);
    setTimeout(() => { if (!askProgress() && PAGE_LINES[page]) talk(PAGE_LINES[page], 3600); }, 1200);
    return;
  }

  // ==================== 以下只有首頁 ====================
  const hero = $('#w-hero');
  const scene = $('#scene');
  const sceneBg = $('.scene__bg');
  const stage = $('.scene__stage');
  const painting = $('#scene-painting');
  const sceneText = $('#scene-text');
  const sceneName = $('#scene-name');
  let inScene = null; // 現在在哪個場景

  function startMusic() {
    try { if (QQ.player && !QQ.player.started()) QQ.player.play(); } catch (e) { /* 沒關係 */ }
  }

  // 拖動地圖（手機畫面窄，看不到整張，要能滑來滑去）
  let drag = null;
  worldEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, s: scaleFor(view.zoom), moved: false };
  });
  worldEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return; // 只是點一下，不算拖
    if (!drag.moved) {
      drag.moved = true;
      cam.classList.add('is-instant');
      try { worldEl.setPointerCapture(e.pointerId); } catch (err) { /* 抓不到也能拖 */ }
    }
    const hw = window.innerWidth / 2 / drag.s;
    const hh = window.innerHeight / 2 / drag.s;
    view.x = Math.min(Math.max(drag.vx - dx / drag.s, hw), M.width - hw);
    view.y = Math.min(Math.max(drag.vy - dy / drag.s, hh), M.height - hh);
    place();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      cam.classList.remove('is-instant');
      // 拖完的那一下不要當成點了狐火
      const swallow = (ev) => ev.stopPropagation();
      worldEl.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => worldEl.removeEventListener('click', swallow, { capture: true }), 0);
    }
    drag = null;
  };
  worldEl.addEventListener('pointerup', endDrag);
  worldEl.addEventListener('pointercancel', endDrag);

  // ---------- 場景 ----------
  // 沒有插畫的地方，就從地圖上切那一塊來當畫
  function mapCrop(x, y) {
    const cw = Math.min(420, M.width);
    const ch = Math.min(280, M.height);
    const left = Math.min(Math.max(x - cw / 2, 0), M.width - cw);
    const top = Math.min(Math.max(y - ch / 2, 0), M.height - ch);
    return `background-image:url(${M.image});background-size:${(M.width / cw) * 100}% auto;background-position:${(left / (M.width - cw)) * 100}% ${(top / (M.height - ch)) * 100}%`;
  }
  function resetStage(kind) {
    stage.className = `scene__stage${kind === 'list' ? ' scene__stage--list' : ''}`;
    const ppl = $('#scene-people');
    if (ppl) ppl.remove();
    painting.hidden = kind === 'list';
    sceneText.hidden = false;
    sceneText.className = `scene__text${kind === 'list' ? ' scene__text--wide' : ''}`;
    [painting, sceneText, sceneName].forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
  }
  function showScene(name) {
    sceneName.textContent = name;
    scene.hidden = false;
    body.classList.add('in-scene');
    hero.classList.add('is-away');
    sceneText.scrollTop = 0;
    $('#scene-back').focus({ preventScroll: true });
  }

  function fillPlace(h) {
    const p = QQ.place(h.place);
    const region = QQ.region(p.region);
    const img = QQ.placeImages(p).find((im) => QQ.isRead(QQ.imageLevel(im)));
    if (img) {
      painting.innerHTML = `<img src="${QQ.esc(img.src)}" alt="${QQ.esc(img.caption)}"><figcaption>${QQ.esc(img.caption)}</figcaption>`;
      sceneBg.style.cssText = `background-image:url(${img.src})`;
    } else {
      painting.innerHTML = `<div class="scene__map" style="${mapCrop(h.x, h.y)}" role="img" aria-label="地圖上的${QQ.esc(p.name)}"></div><figcaption>${QQ.esc(M.title)}・${QQ.esc(p.name)}</figcaption>`;
      sceneBg.style.cssText = mapCrop(h.x, h.y).replace(/background-size:[^;]+/, 'background-size:400% auto');
    }
    let t = `<p><span class="tag tag--region">${QQ.esc(region ? region.name : '')}</span>${p.kind === 'map' ? ' <span class="tag tag--map">小說裡沒有寫到</span>' : ''}</p>`;
    const first = QQ.placeFirst(p.id);
    if (!QQ.isRead(first)) {
      t += `<p>${QQ.icon('lock')}這個地方在${QQ.chapterLabel(first)}才出現，先不劇透。</p><p><a class="cta" href="${QQ.placeHref(p.id)}">還是要看 →</a></p>`;
    } else {
      const pv = QQ.placeView(p);
      t += `<p>${QQ.esc(pv.tagline)}</p>`;
      if (pv.where) t += `<p class="scene__where">${QQ.esc(pv.where)}</p>`;
      (p.body || []).forEach((b) => { t += QQ.guard(b.level, `<p>${QQ.esc(b.text)}</p>`); });
      const chapters = QQ.chaptersAt(p.id).filter((c) => QQ.isRead(c.ch.no));
      if (chapters.length) t += `<div class="chips">${chapters.slice(0, 8).map((c) => QQ.chapterChip(c.ch.no)).join('')}</div>`;
      if (p.kind !== 'map') t += `<p><a class="cta" href="${QQ.placeHref(p.id)}">${QQ.esc(p.name)}的完整介紹 →</a></p>`;
    }
    // 往別張地圖：雲棲渡搭雲船去人間；初雪坡走進師門
    if (M.key === 'main' && p.id === 'yunqidu') t += `<p class="scene__portal"><button type="button" data-map="renjian">${QQ.icon('cloud_boat')}搭老船公的雲船，去人間</button></p>`;
    if (M.key === 'main' && p.id === 'chuxuepo') t += `<p class="scene__portal"><button type="button" data-map="shimen">${QQ.icon('broom')}爬上九十九階，走進師門</button></p>`;
    sceneText.innerHTML = t;
    return p;
  }

  function fillPeople() {
    sceneBg.style.cssText = `background-image:url(${MAPS.main.image});background-size:cover`;
    painting.hidden = true;
    sceneText.hidden = true;
    const figs = ['zhaozhao', 'moling', 'nuomi'].map((id) => {
      const c = (QQ.characters || []).find((x) => x.id === id);
      if (!c) return '';
      // 還沒讀到化形的讀者，看到的是狐狸的樣子
      const pic = c.portraitBefore && !QQ.isRead(c.portraitBefore.level) ? c.portraitBefore : c.portrait;
      return `<a class="w-figure" href="${QQ.charHref(c.id)}"><img src="${QQ.esc(pic.src)}" alt="${QQ.esc(c.name)}">
        <span class="w-figure__name">${QQ.esc(c.name)}</span><span class="w-figure__line">${QQ.esc(c.tagline)}</span></a>`;
    }).join('');
    stage.insertAdjacentHTML('afterbegin', `<div class="scene__people" id="scene-people">${figs}</div>`);
    sceneText.hidden = false;
    sceneText.innerHTML = `<p>青丘初雪坡的師門裡，有一隻最笨的小狐狸、一個很會管人的師兄，後來，還有一隻在雪窩裡撿到的小毛球。</p>
      <p><a class="cta" href="characters.html">所有角色和關係圖 →</a></p>`;
  }

  function fillPlaces() {
    sceneBg.style.cssText = `background-image:url(${MAPS.main.image});background-size:cover`;
    const byRegion = new Map();
    (QQ.places || []).forEach((p) => {
      if (!byRegion.has(p.region)) byRegion.set(p.region, []);
      byRegion.get(p.region).push(p);
    });
    let t = '<p>青丘、雲野，還有霧外面的人間。點名字走進去。</p><div class="w-regions">';
    byRegion.forEach((list, id) => {
      const r = QQ.region(id);
      t += `<section><h3>${QQ.esc(r ? r.name : id)}</h3><ul>${list.map((p) => {
        const known = QQ.isRead(QQ.placeFirst(p.id)) || p.kind === 'map';
        return `<li><a href="${QQ.placeHref(p.id)}">${QQ.esc(p.name)}</a>${known ? '' : ` <small>${QQ.icon('lock')}</small>`}</li>`;
      }).join('')}</ul></section>`;
    });
    sceneText.innerHTML = `${t}</div>`;
  }

  function fillOutside() {
    sceneBg.style.cssText = `background-image:url(${MAPS.main.image});background-size:cover`;
    const box = $('#outside');
    sceneText.innerHTML = '';
    sceneText.appendChild(box);
    box.hidden = false;
    // 最近更新：寫到第幾章、KadoKado 上架到第幾章，加上 updates.js 的最新三筆
    const upd = $('#updates');
    if (upd && !upd.dataset.done) {
      upd.dataset.done = '1';
      const chs = QQ.chapters || [];
      const done = chs.length && chs.every((c) => c.written);
      const kado = chs.filter((c) => c.kado).slice(-1)[0];
      let html = '<div class="chips">';
      if (done) html += `<a class="chip" href="chapters.html">${QQ.icon('book_open')}《墨染櫻雪》全書完結</a>`;
      if (kado) html += `<a class="chip" href="https://www.kadokado.com.tw/chapter/${encodeURIComponent(kado.kado)}" target="_blank" rel="noopener">${QQ.icon('star')}KadoKado 上架到${QQ.chapterLabel(kado.no)} ↗</a>`;
      html += '</div>';
      html += `<ul>${(QQ.updates || []).slice(0, 3).map((u) => `<li><time datetime="${QQ.esc(u.date)}">${QQ.esc(u.date)}</time><span>${QQ.esc(u.text)}</span></li>`).join('')}</ul>`;
      upd.innerHTML = html;
    }
  }

  async function enter(kind, fill, name, x, y) {
    startMusic();
    await veilIn(x, y);
    if (inScene && inScene.btn) inScene.btn.classList.remove('is-on');
    inScene = { kind };
    resetStage(kind === 'places' || kind === 'outside' ? 'list' : 'place');
    fill();
    showScene(name);
    veilOut();
  }

  async function openSpot(btn) {
    if (inScene) return;
    const h = M.hotspots[Number(btn.dataset.i)];
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    // 師門圖的小地方：到初雪坡頁的那一段；師門圖上連到章節的：到章節頁
    if (M.key === 'shimen' && !h.place) {
      if (h.spot) {
        const i = (QQ.place('chuxuepo').spots || []).findIndex((s) => s.name === h.spot);
        go(`${QQ.placeHref('chuxuepo')}${i >= 0 ? `#spot-${i}` : ''}`, cx, cy);
      } else if (h.ch != null) go(QQ.chapterHref(h.ch), cx, cy);
      return;
    }
    // 人間、師門往青丘的出口：回到大地圖，飛到那個地方
    if (M.key !== 'main' && onMain(h.place)) {
      await switchMap('main', cx, cy);
      const back = onMain(h.place);
      flyTo(back.x, back.y, 1.6);
      talk(`回到${QQ.place(h.place).name}了！`, 2400);
      return;
    }
    startMusic();
    const p = QQ.place(h.place);
    face('nuomi_happy');
    talk(p.kind === 'map' ? `${p.name}！這裡我還沒去過耶。` : `${p.name}到了！`, 2600);
    btn.classList.add('is-on');
    hero.classList.add('is-away');
    flyTo(h.x, h.y, 2.8);
    await wait(900);
    await veilIn(cx, cy);
    inScene = { kind: 'place', btn, h };
    resetStage('place');
    fillPlace(h);
    showScene(p.name);
    face('nuomi_hi');
    veilOut();
  }

  async function switchMap(key, x, y) {
    await veilIn(x, y);
    scene.hidden = true;
    body.classList.remove('in-scene');
    inScene = null;
    setMap(key);
    const c = homeView();
    jumpTo(c.x, c.y, key === 'main' ? 1.2 : 1);
    hero.classList.add('is-away');
    veilOut();
  }

  async function closeScene() {
    if (!inScene) return;
    await veilIn(window.innerWidth / 2, window.innerHeight / 2);
    scene.hidden = true;
    body.classList.remove('in-scene');
    if (inScene.h) {
      inScene.btn.classList.remove('is-on');
      flyTo(inScene.h.x, inScene.h.y, 1.3);
    }
    inScene = null;
    veilOut();
  }

  function homeAction(goTo, x, y) {
    if (goTo === 'map') {
      if (M.key !== 'main') { switchMap('main', x, y); return; }
      if (inScene) { closeScene().then(() => { const c = homeView(); flyTo(c.x, c.y, 1); }); return; }
      if (route) route.hide();
      hero.classList.remove('is-away');
      const c = homeView();
      flyTo(c.x, c.y, 1);
      return;
    }
    if (goTo === 'people') enter('people', fillPeople, '青丘的人們', x, y);
    if (goTo === 'places') enter('places', fillPlaces, '所有地點', x, y);
    if (goTo === 'outside') enter('outside', fillOutside, '青丘之外', x, y);
    if (goTo === 'route') {
      const run = () => route.show(route.current == null ? route.list()[0].no : route.current, true);
      if (inScene) closeScene().then(run); else run();
    }
  }
  function openHash(hash) {
    const key = hash.replace('#', '');
    if (['people', 'places', 'outside'].includes(key)) homeAction(key, window.innerWidth / 2, window.innerHeight / 2);
  }

  spots.addEventListener('click', (e) => {
    const btn = e.target.closest('.world-spot');
    if (btn) openSpot(btn);
  });
  sceneText.addEventListener('click', (e) => {
    const b = e.target.closest('[data-map]');
    if (!b) return;
    const r = b.getBoundingClientRect();
    switchMap(b.dataset.map, r.left + r.width / 2, r.top + r.height / 2).then(() => talk(b.dataset.map === 'renjian' ? '這裡就是人間！雨好多……' : '這是師門！我住的地方～', 3000));
  });
  $('#scene-back').addEventListener('click', closeScene);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ring.hidden && inScene) closeScene();
  });
  $('#w-enter').addEventListener('click', () => {
    startMusic();
    hero.classList.add('is-away');
    flyTo(M.width * 0.48, M.height * 0.42, 1.35);
    talk('走吧！點地圖上的狐火，或點我打開選單～', 3600);
  });
  // 主選單的其他項目：人物誌、一章一章看、青丘之外；「更多」打開糯米的狐火串
  hero.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    if (b.dataset.go === 'more') { openRing(); return; }
    const r = b.getBoundingClientRect();
    homeAction(b.dataset.go, r.left + r.width / 2, r.top + r.height / 2);
  });

  // ---------- 在地圖上看一章（網址 ?ch=章號） ----------
  // 地圖上只亮這一章出現的地方，號碼是這一章 places 的順序；人間、師門的地方，點清單裡的名字會換過去那張地圖
  route = (function () {
    const panel = $('#w-route');
    const list = () => QQ.chapters.filter((c) => c.written && (c.places || []).length);
    const revealed = new Set();
    let current = null;
    let ch = null;

    // 這一站在某張地圖上的木牌
    function spotIndex(map, s) {
      const hs = map.hotspots;
      if (map.key === 'shimen') {
        const exact = s.spot ? hs.findIndex((h) => h.spot === s.spot) : -1;
        if (exact >= 0 && s.id === 'chuxuepo') return exact;
        return hs.findIndex((h) => h.place === s.id);
      }
      return hs.findIndex((h) => h.place === s.id);
    }
    function whereOf(s) {
      if (s.id === 'chuxuepo' && s.spot && spotIndex(MAPS.shimen, s) >= 0 && MAPS.shimen.hotspots[spotIndex(MAPS.shimen, s)].spot) return 'shimen';
      if (spotIndex(MAPS.main, s) < 0 && spotIndex(MAPS.renjian, s) >= 0) return 'renjian';
      return 'main';
    }
    function unlocked() { return ch && (QQ.isRead(ch.no) || revealed.has(ch.no)); }

    function mark() {
      worldEl.classList.toggle('is-route', !!ch && unlocked());
      spots.querySelectorAll('.on-route').forEach((el) => el.classList.remove('on-route'));
      spots.querySelectorAll('.route-no').forEach((el) => el.remove());
      if (!ch || !unlocked()) return;
      const nums = new Map();
      ch.places.forEach((s, i) => {
        const k = spotIndex(M, s);
        if (k >= 0) nums.set(k, [...(nums.get(k) || []), i + 1]);
      });
      nums.forEach((n, k) => {
        const el = spots.querySelector(`[data-i="${k}"]`);
        if (!el) return;
        el.classList.add('on-route');
        el.insertAdjacentHTML('beforeend', `<span class="route-no">${n.join('・')}</span>`);
      });
    }

    function setParam(no) {
      try {
        const u = new URL(location.href);
        if (no == null) u.searchParams.delete('ch'); else u.searchParams.set('ch', no);
        history.replaceState(null, '', u);
      } catch (e) { /* 沒關係 */ }
    }

    function show(no, fly) {
      const all = list();
      ch = all.find((c) => c.no === no) || null;
      if (!ch) { hide(); return; }
      current = ch.no;
      hero.classList.add('is-away');
      const i = all.indexOf(ch);
      const prev = all[i - 1];
      const next = all[i + 1];
      let html = `<div class="w-route__head"><h2>${QQ.chapterLabel(ch.no)}〈${QQ.esc(ch.title)}〉走過的地方</h2>
        <div class="w-route__nav">
          <button type="button" data-go="${prev ? prev.no : ''}"${prev ? '' : ' disabled'}>← 上一章</button>
          <button type="button" data-go="${next ? next.no : ''}"${next ? '' : ' disabled'}>下一章 →</button>
        </div>
        <button type="button" class="w-route__close" data-close aria-label="關掉，回到整張地圖">×</button></div><div class="w-route__body">`;
      if (unlocked()) {
        const names = { renjian: '人間地圖', shimen: '師門圖' };
        html += `<p>${QQ.esc(ch.summary)}</p><ol>${ch.places.map((s, k) => {
          const p = QQ.place(s.id);
          const where = whereOf(s);
          return `<li><span class="route-no">${k + 1}</span><div><button type="button" class="w-route__step" data-step="${k}">${QQ.esc(p ? p.name : s.id)}${s.spot ? `・${QQ.esc(s.spot)}` : ''}</button>${where !== 'main' ? `<span class="w-route__where">${names[where]}</span>` : ''}${s.what ? `<p>${QQ.esc(s.what)}</p>` : ''}</div></li>`;
        }).join('')}</ol><p><a href="${QQ.chapterHref(ch.no)}">去章節頁 →</a></p>`;
      } else {
        html += `<p>${QQ.icon('lock')}你還沒讀到${QQ.chapterLabel(ch.no)}，地點先不亮。</p><p><button type="button" class="w-route__step" data-reveal>還是要看</button></p>`;
      }
      panel.innerHTML = `${html}</div>`;
      panel.hidden = false;
      setParam(ch.no);
      // 這一章大部分的地方在哪張地圖，就換到那張
      if (unlocked()) {
        const where = ch.places.map(whereOf);
        const want = where.includes('main') ? 'main' : where[0];
        if (want !== M.key) { setMap(want); const c = homeView(); jumpTo(c.x, c.y, 1); }
        mark();
        if (fly) fitRoute();
      } else mark();
    }
    function fitRoute() {
      const pts = ch.places.map((s) => M.hotspots[spotIndex(M, s)]).filter(Boolean);
      if (!pts.length) return;
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.5, 200);
      const zoom = Math.max(1, Math.min(2.2, (M.width * 0.55) / span));
      // 桌機右邊有路線，把地方往左挪一點
      const s = scaleFor(zoom);
      flyTo(cx + (window.innerWidth > 720 ? 190 / s : 0), cy + (window.innerWidth > 720 ? 0 : (window.innerHeight * 0.2) / s), zoom);
    }
    function hide() {
      ch = null;
      panel.hidden = true;
      panel.innerHTML = '';
      setParam(null);
      mark();
    }
    panel.addEventListener('click', (e) => {
      const g = e.target.closest('[data-go]');
      if (g && g.dataset.go !== '') { show(Number(g.dataset.go), true); return; }
      if (e.target.closest('[data-close]')) { hide(); const c = homeView(); flyTo(c.x, c.y, 1); return; }
      if (e.target.closest('[data-reveal]')) { revealed.add(current); show(current, true); return; }
      const st = e.target.closest('[data-step]');
      if (st) {
        const s = ch.places[Number(st.dataset.step)];
        const where = whereOf(s);
        const fly = () => { const k = spotIndex(M, s); if (k >= 0) flyTo(M.hotspots[k].x, M.hotspots[k].y, 2); };
        if (where !== M.key) {
          const r = st.getBoundingClientRect();
          switchMap(where, r.left, r.top + r.height / 2).then(() => { mark(); fly(); });
        } else fly();
      }
    });
    return { show, hide, mark, list, get current() { return current; } };
  })();

  // ---------- 開場 ----------
  setMap('main');
  const c0 = homeView();
  jumpTo(c0.x, c0.y, 1);
  const intro = $('#w-intro');
  let seen = false;
  try { seen = sessionStorage.getItem('qq-intro') === '1'; } catch (e) { /* 存不了就每次都播 */ }
  const heroAnims = '.w-hero__art, .w-hero__panel > *, .w-menu__item';
  function greet() {
    setTimeout(() => { if (!askProgress()) talk('我是糯米！想去別的地方，就點我一下～', 4200); }, 2400);
  }
  // 網址帶著 ?ch=、?place=（從地點頁的「青丘地圖」回來）、#outside 這些：直接打開，不播開場
  const chParam = new URLSearchParams(location.search).get('ch');
  const placeParam = new URLSearchParams(location.search).get('place');
  const direct = chParam != null || placeParam != null || ['#people', '#places', '#outside'].includes(location.hash);
  if (!reduce && !direct && (!seen || /[?&]intro\b/.test(location.search))) {
    intro.hidden = false;
    document.querySelectorAll(heroAnims).forEach((el) => { el.style.animationPlayState = 'paused'; });
    let ended = false;
    const done = () => {
      if (ended) return;
      ended = true;
      intro.hidden = true;
      document.querySelectorAll(heroAnims).forEach((el) => { el.style.animationPlayState = ''; });
      try { sessionStorage.setItem('qq-intro', '1'); } catch (e) { /* 沒關係 */ }
      greet();
    };
    intro.addEventListener('animationend', (e) => { if (e.target === intro) done(); });
    intro.querySelector('.w-intro__skip').addEventListener('click', done);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !intro.hidden) done(); });
  } else {
    greet();
  }
  if (chParam != null) {
    const no = Number(chParam);
    const all = route.list();
    route.show(all.some((c) => c.no === no) ? no : all[0].no, true);
  } else if (placeParam) {
    if (!onMain(placeParam) && MAPS.renjian.hotspots.some((h) => h.place === placeParam)) setMap('renjian');
    const k = M.hotspots.findIndex((h) => h.place === placeParam);
    const btn = k >= 0 ? spots.querySelector(`[data-i="${k}"]`) : null;
    hero.classList.add('is-away');
    if (btn) { jumpTo(M.hotspots[k].x, M.hotspots[k].y, 1.4); openSpot(btn); }
  } else if (direct) {
    openHash(location.hash);
  }
})();
