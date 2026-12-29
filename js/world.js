// 主畫面、青丘地圖和場景（index.html）
// 同一頁疊了三層：主畫面 → 蓋滿畫面的地圖 → 走進去的地方（js/scene.js），中間用一片雲霧換過去。
// 現在在哪一層都寫在網址上，按上一頁就會回到剛才的地方：
//   index.html              主畫面（#places 所有地點、#outside 青丘之外：在主畫面上打開一張卷軸）
//   index.html#map          青丘地圖        ?map=renjian 人間地圖、?map=shimen 師門圖
//   index.html?place=代號   走進那個地方
//   index.html?ch=章號      在地圖上看一章走過的地方
// 地圖的圖、狐火都在同一個容器（.qmap__cam）裡一起移動、縮放，座標直接用 js/data/map.js 的原圖像素，不用另外換算。
(function () {
  const QQ = window.QQ;
  const $ = (s) => document.querySelector(s);
  const { esc } = QQ;
  const body = document.body;
  const root = document.documentElement;
  const home = $('#home');
  const box = $('#qmap');
  const sceneEl = $('#scene');
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const small = window.matchMedia('(max-width: 899px)');

  // ==================== 主畫面 ====================
  QQ.fx($('.title__fx'), QQ.isNight() ? 'white motes' : 'petals mist');
  // 目前讀到哪裡、上次走到哪裡（從地圖回來的時候會再更新一次）
  function fillTitle() {
    const el = $('#hero-read');
    el.innerHTML = QQ.progress === null
      ? `${QQ.art('bookmark')}<span>有防劇透，先選讀到哪裡就不怕。</span><button type="button" class="link-btn" data-open-progress>選章節</button>`
      : `${QQ.art('bookmark')}<span>${QQ.progress >= QQ.ALL ? '現在全部顯示' : `目前讀到${QQ.chapterLabel(QQ.progress)}`}</span><button type="button" class="link-btn" data-open-progress>調整</button>`;
    const last = QQ.prefs.last && whereIs(QQ.prefs.last) && QQ.isRead(QQ.placeFirst(QQ.prefs.last)) ? QQ.place(QQ.prefs.last) : null;
    const go2 = $('#title-last');
    go2.hidden = !last;
    if (last) { go2.href = `index.html?place=${encodeURIComponent(last.id)}`; go2.querySelector('span').textContent = `回到${last.name}`; }
  }

  // 所有地點：照區域排
  function fillPlaces() {
    const seen = new Set(QQ.visited());
    $('#places-list').innerHTML = Object.keys(QQ.regions).map((id) => {
      const list = QQ.places.filter((p) => p.region === id);
      if (!list.length) return '';
      return `<section><h3>${QQ.icon(QQ.region(id).icon)}${esc(QQ.region(id).name)}</h3><ul>${list.map((p) => {
        const known = p.kind === 'map' || QQ.isRead(QQ.placeFirst(p.id));
        return `<li><a href="index.html?place=${encodeURIComponent(p.id)}">${esc(p.name)}</a>${known ? '' : `<small>${QQ.art('spoiler-lock')}還沒讀到</small>`}${seen.has(p.id) ? '<small class="is-seen">去過</small>' : ''}</li>`;
      }).join('')}</ul></section>`;
    }).join('');
  }

  // 最近更新：寫到第幾章、KadoKado 上架到第幾章，加上 updates.js 的最新三筆
  (function fillUpdates() {
    const chs = QQ.chapters;
    const kado = chs.filter((c) => c.kado).slice(-1)[0];
    let html = '<div class="chips">';
    if (chs.every((c) => c.written)) html += `<a class="chip" href="chapters.html">${QQ.icon('book_open')}《墨染櫻雪》全書完結</a>`;
    if (kado) html += `<a class="chip" href="https://www.kadokado.com.tw/chapter/${encodeURIComponent(kado.kado)}" target="_blank" rel="noopener">${QQ.icon('star')}KadoKado 上架到${QQ.chapterLabel(kado.no)} ↗</a>`;
    $('#updates').innerHTML = `<h3>最近更新</h3>${html}</div><ul>${QQ.updates.slice(0, 3).map((u) => `<li><time datetime="${esc(u.date)}">${esc(u.date)}</time><span>${esc(u.text)}</span></li>`).join('')}</ul>`;
  })();

  // 所有地點、青丘之外：原本就寫在 index.html 裡（沒有開 JavaScript 的人也看得到），打開的時候搬進卷軸
  const SHEETS = { places: '所有地點', outside: '青丘之外' };
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'places') fillPlaces();
    const spot = document.createComment(id);
    el.replaceWith(spot);
    const copy = $('.site-footer .copyright');
    if (id === 'outside' && copy && !el.querySelector('.copyright')) el.appendChild(copy.cloneNode(true));
    QQ.openScroll({ title: SHEETS[id], html: el, wide: true, onclose: () => { spot.replaceWith(el); if (location.hash === `#${id}`) try { history.replaceState(history.state, '', urlOf(now)); } catch (e) { /* 沒關係 */ } } });
  }

  // ==================== 地圖 ====================
  const MAPS = {
    main: { key: 'main', name: '青丘', title: '青丘地圖', ...QQ.map },
    renjian: { key: 'renjian', name: '人間', ...QQ.subMaps.renjian },
    shimen: { key: 'shimen', name: '師門', ...QQ.subMaps.shimen },
  };
  const FIRE = { novel: 'foxfire-pink', map: 'foxfire-blue', away: 'cloud-ferry' };
  const onMain = (id) => MAPS.main.hotspots.find((h) => h.place === id);
  const whereIs = (id) => ['main', 'renjian'].find((k) => MAPS[k].hotspots.some((h) => h.place === id));
  let M = null;

  box.innerHTML = `
    <div class="qmap__stage" id="qmap-stage" tabindex="0" role="group" aria-label="青丘地圖。方向鍵移動，加號、減號放大縮小；也可以打開地點清單。">
      <div class="qmap__cam"><img class="qmap__img" alt="" draggable="false"><div class="qmap__life" aria-hidden="true"></div><div class="qmap__spots"></div></div>
    </div>
    <div class="qmap__edge" aria-hidden="true"></div>
    <div class="qmap__maps" role="group" aria-label="換一張地圖">${Object.values(MAPS).map((m) => `<button type="button" class="slip" data-map="${m.key}">${m.name}</button>`).join('')}</div>
    <div class="qmap__tools" role="group" aria-label="地圖工具">
      <button type="button" class="orb orb--list" data-side aria-controls="qmap-side" aria-expanded="false">${QQ.art('search-jade')}<span class="orb__tag">找地點</span></button>
      <button type="button" class="orb" data-zoom="in" aria-label="放大">${QQ.pic('M12 5v14M5 12h14')}</button>
      <button type="button" class="orb" data-zoom="out" aria-label="縮小">${QQ.pic('M5 12h14')}</button>
      <button type="button" class="orb" data-zoom="reset" aria-label="回到整張地圖">${QQ.pic('M4 5v5h5M4.6 10A8 8 0 1 1 4 13')}</button>
    </div>
    <aside class="leaf leaf--list" id="qmap-side" aria-label="地點清單" hidden>
      <div class="leaf__head"><h2 tabindex="-1">找地點</h2><button type="button" class="orb" data-side aria-label="收起地點清單">${QQ.pic('M6.5 6.5l11 11M17.5 6.5l-11 11')}</button></div>
      <label class="find leaf__find">${QQ.art('search-jade')}<input type="search" placeholder="地名" aria-label="找這張地圖上的地名" autocomplete="off"></label>
      <div class="leaf__body" id="qmap-list"></div>
      <p class="leaf__seen" id="qmap-seen" hidden></p>
      <ul class="leaf__legend" aria-label="圖例">
        <li>${QQ.art(FIRE.novel)}小說裡的地方</li><li>${QQ.art(FIRE.map)}只在地圖上的地名</li><li class="is-away">${QQ.art(FIRE.away)}往青丘的路</li>
      </ul>
    </aside>
    <aside class="leaf leaf--route" id="drawer" hidden tabindex="-1" aria-labelledby="drawer-name">
      <div class="leaf__head"><h2 id="drawer-name"></h2><button type="button" class="orb" data-close aria-label="收起這一章">${QQ.pic('M6.5 6.5l11 11M17.5 6.5l-11 11')}</button></div>
      <div class="leaf__body drawer__body"></div>
    </aside>`;
  const stage = $('#qmap-stage');
  const camEl = $('.qmap__cam');
  const spots = $('.qmap__spots');
  const side = $('#qmap-side');
  const drawer = $('#drawer');
  const drawerBody = $('.drawer__body');
  const find = $('.leaf__find input');

  // ---------- 鏡頭：cam 是畫面中間對到地圖上的哪一點，s 是縮放 ----------
  const cam = { x: 768, y: 480, s: 1 };
  const MAX = 2.6;
  // 沒有被抽屜蓋住的那一塊
  function free() {
    const W = stage.clientWidth || 1;
    const H = stage.clientHeight || 1;
    if (drawer.hidden) return { w: W, h: H, W, H };
    return small.matches ? { w: W, h: Math.max(160, H - drawer.offsetHeight), W, H } : { w: Math.max(240, W - drawer.offsetWidth - 40), h: H, W, H };
  }
  const whole = () => Math.min(stage.clientWidth / M.width, stage.clientHeight / M.height); // 整張都看得到
  const cover = () => Math.max(stage.clientWidth / M.width, stage.clientHeight / M.height); // 蓋滿畫面
  const base = () => clamp(cover(), 0.6, 1.5); // 一開始的大小：蓋滿整個畫面，像站在畫前面
  let settleTimer = 0;
  function place() {
    const f = free();
    cam.s = clamp(cam.s, Math.min(whole(), base()), MAX);
    const hw = f.w / 2 / cam.s;
    const hh = f.h / 2 / cam.s;
    cam.x = hw * 2 >= M.width ? M.width / 2 : clamp(cam.x, hw, M.width - hw);
    cam.y = hh * 2 >= M.height ? M.height / 2 : clamp(cam.y, hh, M.height - hh);
    camEl.style.transform = `translate(${(f.w / 2 - cam.x * cam.s).toFixed(2)}px, ${(f.h / 2 - cam.y * cam.s).toFixed(2)}px) scale(${cam.s.toFixed(4)})`;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 160);
  }
  // 停下來以後：狐火的點擊範圍換算成螢幕上的大小（至少 44px）、記住看到哪裡
  function settle() {
    camEl.style.setProperty('--inv', (1 / cam.s).toFixed(3));
    try { sessionStorage.setItem('qingqiu.v3.map', JSON.stringify({ map: M.key, x: Math.round(cam.x), y: Math.round(cam.y), s: +cam.s.toFixed(3) })); } catch (e) { /* 記不住就算了 */ }
  }
  function instant(fn) {
    camEl.classList.add('is-instant');
    fn();
    void camEl.offsetWidth;
    camEl.classList.remove('is-instant');
  }
  const flyTo = (x, y, s) => { Object.assign(cam, { x, y, s: s || cam.s }); place(); };
  const wholeView = () => flyTo(M.width / 2, M.height * (M.key === 'main' ? 0.47 : 0.5), base());
  function zoomAt(px, py, k) {
    const f = free();
    const s = clamp(cam.s * k, Math.min(whole(), base()), MAX);
    const mx = cam.x + (px - f.w / 2) / cam.s;
    const my = cam.y + (py - f.h / 2) / cam.s;
    flyTo(mx - (px - f.w / 2) / s, my - (py - f.h / 2) / s, s);
  }
  let touched = false; // 讀者有沒有自己動過地圖

  // 拖曳（一根手指／滑鼠）、縮放（兩根手指／滾輪）
  const fingers = new Map();
  let grab = null;
  const at = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function regrab() {
    const p = [...fingers.values()];
    grab = p.length ? { x: p.reduce((a, b) => a + b.x, 0) / p.length, y: p.reduce((a, b) => a + b.y, 0) / p.length, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0, moved: grab ? grab.moved : false } : null;
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!fingers.size) grab = null;
    fingers.set(e.pointerId, at(e));
    regrab();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const old = grab;
    const next = at(e);
    if (!old.moved && fingers.size === 1 && Math.hypot(next.x - old.x, next.y - old.y) < 6) return; // 只是點一下，不算拖
    fingers.set(e.pointerId, next);
    if (!old.moved) {
      camEl.classList.add('is-instant');
      fingers.forEach((_, id) => { try { stage.setPointerCapture(id); } catch (err) { /* 抓不到也能拖 */ } });
    }
    grab.moved = true;
    touched = true;
    regrab();
    cam.x -= (grab.x - old.x) / cam.s;
    cam.y -= (grab.y - old.y) / cam.s;
    if (old.d && grab.d) zoomAt(grab.x, grab.y, grab.d / old.d); else place();
  });
  const drop = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    const { moved } = grab;
    if (!fingers.size) {
      camEl.classList.remove('is-instant');
      grab = null;
      if (moved) { // 拖完的那一下不要當成點了狐火
        const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        stage.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => stage.removeEventListener('click', swallow, { capture: true }), 0);
      }
    } else regrab();
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    touched = true;
    const p = at(e);
    const step = e.deltaMode ? e.deltaY * 30 : e.deltaY;
    camEl.classList.add('is-instant');
    zoomAt(p.x, p.y, Math.exp(-clamp(step, -120, 120) * (e.ctrlKey ? 0.01 : 0.0022)));
    clearTimeout(stage.wheelTimer);
    stage.wheelTimer = setTimeout(() => camEl.classList.remove('is-instant'), 160);
  }, { passive: false });
  stage.addEventListener('dblclick', (e) => { if (!e.target.closest('.qspot')) { const p = at(e); touched = true; zoomAt(p.x, p.y, 1.6); } });
  // 鍵盤 Tab 到畫面外的狐火時，瀏覽器會偷偷捲動這一層，圖和點就會對不上：捲回去，改用鏡頭移過去
  stage.addEventListener('scroll', () => { stage.scrollTop = 0; stage.scrollLeft = 0; });
  stage.addEventListener('keydown', (e) => {
    const step = 90 / cam.s;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    const f = free();
    if (move) flyTo(cam.x + move[0], cam.y + move[1]);
    else if (e.key === '+' || e.key === '=') zoomAt(f.w / 2, f.h / 2, 1.3);
    else if (e.key === '-') zoomAt(f.w / 2, f.h / 2, 1 / 1.3);
    else if (e.key === '0') wholeView();
    else return;
    touched = true;
    e.preventDefault();
  });
  spots.addEventListener('focusin', (e) => {
    const h = e.target.matches(':focus-visible') && M.hotspots[Number(e.target.dataset.i)];
    if (!h) return;
    const f = free();
    if (Math.abs(h.x - cam.x) * cam.s > f.w / 2 - 70 || Math.abs(h.y - cam.y) * cam.s > f.h / 2 - 50) flyTo(h.x, h.y);
  });
  $('.qmap__tools').addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (!z) return;
    const f = free();
    touched = true;
    if (z.dataset.zoom === 'reset') flyTo(M.width / 2, M.height / 2, whole()); else zoomAt(f.w / 2, f.h / 2, z.dataset.zoom === 'in' ? 1.35 : 1 / 1.35);
  });
  // 畫面大小、長紙有變化時：中心點不變，重新對齊
  const refit = () => { if (M && !box.hidden) instant(place); };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(stage); else window.addEventListener('resize', refit);

  // ---------- 地點清單：平常收著，按「找地點」才展開 ----------
  function setSide(on) {
    side.hidden = !on;
    body.classList.toggle('has-side', on);
    document.querySelectorAll('.orb--list').forEach((b) => b.setAttribute('aria-expanded', String(on)));
    if (on) { fillSide(); if (QQ.hush) QQ.hush(); }
  }
  box.addEventListener('click', (e) => {
    if (!e.target.closest('[data-side]')) return;
    const on = side.hidden;
    setSide(on);
    (on ? (small.matches ? side.querySelector('h2') : find) : $('.orb--list')).focus({ preventScroll: true });
  });

  // 一個狐火的資料：名字、種類、讀到了沒
  function spotInfo(h) {
    const p = h.place ? QQ.place(h.place) : null;
    const away = M.key !== 'main' && !!h.place && !!onMain(h.place); // 往青丘大地圖的出口
    return {
      p, away,
      name: h.label || (p ? p.name : ''),
      kind: away ? 'away' : p && p.kind === 'map' ? 'map' : 'novel',
      known: !p || p.kind === 'map' || QQ.isRead(QQ.placeFirst(p.id)),
      region: p && !away ? p.region : '',
    };
  }
  function listHtml() {
    const seen = new Set(QQ.visited());
    const rows = M.hotspots.map((h, i) => ({ h, i, ...spotInfo(h) }));
    const li = (r) => `<li><button type="button" data-spot="${r.i}" data-name="${esc(r.name)}">${QQ.art(FIRE[r.kind])}<span>${esc(r.name)}</span>${r.known ? '' : '<small>還沒讀到</small>'}${r.p && seen.has(r.p.id) && !r.away ? '<small class="is-seen">去過</small>' : ''}</button></li>`;
    if (M.key !== 'main') return `<section><ul>${rows.map(li).join('')}</ul></section>`;
    return Object.keys(QQ.regions).map((id) => {
      const part = rows.filter((r) => r.region === id);
      return part.length ? `<section><h2>${esc(QQ.region(id).name)}</h2><ul>${part.map(li).join('')}</ul></section>` : '';
    }).join('');
  }
  function fillSide() {
    $('#qmap-list').innerHTML = `${listHtml().replace(/<(\/?)h2>/g, '<$1h3>')}<p class="leaf__none" hidden>這張地圖上沒有這個地名。</p>`;
    const n = QQ.visited().length;
    const el = $('#qmap-seen');
    el.hidden = !n;
    el.innerHTML = `你走過 ${n} 個地方了。<a href="journal.html">看探索手帳</a>`;
    filter();
  }
  function filter() {
    const q = find.value.trim();
    let any = false;
    document.querySelectorAll('#qmap-list section').forEach((sec) => {
      let n = 0;
      sec.querySelectorAll('li').forEach((li) => { li.hidden = !!q && !li.firstElementChild.dataset.name.includes(q); if (!li.hidden) n += 1; });
      sec.hidden = !n;
      if (n) any = true;
    });
    $('.leaf__none').hidden = any;
  }
  find.addEventListener('input', filter);
  find.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || !find.value.trim()) return;
    const b = [...document.querySelectorAll('#qmap-list li:not([hidden]) button')].find((x) => x.offsetParent);
    if (b) b.click();
  });
  $('#qmap-list').addEventListener('click', (e) => { const b = e.target.closest('[data-spot]'); if (b) openSpot(Number(b.dataset.spot), b); });
  $('.qmap__maps').addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (b && b.dataset.map !== M.key) go({ view: 'map', map: b.dataset.map }); });

  // ---------- 換地圖 ----------
  function setMap(key) {
    if (M && M.key === key) return false;
    M = MAPS[key];
    camEl.style.width = `${M.width}px`;
    camEl.style.height = `${M.height}px`;
    const img = $('.qmap__img');
    img.onerror = () => camEl.classList.add('is-bare');
    img.onload = () => camEl.classList.remove('is-bare');
    img.src = M.image;
    img.width = M.width;
    img.height = M.height;
    // 一艘老船公的雲船、兩三朵雲：只有青丘的大地圖有，關掉動畫就不動
    $('.qmap__life').innerHTML = key === 'main' ? '<span class="life-boat"><img src="images/icons/cloud_boat.webp" alt="" width="76" height="76"></span><span class="life-cloud" style="top:60px;--s:1.2;--t:140s;--d:-30s"></span><span class="life-cloud" style="top:430px;--s:.9;--t:170s;--d:-110s"></span><span class="life-cloud" style="top:760px;--s:1.1;--t:155s;--d:-75s"></span>' : '';
    const seen = new Set(QQ.visited());
    // 地圖上已經畫了木牌和地名：按鈕蓋在木牌上，狐火掛在木牌上面，不再寫一次地名（滑過、Tab 到的時候才顯示）
    spots.innerHTML = M.hotspots.map((h, i) => {
      const s = spotInfo(h);
      const w = h.w || 110;
      const hh = h.h || 38;
      const label = `${s.name}${s.away ? '' : s.kind === 'map' ? '（地圖上的地名）' : s.known ? '' : '（還沒讀到）'}`;
      return `<button type="button" class="qspot qspot--${s.kind}${h.y < 60 ? ' is-top' : ''}${s.p && !s.away && seen.has(s.p.id) ? ' is-seen' : ''}" data-i="${i}" style="left:${h.x - w / 2}px;top:${h.y - hh / 2}px;width:${w}px;height:${hh}px" aria-label="${esc(label)}"><img class="qspot__fire" src="images/v2/i-${FIRE[s.kind]}.webp" alt="" width="160" height="160" draggable="false"><span class="qspot__name">${esc(s.name)}</span></button>`;
    }).join('');
    $('.qmap__maps').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.map === key)));
    $('.leaf__legend .is-away').hidden = key === 'main';
    find.value = '';
    fillSide();
    return true;
  }
  spots.addEventListener('click', (e) => { const b = e.target.closest('.qspot'); if (b) openSpot(Number(b.dataset.i), b); });

  function openSpot(i, from) {
    const h = M.hotspots[i];
    const s = spotInfo(h);
    setSide(false);
    // 師門圖的小地方：在地圖上打開對話框；連到章節的：到章節卷軸
    if (!h.place) {
      if (h.spot) {
        const p = QQ.place('chuxuepo');
        const k = (p.spots || []).findIndex((x) => x.name === h.spot);
        const el = spots.querySelector(`[data-i="${i}"]`);
        flyTo(h.x, h.y + (small.matches ? 90 : 60), Math.max(cam.s, base()));
        if (k >= 0) QQ.openSpotDialog(p, k, el || from);
      } else if (h.ch != null) location.href = QQ.chapterHref(h.ch);
      return;
    }
    if (s.away && M.key === 'shimen') { QQ.travel(h.place); return; }
    if (s.away) { go({ view: 'map', map: 'main' }); return; }
    opener = i;
    go({ ...now, map: M.key, place: h.place });
  }
  let opener = -1; // 從哪一團狐火走進去的，回來以後焦點回到那裡

  // ---------- 一張長紙：在地圖上看一章（?ch=章號） ----------
  // 地圖上只亮這一章出現的地方，號碼是這一章 places 的順序；人間、師門的地方，點清單裡的名字會換過去那張地圖
  const route = { ch: null, open: new Set(), list: QQ.chapters.filter((c) => c.written && (c.places || []).length) };
  function spotIndex(map, s) {
    if (map.key === 'shimen') {
      const exact = s.spot && s.id === 'chuxuepo' ? map.hotspots.findIndex((h) => h.spot === s.spot) : -1;
      if (exact >= 0) return exact;
    }
    return map.hotspots.findIndex((h) => h.place === s.id);
  }
  function mapOf(s) {
    if (s.id === 'chuxuepo' && s.spot && spotIndex(MAPS.shimen, s) >= 0) return 'shimen';
    return spotIndex(MAPS.main, s) < 0 && spotIndex(MAPS.renjian, s) >= 0 ? 'renjian' : 'main';
  }
  const routeOpen = () => route.ch && (QQ.isRead(route.ch.no) || route.open.has(route.ch.no)); // 只看這一章，不會改到讀到哪裡
  // 這一章大部分的地方在哪張地圖
  const routeMap = (ch) => { const w = ch.places.map(mapOf); return w.includes('main') ? 'main' : w[0]; };
  function markRoute() {
    const on = !!routeOpen();
    stage.classList.toggle('is-route', on);
    spots.querySelectorAll('.on-route').forEach((el) => el.classList.remove('on-route'));
    spots.querySelectorAll('.route-no').forEach((el) => el.remove());
    if (!on) return;
    const nums = new Map();
    route.ch.places.forEach((s, i) => { const k = spotIndex(M, s); if (k >= 0) nums.set(k, [...(nums.get(k) || []), i + 1]); });
    nums.forEach((n, k) => {
      const el = spots.querySelector(`[data-i="${k}"]`);
      el.classList.add('on-route');
      el.insertAdjacentHTML('beforeend', `<span class="route-no">${n.join('・')}</span>`);
    });
  }
  function routeHtml() {
    const { ch, list } = route;
    const i = list.indexOf(ch);
    const step = (c, label) => `<button type="button" class="slip" data-ch="${c ? c.no : ''}"${c ? '' : ' disabled'}>${label}</button>`;
    let t = `<p class="drawer__tags">${QQ.lineTag(ch.line)}<span>一章一章看</span></p>
      <div class="drawer__steps">${step(list[i - 1], '上一章')}${step(list[i + 1], '下一章')}</div>`;
    if (!routeOpen()) {
      return `${t}<p class="drawer__lock">${QQ.art('spoiler-lock')}<span>你還沒讀到${QQ.chapterLabel(ch.no)}，地點先不亮。</span></p>
        <p class="drawer__steps"><button type="button" class="slip" data-reveal>只看這一章</button><button type="button" class="link-btn" data-open-progress>調整讀到哪裡</button></p>`;
    }
    const names = { renjian: '人間地圖', shimen: '師門圖' };
    t += `<p class="drawer__line">${esc(ch.summary)}</p><h3>走過的地方</h3><ol class="route">${ch.places.map((s, k) => {
      const p = QQ.place(s.id);
      const w = mapOf(s);
      return `<li><span class="route-no" aria-hidden="true">${k + 1}</span><div><button type="button" class="link-btn route__name" data-step="${k}">${esc(p ? p.name : s.id)}${s.spot ? `・${esc(s.spot)}` : ''}</button>${w !== 'main' ? `<span class="tag">${names[w]}</span>` : ''}${s.what ? `<p>${esc(s.what)}</p>` : ''}${p && whereIs(s.id) ? `<button type="button" class="link-btn go-in" data-enter="${s.id}">走進去</button>` : ''}</div></li>`;
    }).join('')}</ol><p><a class="btn" href="${QQ.chapterHref(ch.no)}">去章節卷軸看這一章</a></p>`;
    return t;
  }
  function fitRoute() {
    const pts = routeOpen() ? route.ch.places.map((s) => M.hotspots[spotIndex(M, s)]).filter(Boolean) : [];
    if (!pts.length) { wholeView(); return; }
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const f = free();
    const s = Math.min((f.w - 90) / (Math.max(...xs) - Math.min(...xs) + 150), (f.h - 90) / (Math.max(...ys) - Math.min(...ys) + 120), 1.5);
    flyTo((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2 - 10, Math.max(s, whole()));
  }

  // ---------- 長紙：一章一章看 ----------
  function fillDrawer(name, html) {
    $('#drawer-name').textContent = name;
    drawerBody.innerHTML = html;
    drawerBody.scrollTop = 0;
    QQ.enhance(drawerBody);
    drawer.hidden = false;
    body.classList.add('has-drawer');
    if (QQ.hush) QQ.hush();
  }
  drawer.addEventListener('click', (e) => {
    const t = (sel) => e.target.closest(sel);
    let b;
    if (t('[data-close]')) go({ view: 'map', map: M.key });
    else if ((b = t('[data-enter]'))) go({ ...now, place: b.dataset.enter, map: whereIs(b.dataset.enter) });
    else if ((b = t('[data-ch]')) && b.dataset.ch !== '') go({ view: 'map', ch: Number(b.dataset.ch) }, { replace: true });
    else if (t('[data-reveal]')) { route.open.add(route.ch.no); go({ view: 'map', ch: route.ch.no }, { replace: true }); }
    else if ((b = t('[data-step]'))) {
      const s = route.ch.places[Number(b.dataset.step)];
      const w = mapOf(s);
      if (w !== M.key) go({ ...now, map: w, place: null }, { replace: true, still: true });
      const h = M.hotspots[spotIndex(M, s)];
      if (h) { flyTo(h.x, h.y, Math.max(cam.s, 1.2)); flash(h); }
    }
  });
  function flash(h) {
    const el = spots.querySelector(`[data-i="${M.hotspots.indexOf(h)}"]`);
    spots.querySelectorAll('.is-flash').forEach((x) => x.classList.remove('is-flash'));
    void el.offsetWidth;
    el.classList.add('is-flash');
  }

  // ==================== 雲霧轉場 ====================
  // 雲從兩邊合起來 → 換畫面 → 散開。動畫關掉的時候直接換。
  body.insertAdjacentHTML('beforeend', '<div class="veil" aria-hidden="true"><i></i><i></i><b></b></div>');
  const veilEl = $('.veil');
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let veiling = false;
  async function veil(swap, ready) {
    if (QQ.still()) { swap(); return; }
    if (veiling) return; // 雲已經在合起來了：等一下換的時候會照最新的網址畫
    veiling = true;
    veilEl.className = 'veil is-in';
    await wait(620);
    veiling = false;
    swap();
    if (ready) await Promise.race([ready(), wait(900)]);
    if (veiling) return;
    veilEl.className = 'veil is-out';
    await wait(900);
    if (!veiling && veilEl.classList.contains('is-out')) veilEl.className = 'veil';
  }

  // ==================== 網址和畫面 ====================
  let now = { view: 'home', map: 'main', place: null, ch: null };
  let shown = null;  // 畫面上現在畫的是哪一個（雲散開以前，跟 now 會差一下下）
  let before = null; // 走進去之前的鏡頭，出來的時候回去

  function parse(url) {
    const q = url.searchParams;
    let hash = '';
    try { hash = decodeURIComponent(url.hash.slice(1)); } catch (e) { /* 亂打的網址 */ }
    const s = { view: 'home', map: MAPS[q.get('map')] ? q.get('map') : null, place: null, ch: null, hash };
    if (s.map || hash === 'map' || q.get('ch') != null || q.get('place')) s.view = 'map';
    if (q.get('ch') != null) { const no = Number(q.get('ch')); s.ch = route.list.some((c) => c.no === no) ? no : route.list[0].no; }
    if (q.get('place') && whereIs(q.get('place'))) { s.place = q.get('place'); s.map = s.map && MAPS[s.map].hotspots.some((h) => h.place === s.place) ? s.map : whereIs(s.place); }
    return s;
  }
  function urlOf(s) {
    const u = new URL(location.pathname, location.href);
    ['read', 'debug'].forEach((k) => { const v = QQ.param(k); if (v !== null) u.searchParams.set(k, v); });
    if (s.view !== 'map') return u;
    if (s.ch != null) u.searchParams.set('ch', s.ch);
    if (s.map && s.map !== 'main' && !(s.place && !s.ch)) u.searchParams.set('map', s.map);
    if (s.place) u.searchParams.set('place', s.place);
    if (!u.searchParams.has('ch') && !u.searchParams.has('map') && !s.place) u.hash = 'map';
    return u;
  }
  // back：上一筆是不是同一張地圖（從場景出來的時候可以直接退回去）
  function go(next, opt) {
    const o = opt || {};
    const s = { map: null, place: null, ch: null, ...next };
    const back = o.replace ? !!(history.state && history.state.back) : now.view === 'map' && s.view === 'map' && !!s.place && !now.place;
    try { history[o.replace ? 'replaceState' : 'pushState']({ back }, '', urlOf(s)); } catch (e) { /* 直接打開檔案的時候改不了網址 */ }
    apply(s, o);
    if (window.top !== window) { try { window.top.QQ.syncShell(); } catch (e) { /* 沒關係 */ } }
  }
  // 走到另一個地方、另一張地圖（場景裡的路、對話框裡的按鈕）
  QQ.travel = (id) => {
    if (MAPS[id]) go({ view: 'map', map: id });
    else if (whereIs(id)) go({ ...now, view: 'map', ch: now.ch, map: whereIs(id), place: id });
  };
  function leave() {
    if (now.view !== 'map') return;
    if (now.place) {
      if (history.state && history.state.back) history.back();
      else go({ view: 'map', map: now.map, ch: now.ch }, { replace: false });
    } else go({ view: 'home' });
  }

  const layer = (s) => (s.view === 'home' ? 'home' : s.place ? 'scene' : 'map');
  function apply(s, opt) {
    const o = opt || {};
    const was = now;
    route.ch = s.ch != null ? route.list.find((c) => c.no === s.ch) : null;
    const key = s.map || (route.ch && routeOpen() && !s.place ? routeMap(route.ch) : s.place ? whereIs(s.place) : 'main');
    now = { view: s.view, map: s.view === 'home' ? (M ? M.key : 'main') : key, place: s.place || null, ch: s.ch == null ? null : s.ch };
    QQ.closeDialog(true);
    if (QQ.closeScroll && !o.first) QQ.closeScroll();
    titles();
    if (o.first || (layer(was) === layer(now) && layer(now) !== 'scene' && !(layer(now) === 'map' && M && M.key !== key && !o.still))) { render(o); return; }
    // 走進去：地圖先往那個地方靠近，雲再合起來
    if (layer(now) === 'scene') {
      QQ.sceneView.preload(QQ.place(now.place));
      if (layer(was) === 'map' && M && M.key === now.map) {
        before = { map: M.key, x: cam.x, y: cam.y, s: cam.s };
        const h = M.hotspots.find((x) => x.place === now.place);
        if (h && !QQ.still()) { camEl.classList.add('is-diving'); flyTo(h.x, h.y, MAX); }
      }
    }
    veil(() => render(o), layer(now) === 'scene' ? QQ.sceneView.ready : null);
  }

  // 照 now 把畫面畫出來
  function render(o) {
    const was = shown;
    shown = { ...now };
    const L = layer(now);
    camEl.classList.remove('is-diving');
    body.classList.toggle('is-title', L === 'home');
    body.classList.toggle('is-map', L === 'map');
    body.classList.toggle('is-scene', L === 'scene');
    home.hidden = L !== 'home';
    box.hidden = L !== 'map';
    if (L !== 'scene' && !sceneEl.hidden) QQ.sceneView.hide();
    if (L !== 'map') { setSide(false); drawer.hidden = true; body.classList.remove('has-drawer'); }

    if (L === 'home') {
      fillTitle();
      QQ.sound.set('breeze');
      if (!o.first) $('.title__menu a').focus({ preventScroll: true });
      return;
    }
    if (L === 'scene') {
      if (!M) setMap(now.map);
      QQ.sceneView.show(QQ.place(now.place));
      if (!o.first || !root.classList.contains('intro')) QQ.sceneView.focus();
      return;
    }
    // 地圖
    const from = was && was.place;
    const swapped = setMap(now.map);
    markSeen();
    markRoute();
    QQ.sound.set('wind');
    const h = from && M.hotspots.find((x) => x.place === from);
    if (route.ch) {
      if (!(o.still && !drawer.hidden)) fillDrawer(`${QQ.chapterLabel(route.ch.no)}〈${route.ch.title}〉`, routeHtml());
      if (h) instant(() => flyTo(h.x, h.y, 1.8)); else if (swapped || !was) instant(wholeView);
      if (!o.still) fitRoute();
    } else {
      drawer.hidden = true;
      body.classList.remove('has-drawer');
      if (h) { // 從場景出來：先停在那個地方，再慢慢退回原本的樣子
        instant(() => flyTo(h.x, h.y, 2));
        const b = before && before.map === M.key ? before : { x: h.x, y: h.y, s: base() };
        flyTo(b.x, b.y, b.s);
      } else if (swapped || !was || was.view === 'home') {
        let old = null;
        try { old = JSON.parse(sessionStorage.getItem('qingqiu.v3.map')); } catch (e) { /* 沒有記到 */ }
        instant(() => { if (old && old.map === M.key && old.s) flyTo(old.x, old.y, old.s); else wholeView(); });
      } else place();
      before = null;
    }
    const el = h && opener >= 0 ? spots.querySelector(`[data-i="${M.hotspots.indexOf(h)}"]`) : null;
    if (!o.still && !(o.first && !route.ch)) (el || (route.ch ? drawer : stage)).focus({ preventScroll: true });
    opener = -1;
    if (!o.first && !route.ch && (!was || was.view === 'home') && QQ.talk) setTimeout(() => { if (layer(now) === 'map') QQ.talk(QQ.visited().length ? '今天想去哪裡？' : '點地圖上的狐火，就可以走進去喔！', 4200); }, 1100);
  }
  function markSeen() {
    const seen = new Set(QQ.visited());
    spots.querySelectorAll('.qspot').forEach((el) => { const h = M.hotspots[Number(el.dataset.i)]; el.classList.toggle('is-seen', !!h.place && !el.classList.contains('qspot--away') && seen.has(h.place)); });
  }

  const TITLE = document.title;
  function titles() {
    const p = now.place && QQ.place(now.place);
    const map = MAPS[now.map];
    const name = now.view === 'home' ? '' : p ? p.name : now.ch != null ? '一章一章看' : map.title;
    document.title = now.view === 'home' ? TITLE : `${p ? p.name : now.ch != null ? `${QQ.chapterLabel(now.ch)}走過的地方` : map.title}｜墨染櫻雪`;
    const hud = $('.hud__name');
    if (!hud) return;
    hud.textContent = name;
    const back = $('.hud__back');
    back.href = p ? 'index.html#map' : 'index.html';
    back.setAttribute('aria-label', p ? '回地圖' : '回主畫面');
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (now.view === 'map' && a.dataset.nav === 'map') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  window.addEventListener('popstate', () => { const s = parse(new URL(location.href)); if (s.hash === 'people') { location.replace('characters.html'); return; } apply(s, { pop: true }); if (SHEETS[s.hash]) openSheet(s.hash); if (window.top !== window) { try { window.top.QQ.syncShell(); } catch (e) { /* 沒關係 */ } } });
  // 這一頁裡面的連結（地圖、某一章、某個地方、青丘之外）：不用重新載入。搶在播放器前面處理，音樂在播也一樣
  const same = (path) => path.replace(/index\.html$/, '');
  window.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || same(url.pathname) !== same(location.pathname) || url.searchParams.has('intro')) return;
    e.preventDefault();
    if (a.closest('.hud__back, .atlas') && QQ.closeMore) QQ.closeMore();
    if (a.classList.contains('hud__back')) { leave(); return; }
    const s = parse(url);
    if (SHEETS[s.hash]) { openSheet(s.hash); return; }
    if (s.view === now.view && (s.map || 'main') === now.map && s.place === now.place && s.ch === now.ch) { if (QQ.closeScroll) QQ.closeScroll(); return; }
    go(s);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || now.view !== 'map' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (body.classList.contains('has-talk')) QQ.closeDialog();
    else if (!side.hidden) { setSide(false); $('.orb--list').focus({ preventScroll: true }); }
    else if (now.place) leave();
    else if (!drawer.hidden) go({ view: 'map', map: M.key });
  });

  // 主畫面都載完以後，先把大地圖準備好，按「進入青丘」就不用等（開了省流量的人不做）
  window.addEventListener('load', () => {
    if (now.view === 'map' || (navigator.connection && navigator.connection.saveData)) return;
    (window.requestIdleCallback || setTimeout)(() => { new Image().src = QQ.map.image; });
  });
  // 主畫面：滑鼠往旁邊移，山和人會慢慢跟著動一點點
  const sky = $('.title__sky');
  home.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || QQ.still()) return;
    sky.style.transform = `translate3d(${((0.5 - e.clientX / window.innerWidth) * 26).toFixed(1)}px, ${((0.5 - e.clientY / window.innerHeight) * 16).toFixed(1)}px, 0)`;
  });
  const themeFx = () => QQ.fx($('.title__fx'), QQ.isNight() ? 'white motes' : 'petals mist');
  new MutationObserver(themeFx).observe(root, { attributes: true, attributeFilter: ['data-q-theme'] });

  // ==================== 開始 ====================
  const start = parse(new URL(location.href));
  apply(start, { first: true });
  root.classList.remove('to-map');
  document.addEventListener('DOMContentLoaded', () => { titles(); if (SHEETS[start.hash]) openSheet(start.hash); }); // 導覽這時候才畫好
  const intro = $('#intro');
  const greet = () => setTimeout(QQ.greet, 1400);
  // 要不要播開場，js/boot.js 在 <head> 裡就決定好了（html.intro）；動畫都寫在 css，程式沒載好也會自己播完
  if (root.classList.contains('intro')) {
    let ended = false;
    const done = () => {
      if (ended) return;
      ended = true;
      root.classList.remove('intro');
      QQ.savePrefs({ intro: 1 });
      try { sessionStorage.setItem('qq-intro', '1'); } catch (e) { /* 沒關係 */ }
      greet();
    };
    const out = intro.getAnimations ? intro.getAnimations().find((a) => a.animationName === 'intro-out') : null;
    if (out) out.finished.then(done, done); else setTimeout(done, 3600);
    intro.querySelector('button').addEventListener('click', done);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(); });
  } else greet();
})();
