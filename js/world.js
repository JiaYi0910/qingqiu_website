// 首頁和青丘地圖（index.html）
// 同一頁有兩個樣子：可以往下捲的首頁，和蓋滿畫面的「地圖」（body.is-map）。現在是哪個樣子都寫在網址上，按上一頁就會回到剛才的地方：
//   index.html              首頁（#people 青丘的人們、#places 所有地點、#outside 青丘之外）
//   index.html#map          青丘地圖        ?map=renjian 人間地圖、?map=shimen 師門圖
//   index.html?place=代號   地圖上打開那個地方的介紹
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
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const small = window.matchMedia('(max-width: 899px)');

  // ==================== 首頁 ====================
  // 目前讀到哪裡、接下來看哪一章
  (function heroRead() {
    const el = $('#hero-read');
    if (QQ.progress === null) {
      el.innerHTML = `${QQ.art('bookmark')}<span>有防劇透，先選讀到哪裡就不怕。</span><button type="button" class="link-btn" data-open-progress>選章節</button>`;
      return;
    }
    const next = QQ.chapters.find((c) => c.written && c.no > QQ.progress);
    el.innerHTML = `${QQ.art('bookmark')}<span>${QQ.progress >= QQ.ALL ? '現在全部顯示' : `目前讀到${QQ.chapterLabel(QQ.progress)}`}</span>
      <button type="button" class="link-btn" data-open-progress>調整</button>${next ? `<a class="link-btn" href="${QQ.chapterHref(next.no)}">接著看${QQ.chapterLabel(next.no)}</a>` : ''}`;
  })();

  // 青丘的人們：還沒讀到化形的讀者，看到的是狐狸的樣子
  $('#people-list').innerHTML = ['zhaozhao', 'moling', 'nuomi'].map((id) => {
    const c = QQ.character(id);
    const pic = c.portraitBefore && !QQ.isRead(c.portraitBefore.level) ? c.portraitBefore : c.portrait;
    return `<a class="person" href="${QQ.charHref(id)}" style="--c:${c.color}"><span class="person__pic"><img src="${esc(pic.src)}" alt="${esc(c.name)}" loading="lazy"></span>
      <span class="person__text"><strong>${esc(c.name)}</strong><span>${esc(c.tagline)}</span></span></a>`;
  }).join('');

  // 所有地點：照區域排
  function fillPlaces() {
    const seen = new Set(QQ.visited());
    $('#places-list').innerHTML = Object.keys(QQ.regions).map((id) => {
      const list = QQ.places.filter((p) => p.region === id);
      if (!list.length) return '';
      return `<section><h3>${QQ.icon(QQ.region(id).icon)}${esc(QQ.region(id).name)}</h3><ul>${list.map((p) => {
        const known = p.kind === 'map' || QQ.isRead(QQ.placeFirst(p.id));
        return `<li><a href="${QQ.placeHref(p.id)}">${esc(p.name)}</a>${known ? '' : `<small>${QQ.art('spoiler-lock')}還沒讀到</small>`}${seen.has(p.id) ? '<small class="is-seen">去過</small>' : ''}</li>`;
      }).join('')}</ul></section>`;
    }).join('');
  }
  fillPlaces();

  // 最近更新：寫到第幾章、KadoKado 上架到第幾章，加上 updates.js 的最新三筆
  (function fillUpdates() {
    const chs = QQ.chapters;
    const kado = chs.filter((c) => c.kado).slice(-1)[0];
    let html = '<div class="chips">';
    if (chs.every((c) => c.written)) html += `<a class="chip" href="chapters.html">${QQ.icon('book_open')}《墨染櫻雪》全書完結</a>`;
    if (kado) html += `<a class="chip" href="https://www.kadokado.com.tw/chapter/${encodeURIComponent(kado.kado)}" target="_blank" rel="noopener">${QQ.icon('star')}KadoKado 上架到${QQ.chapterLabel(kado.no)} ↗</a>`;
    $('#updates').innerHTML = `<h3>最近更新</h3>${html}</div><ul>${QQ.updates.slice(0, 3).map((u) => `<li><time datetime="${esc(u.date)}">${esc(u.date)}</time><span>${esc(u.text)}</span></li>`).join('')}</ul>`;
  })();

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

  const pic = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
  box.innerHTML = `
    <div class="qmap__stage" id="qmap-stage" tabindex="0" role="group" aria-label="青丘地圖。方向鍵移動，加號、減號放大縮小；也可以用旁邊的地點清單。">
      <div class="qmap__cam"><img class="qmap__img" alt="" draggable="false"><div class="qmap__life" aria-hidden="true"></div><div class="qmap__spots"></div></div>
    </div>
    <aside class="qmap__side" id="qmap-side" aria-label="地圖導覽">
      <div class="side__head"><h1 id="qmap-title" tabindex="-1"></h1><button type="button" class="tool" data-side aria-controls="qmap-side">收起</button></div>
      <div class="side__maps" role="group" aria-label="換一張地圖">${Object.values(MAPS).map((m) => `<button type="button" data-map="${m.key}">${m.name}</button>`).join('')}</div>
      <label class="side__find">${QQ.art('search-jade')}<input type="search" placeholder="找地名" aria-label="找這張地圖上的地名" autocomplete="off"></label>
      <div class="side__list" id="qmap-list"></div>
      <p class="side__seen" id="qmap-seen" hidden></p>
      <ul class="side__legend" aria-label="圖例">
        <li>${QQ.art(FIRE.novel)}小說裡的地方</li><li>${QQ.art(FIRE.map)}地圖上的地名，小說裡沒有寫到</li><li class="is-away">${QQ.art(FIRE.away)}往青丘的路</li>
      </ul>
    </aside>
    <div class="qmap__left"><button type="button" class="tool" data-side aria-controls="qmap-side">${pic('M4 6h16M4 12h16M4 18h10')}<span>地點清單</span></button></div>
    <div class="qmap__tools" role="group" aria-label="地圖大小">
      <button type="button" class="tool" data-zoom="in" aria-label="放大">${pic('M12 5v14M5 12h14')}</button>
      <button type="button" class="tool" data-zoom="out" aria-label="縮小">${pic('M5 12h14')}</button>
      <button type="button" class="tool" data-zoom="reset" aria-label="回到整張地圖">${pic('M4 5v5h5M4.6 10A8 8 0 1 1 4 13')}</button>
      <button type="button" class="tool" data-max aria-pressed="false" aria-label="地圖放到最大">${pic('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}</button>
    </div>
    <aside class="drawer" id="drawer" hidden tabindex="-1" aria-labelledby="drawer-name">
      <div class="drawer__bar"><h2 id="drawer-name"></h2><button type="button" class="tool" data-grow aria-expanded="false">展開</button><button type="button" class="tool" data-close>關閉</button></div>
      <div class="drawer__body"></div>
    </aside>`;
  const stage = $('#qmap-stage');
  const camEl = $('.qmap__cam');
  const spots = $('.qmap__spots');
  const drawer = $('#drawer');
  const drawerBody = $('.drawer__body');
  const find = $('.side__find input');

  // ---------- 鏡頭：cam 是畫面中間對到地圖上的哪一點，s 是縮放 ----------
  const cam = { x: 768, y: 480, s: 1 };
  const MAX = 2.6;
  // 沒有被抽屜蓋住的那一塊
  function free() {
    const W = stage.clientWidth || 1;
    const H = stage.clientHeight || 1;
    if (drawer.hidden) return { w: W, h: H, W, H };
    return small.matches ? { w: W, h: Math.max(160, H - drawer.offsetHeight), W, H } : { w: Math.max(240, W - drawer.offsetWidth - 16), h: H, W, H };
  }
  const whole = () => Math.min(stage.clientWidth / M.width, stage.clientHeight / M.height); // 整張都看得到
  const cover = () => Math.max(stage.clientWidth / M.width, stage.clientHeight / M.height); // 蓋滿畫面
  const base = () => Math.max(whole(), Math.min(cover(), 0.74)); // 一開始的大小：看得到整張，但字不能小到看不清楚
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
    try { sessionStorage.setItem('qingqiu.v2.map', JSON.stringify({ map: M.key, x: Math.round(cam.x), y: Math.round(cam.y), s: +cam.s.toFixed(3) })); } catch (e) { /* 記不住就算了 */ }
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
  let touched = false; // 讀者有沒有自己動過地圖（動過的話，關掉抽屜就不要把鏡頭拉回去）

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
    if (z) {
      const f = free();
      touched = true;
      if (z.dataset.zoom === 'reset') wholeView(); else zoomAt(f.w / 2, f.h / 2, z.dataset.zoom === 'in' ? 1.35 : 1 / 1.35);
    }
    const full = e.target.closest('[data-max]');
    if (full) setFull(!body.classList.contains('is-full'));
  });
  function setFull(on) {
    body.classList.toggle('is-full', on);
    const b = $('[data-max]');
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? '離開最大的地圖' : '地圖放到最大');
    refit();
  }
  // 畫面大小、清單、抽屜有變化時：中心點不變，重新對齊
  const refit = () => { if (M && !box.hidden) instant(place); };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(stage); else window.addEventListener('resize', refit);

  // ---------- 清單（桌機在左邊，手機從下面升上來） ----------
  function setSide(on, keep) {
    body.classList.toggle('no-side', !on);
    document.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-expanded', String(on)));
    if (!small.matches && !keep) QQ.savePrefs({ side: on ? 'on' : 'off' });
  }
  const sideDefault = () => setSide(!small.matches && QQ.prefs.side !== 'off', true);
  sideDefault();
  small.addEventListener('change', sideDefault);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side]');
    if (!b) return;
    const on = body.classList.contains('no-side');
    setSide(on);
    (on ? $('.side__head [data-side]') : $('.qmap__left [data-side]')).focus({ preventScroll: true });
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
    $('#qmap-list').innerHTML = `${listHtml()}<p class="side__none" hidden>這張地圖上沒有這個地名。</p>`;
    const n = QQ.visited().length;
    const el = $('#qmap-seen');
    el.hidden = !n;
    el.textContent = `你走過 ${n} 個地方了。`;
    filter();
    markOn();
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
    $('.side__none').hidden = any;
  }
  find.addEventListener('input', filter);
  find.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || !find.value.trim()) return;
    const b = [...document.querySelectorAll('#qmap-list li:not([hidden]) button')].find((x) => x.offsetParent);
    if (b) b.click();
  });
  $('#qmap-list').addEventListener('click', (e) => { const b = e.target.closest('[data-spot]'); if (b) openSpot(Number(b.dataset.spot), b); });
  $('.side__maps').addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (b && b.dataset.map !== M.key) go({ view: 'map', map: b.dataset.map }); });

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
    // 地圖上已經畫了木牌和地名：按鈕蓋在木牌上，狐火掛在木牌上面，不再寫一次地名（滑過、Tab 到的時候才顯示）
    spots.innerHTML = M.hotspots.map((h, i) => {
      const s = spotInfo(h);
      const w = h.w || 110;
      const hh = h.h || 38;
      const label = `${s.name}${s.away ? '' : s.kind === 'map' ? '（地圖上的地名）' : s.known ? '' : '（還沒讀到）'}`;
      return `<button type="button" class="qspot qspot--${s.kind}${h.y < 60 ? ' is-top' : ''}" data-i="${i}" style="left:${h.x - w / 2}px;top:${h.y - hh / 2}px;width:${w}px;height:${hh}px" aria-label="${esc(label)}"><img class="qspot__fire" src="images/v2/i-${FIRE[s.kind]}.webp" alt="" width="160" height="160" draggable="false"><span class="qspot__name">${esc(s.name)}</span></button>`;
    }).join('');
    $('#qmap-title').textContent = M.title;
    $('.side__maps').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.map === key)));
    $('.side__legend .is-away').hidden = key === 'main';
    find.value = '';
    fillSide();
    return true;
  }
  spots.addEventListener('click', (e) => { const b = e.target.closest('.qspot'); if (b) openSpot(Number(b.dataset.i), b); });

  function openSpot(i, from) {
    const h = M.hotspots[i];
    const s = spotInfo(h);
    if (small.matches) setSide(false, true);
    // 師門圖的小地方：到初雪坡頁的那一段；連到章節的：到章節頁
    if (!h.place) {
      if (h.spot) {
        const k = (QQ.place('chuxuepo').spots || []).findIndex((x) => x.name === h.spot);
        location.href = `${QQ.placeHref('chuxuepo')}${k >= 0 ? `#spot-${k}` : ''}`;
      } else if (h.ch != null) location.href = QQ.chapterHref(h.ch);
      return;
    }
    if (s.away) { go({ view: 'map', map: 'main', place: h.place }); QQ.talk(`回到${s.p.name}了！`, 2400); return; }
    opener = from;
    const first = !now.place;
    if (now.place === h.place) { showDrawer(); return; }
    go({ ...now, map: M.key, place: h.place }, { replace: !first });
    if (!small.matches) QQ.talk(s.kind === 'map' ? `${s.p.name}！這裡我還沒去過耶。` : `${s.p.name}到了！`, 2400);
  }
  let opener = null; // 從哪裡打開抽屜的，關掉以後焦點回到那裡

  // ---------- 抽屜裡：一個地方 ----------
  // 沒有插畫的地方，就從地圖上切那一塊
  function mapCrop(h) {
    const cw = Math.min(420, M.width);
    const ch = Math.min(280, M.height);
    const left = clamp(h.x - cw / 2, 0, M.width - cw);
    const top = clamp(h.y - ch / 2, 0, M.height - ch);
    return `background-image:url(${M.image});background-size:${(M.width / cw) * 100}% auto;background-position:${(left / (M.width - cw)) * 100}% ${(top / (M.height - ch)) * 100}%`;
  }
  function placeHtml(h) {
    const p = QQ.place(h.place);
    const region = QQ.region(p.region);
    const first = QQ.placeFirst(p.id);
    const known = QQ.isRead(first);
    const im = known && QQ.placeImages(p).find((x) => QQ.isRead(QQ.imageLevel(x)));
    let t = '';
    if (route.ch) t += `<button type="button" class="link-btn drawer__up" data-up>← 回到${QQ.chapterLabel(route.ch.no)}走過的地方</button>`;
    t += `<p class="drawer__tags"><span class="tag">${esc(region.name)}</span>${p.kind === 'map' ? '<span class="tag tag--map">小說裡沒有寫到</span>' : ''}</p>`;
    const v = QQ.placeView(p);
    if (known) t += `<p class="drawer__line">${esc(v.tagline)}</p>`;
    t += im
      ? `<figure class="drawer__pic"><img src="${esc(im.src)}" data-full="${esc(im.full || im.src)}" data-caption="${esc(im.caption)}" alt="${esc(im.caption)}"></figure>`
      : `<figure class="drawer__pic"><div class="drawer__crop" style="${mapCrop(h)}" role="img" aria-label="地圖上的${esc(p.name)}"></div></figure>`;
    if (!known) {
      t += `<p class="drawer__lock">${QQ.art('spoiler-lock')}<span>這個地方在${QQ.chapterLabel(first)}才出現，先不劇透。</span></p><p><a class="btn btn--ghost" href="${QQ.placeHref(p.id)}">還是要看</a></p>`;
      return t;
    }
    if (v.where) t += `<p class="drawer__where">${esc(v.where)}</p>`;
    if (p.mapNote) t += `<p class="drawer__where">${esc(p.mapNote)}</p>`;
    if (p.kind !== 'map') t += `<p><a class="btn" href="${QQ.placeHref(p.id)}">${esc(p.name)}的完整介紹</a></p>`;
    // 往別張地圖：雲棲渡搭雲船去人間；初雪坡走進師門
    if (M.key === 'main' && p.id === 'yunqidu') t += `<p><button type="button" class="btn btn--ghost" data-to="renjian">${QQ.icon('cloud_boat')}搭老船公的雲船，去人間</button></p>`;
    if (M.key === 'main' && p.id === 'chuxuepo') t += `<p><button type="button" class="btn btn--ghost" data-to="shimen">${QQ.icon('broom')}爬上九十九階，走進師門</button></p>`;
    if ((p.body || []).length) t += `<div class="prose">${QQ.paras(p.body)}</div>`;
    const chs = QQ.chaptersAt(p.id).filter((c) => QQ.isRead(c.ch.no));
    if (chs.length) t += `<h3>發生在這裡的章節</h3><div class="chips">${chs.slice(0, 8).map((c) => QQ.chapterChip(c.ch.no)).join('')}</div>`;
    if ((p.near || []).length) t += `<h3>附近</h3><div class="chips">${p.near.map((id) => (whereIs(id) ? `<button type="button" class="chip" data-near="${id}">${esc(QQ.place(id).name)}</button>` : QQ.placeChip(id))).join('')}</div>`;
    QQ.visit(p.id);
    return t;
  }

  // ---------- 抽屜裡：在地圖上看一章（?ch=章號） ----------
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
    const step = (c, label) => `<button type="button" class="btn btn--ghost" data-ch="${c ? c.no : ''}"${c ? '' : ' disabled'}>${label}</button>`;
    let t = `<p class="drawer__tags">${QQ.lineTag(ch.line)}<span>一章一章看</span></p>
      <div class="drawer__steps">${step(list[i - 1], '上一章')}${step(list[i + 1], '下一章')}</div>`;
    if (!routeOpen()) {
      return `${t}<p class="drawer__lock">${QQ.art('spoiler-lock')}<span>你還沒讀到${QQ.chapterLabel(ch.no)}，地點先不亮。</span></p>
        <p class="drawer__steps"><button type="button" class="btn btn--ghost" data-reveal>只看這一章</button><button type="button" class="link-btn" data-open-progress>調整讀到哪裡</button></p>`;
    }
    const names = { renjian: '人間地圖', shimen: '師門圖' };
    t += `<p class="drawer__line">${esc(ch.summary)}</p><h3>走過的地方</h3><ol class="route">${ch.places.map((s, k) => {
      const p = QQ.place(s.id);
      const w = mapOf(s);
      return `<li><span class="route-no" aria-hidden="true">${k + 1}</span><div><button type="button" class="link-btn" data-step="${k}">${esc(p ? p.name : s.id)}${s.spot ? `・${esc(s.spot)}` : ''}</button>${w !== 'main' ? `<span class="tag">${names[w]}</span>` : ''}${s.what ? `<p>${esc(s.what)}</p>` : ''}</div></li>`;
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

  // ---------- 抽屜 ----------
  function showDrawer() {
    drawer.hidden = false;
    body.classList.add('has-drawer');
    if (small.matches && QQ.hush) QQ.hush(); // 手機畫面小：糯米先不說話，才不會蓋住選到的地方
  }
  function grow(on) {
    body.classList.toggle('is-grown', on);
    const b = $('[data-grow]');
    b.setAttribute('aria-expanded', String(on));
    b.textContent = on ? '縮小' : '展開';
  }
  function fillDrawer(name, html) {
    $('#drawer-name').textContent = name;
    drawerBody.innerHTML = html;
    drawerBody.scrollTop = 0;
    QQ.enhance(drawerBody);
    grow(false);
    showDrawer();
  }
  function closeDrawer() {
    if (now.place && now.ch != null) { go({ ...now, place: null }, { replace: true }); return; } // 從一章裡打開的：回到那一章
    if (history.state && history.state.back) history.back(); // 打開之前就在地圖上：跟按上一頁一樣
    else go({ view: 'map', map: M.key }, { replace: true });
  }
  drawer.addEventListener('click', (e) => {
    const t = (sel) => e.target.closest(sel);
    let b;
    if (t('[data-close]')) closeDrawer();
    else if (t('[data-grow]')) grow(!body.classList.contains('is-grown'));
    else if (t('[data-up]')) go({ ...now, place: null }, { replace: true });
    else if ((b = t('[data-to]'))) { go({ view: 'map', map: b.dataset.to }); QQ.talk(b.dataset.to === 'renjian' ? '這裡就是人間！雨好多……' : '這是師門！我住的地方～', 3000); }
    else if ((b = t('[data-near]'))) go({ ...now, ch: null, map: whereIs(b.dataset.near), place: b.dataset.near }, { replace: true });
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
  function markOn() {
    const k = now.place ? M.hotspots.findIndex((h) => h.place === now.place) : -1;
    spots.querySelectorAll('.is-on').forEach((el) => { el.classList.remove('is-on'); el.removeAttribute('aria-current'); });
    document.querySelectorAll('#qmap-list [aria-current]').forEach((el) => el.removeAttribute('aria-current'));
    if (k < 0) return;
    const el = spots.querySelector(`[data-i="${k}"]`);
    el.classList.add('is-on');
    el.setAttribute('aria-current', 'true');
    const li = document.querySelector(`#qmap-list [data-spot="${k}"]`);
    if (li) li.setAttribute('aria-current', 'true');
  }

  // ==================== 網址和畫面 ====================
  let now = { view: 'home', map: 'main', place: null, ch: null };
  let before = null; // 打開地點之前的鏡頭，關掉的時候回去
  let homeY = 0;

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
    if (s.view !== 'map') { if (s.hash) u.hash = s.hash; return u; }
    if (s.ch != null) u.searchParams.set('ch', s.ch);
    if (s.map && s.map !== 'main' && !(s.place && !s.ch)) u.searchParams.set('map', s.map);
    if (s.place) u.searchParams.set('place', s.place);
    if (!u.searchParams.has('ch') && !u.searchParams.has('map') && !s.place) u.hash = 'map';
    return u;
  }
  // back：上一筆是不是同一張地圖（關抽屜的時候可以直接退回去）
  function go(next, opt) {
    const o = opt || {};
    const s = { map: null, place: null, ch: null, ...next };
    const back = o.replace ? !!(history.state && history.state.back) : now.view === 'map' && s.view === 'map' && !!s.place && !now.place && now.ch == null && (s.map || 'main') === now.map;
    try { history[o.replace ? 'replaceState' : 'pushState']({ back }, '', urlOf(s)); } catch (e) { /* 直接打開檔案的時候改不了網址 */ }
    apply(s, o);
    if (window.top !== window) { try { window.top.QQ.syncShell(); } catch (e) { /* 沒關係 */ } }
  }

  function apply(s, opt) {
    const o = opt || {};
    const was = now;
    if (s.view === 'home') {
      now = { view: 'home', map: M ? M.key : 'main', place: null, ch: null };
      body.classList.remove('is-map', 'has-drawer', 'is-full', 'is-grown');
      box.hidden = true;
      home.hidden = false;
      drawer.hidden = true;
      before = null;
      titles();
      if (was.view === 'map') fillPlaces();
      const t = s.hash && document.getElementById(s.hash);
      if (t && home.contains(t)) t.scrollIntoView({ behavior: was.view === 'map' || o.first ? 'instant' : 'auto' });
      else if (was.view === 'map') window.scrollTo({ top: homeY, behavior: 'instant' });
      else if (!o.pop) window.scrollTo({ top: 0 });
      return;
    }
    const entering = was.view !== 'map';
    if (entering) {
      homeY = o.first ? 0 : window.scrollY;
      home.hidden = true;
      box.hidden = false;
      body.classList.add('is-map');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    route.ch = s.ch != null ? route.list.find((c) => c.no === s.ch) : null;
    const key = s.map || (route.ch && routeOpen() && !s.place ? routeMap(route.ch) : s.place ? whereIs(s.place) : 'main');
    now = { view: 'map', map: key, place: s.place || null, ch: s.ch == null ? null : s.ch };
    const swapped = setMap(key);
    markRoute();
    markOn();
    titles();

    // 鏡頭先放好（換地圖、剛進來的時候不要從很遠的地方飛過來）
    if (swapped || entering) {
      let old = null;
      try { old = JSON.parse(sessionStorage.getItem('qingqiu.v2.map')); } catch (e) { /* 沒有記到 */ }
      instant(() => { if (old && old.map === key && old.s && entering) flyTo(old.x, old.y, old.s); else wholeView(); });
      before = null;
    }
    const h = now.place && M.hotspots.find((x) => x.place === now.place);
    if (h) {
      if (!was.place || swapped || entering) { before = { x: cam.x, y: cam.y, s: cam.s }; touched = false; }
      fillDrawer(QQ.place(h.place).name, placeHtml(h));
      fillSide();
      if (!o.pop || entering || was.place !== now.place) flyTo(h.x, h.y, clamp(Math.max(cam.s, base() * 1.35), 0.9, 1.6));
    } else if (route.ch) {
      if (!(o.still && !drawer.hidden)) fillDrawer(`${QQ.chapterLabel(route.ch.no)}〈${route.ch.title}〉`, routeHtml());
      before = null;
      if (!o.still) fitRoute();
    } else {
      drawer.hidden = true;
      body.classList.remove('has-drawer', 'is-grown');
      if (before && !touched) flyTo(before.x, before.y, before.s); else place();
      before = null;
    }
    // 焦點：打開抽屜就到抽屜裡，關掉就回到剛才點的地方
    if (!o.first || h || route.ch) {
      if (!drawer.hidden) { if (!o.still) drawer.focus({ preventScroll: true }); }
      else if (was.place && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true });
      else if (entering) stage.focus({ preventScroll: true });
    }
    if (drawer.hidden) opener = null;
  }
  const TITLE = document.title;
  function titles() {
    const p = now.place && QQ.place(now.place);
    document.title = now.view === 'home' ? TITLE : `${p ? p.name : now.ch != null ? `${QQ.chapterLabel(now.ch)}走過的地方` : M ? M.title : '青丘地圖'}｜墨染櫻雪`;
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = now.view === 'map' && a.dataset.nav === (now.ch != null && a.closest('.site-nav') ? 'route' : 'map');
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  window.addEventListener('popstate', () => { apply(parse(new URL(location.href)), { pop: true }); if (window.top !== window) { try { window.top.QQ.syncShell(); } catch (e) { /* 沒關係 */ } } });
  // 首頁裡面的連結（地圖、某一章、某個地方、青丘之外）：不用重新載入。搶在播放器前面處理，音樂在播也一樣
  const same = (path) => path.replace(/index\.html$/, '');
  window.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || same(url.pathname) !== same(location.pathname) || url.searchParams.has('intro')) return;
    e.preventDefault();
    const s = parse(url);
    if (s.view === 'home' && now.view === 'home') {
      // 同一頁裡往下捲
      const t = s.hash && document.getElementById(s.hash);
      try { history.pushState(null, '', urlOf(s)); } catch (err) { /* 沒關係 */ }
      if (t) { t.scrollIntoView(); const h = t.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } else window.scrollTo({ top: 0 });
    } else go(s);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || now.view !== 'map' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (small.matches && !body.classList.contains('no-side')) { setSide(false, true); $('.qmap__left [data-side]').focus({ preventScroll: true }); }
    else if (!drawer.hidden) closeDrawer();
    else if (body.classList.contains('is-full')) setFull(false);
  });

  // 首頁的花瓣：捲過去看不到的時候就停
  const petals = $('.hero__petals');
  if (petals && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => petals.classList.toggle('is-off', !e.isIntersecting)).observe(petals);

  // 首頁都載完以後，先把大地圖準備好，按「進入青丘」就不用等（開了省流量的人不做）
  window.addEventListener('load', () => {
    if (now.view === 'map' || (navigator.connection && navigator.connection.saveData)) return;
    (window.requestIdleCallback || setTimeout)(() => { new Image().src = QQ.map.image; });
  });

  // ==================== 開始 ====================
  apply(parse(new URL(location.href)), { first: true });
  root.classList.remove('to-map');
  document.addEventListener('DOMContentLoaded', titles); // 導覽列這時候才畫好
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
