// 走進一個地方（index.html?place=代號）：一張蓋滿畫面的風景，裡面有會動的天氣、聲音和一團一團可以點的狐火
//   QQ.dialog({ name, pages, ... })   下面的對話框（一段一段看），地圖和場景都用它
//   QQ.sceneView.show(地點)            畫出一個地方；hide() 收掉
// 畫面怎麼排在 js/data/scenes.js；文字全部來自 places.js、items.js、chapters.js，這裡只決定放在哪裡，不另外寫故事。
// 還沒讀到的內容一樣交給 QQ.guard：看不到的狐火寫「？」，點開也只會看到鎖。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  const body = document.body;
  const root = document.getElementById('scene');
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const small = window.matchMedia('(max-width: 899px)');

  // ==================== 對話框 ====================
  body.insertAdjacentHTML('beforeend', `<section class="talk" id="talk" role="dialog" aria-labelledby="talk-name" tabindex="-1" hidden>
      <h2 class="talk__name" id="talk-name"></h2>
      <div class="talk__text" aria-live="polite"></div>
      <div class="talk__bar"><span class="talk__no"></span><button type="button" class="slip" data-prev>上一段</button><button type="button" class="slip" data-next>下一段</button><button type="button" class="slip" data-off>收起</button></div>
    </section>`);
  const talk = document.getElementById('talk');
  const talkText = talk.querySelector('.talk__text');
  let say = null;
  function page(i) {
    say.i = i;
    talkText.innerHTML = `<div class="talk__page">${say.pages[i]}</div>`;
    talkText.scrollTop = 0;
    QQ.enhance(talkText);
    const n = say.pages.length;
    talk.querySelector('.talk__no').textContent = n > 1 ? `${i + 1}／${n}` : '';
    talk.querySelector('[data-prev]').hidden = n < 2 || i === 0;
    talk.querySelector('[data-next]').hidden = i >= n - 1;
  }
  QQ.dialog = function (o) {
    const old = say;
    say = { ...o, from: old ? old.from : o.from || document.activeElement };
    if (old && old.onclose) old.onclose();
    talk.querySelector('.talk__name').innerHTML = o.name;
    talk.hidden = false;
    body.classList.add('has-talk');
    $('.scene__hello').classList.remove('is-on');
    if (QQ.hush) QQ.hush();
    page(0);
    talk.focus({ preventScroll: true });
  };
  QQ.closeDialog = function (quiet) {
    if (!say) return;
    const { from, onclose } = say;
    say = null;
    talk.hidden = true;
    body.classList.remove('has-talk');
    if (onclose) onclose();
    if (!quiet && from && from.isConnected && from.offsetParent) from.focus({ preventScroll: true });
  };
  talk.addEventListener('click', (e) => {
    if (e.target.closest('[data-off]')) { QQ.closeDialog(); return; }
    if (e.target.closest('[data-prev]')) { page(say.i - 1); talk.focus({ preventScroll: true }); return; }
    const next = e.target.closest('[data-next]');
    // 點字的地方也會往下一段（最後一段就收起來），跟看故事一樣；正在選字、點連結的時候不算
    if (!next && (!e.target.closest('.talk__text') || e.target.closest('a, button, img[data-full]') || String(window.getSelection()))) return;
    if (say.i < say.pages.length - 1) { page(say.i + 1); talk.focus({ preventScroll: true }); } else if (!next) QQ.closeDialog();
  });
  talk.addEventListener('keydown', (e) => {
    if (e.target !== talk) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (say.i < say.pages.length - 1) page(say.i + 1); else QQ.closeDialog(); }
    if (e.key === 'ArrowLeft' && say.i > 0) { e.preventDefault(); page(say.i - 1); }
  });

  // 師門圖也會用到：打開初雪坡的一個小地方
  QQ.openSpotDialog = function (p, i, from) {
    const s = p.spots[i];
    QQ.markSeen(p.id, `s${i}`);
    QQ.dialog({ name: esc(s.name), pages: QQ.spotPages(s), from });
  };

  // ==================== 畫面 ====================
  root.innerHTML = `
    <div class="scene__view" tabindex="0" role="group">
      <div class="scene__world"><img class="scene__bg" alt="" draggable="false"><div class="scene__shade"></div><div class="fx" aria-hidden="true"></div><div class="scene__cast"></div><div class="scene__objs"></div></div>
    </div>
    <div class="scene__hello" aria-hidden="true"><strong></strong><span></span></div>
    <nav class="scene__ways" aria-label="從這裡可以走到"></nav>
    <div class="scene__lock" hidden></div>
    <div class="scene__bar" role="group" aria-label="這個地方的資料"></div>`;
  const view = $('.scene__view');
  const world = $('.scene__world');
  const bg = $('.scene__bg');
  const objsEl = $('.scene__objs');
  const castEl = $('.scene__cast');
  const bar = $('.scene__bar');
  const ways = $('.scene__ways');
  const lock = $('.scene__lock');
  const opened = new Set(); // 按了「還是要看」的地方：只有這次有效，不會改到讀到哪裡
  let P = null; // 現在在哪裡
  let O = [];
  const look = { x: 0.5, y: 0.5, ar: 1.5, zoom: 1, ox: 0, oy: 0 };

  function place() {
    world.style.transform = `translate3d(${(-look.ox * look.x).toFixed(1)}px, ${(-look.oy * look.y).toFixed(1)}px, 0)`;
    root.classList.toggle('at-l', look.ox < 4 || look.x < 0.02);
    root.classList.toggle('at-r', look.ox < 4 || look.x > 0.98);
  }
  function fit() {
    const W = view.clientWidth;
    const H = view.clientHeight;
    if (!W) return;
    const h = Math.max(W / look.ar, H) * (W > H ? 1.1 : 1.03) * look.zoom;
    world.style.width = `${Math.round(h * look.ar)}px`;
    world.style.height = `${Math.round(h)}px`;
    look.ox = Math.round(h * look.ar) - W;
    look.oy = Math.round(h) - H;
    place();
  }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(view); else window.addEventListener('resize', fit);
  function snap(fn) { world.classList.add('is-instant'); fn(); void world.offsetWidth; world.classList.remove('is-instant'); }
  const turnTo = (at) => {
    // 把圖上的一點轉到畫面中間
    const w = look.ox + view.clientWidth;
    const h = look.oy + view.clientHeight;
    look.x = look.ox ? clamp((w * at[0] / 100 - view.clientWidth / 2) / look.ox, 0, 1) : 0.5;
    look.y = look.oy ? clamp((h * at[1] / 100 - view.clientHeight / 2) / look.oy, 0, 1) : 0.5;
    place();
  };

  // 滑鼠移到哪邊，就往哪邊看；手指是拖著看；鍵盤用方向鍵
  view.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 7) return;
      if (!drag.moved) { drag.moved = true; world.classList.add('is-instant'); try { view.setPointerCapture(e.pointerId); } catch (err) { /* 抓不到也能拖 */ } }
      look.x = look.ox ? clamp(drag.lx - dx / look.ox, 0, 1) : 0.5;
      look.y = look.oy ? clamp(drag.ly - dy / look.oy, 0, 1) : 0.5;
      place();
      return;
    }
    if (e.pointerType !== 'mouse' || QQ.still() || !talk.hidden) return;
    look.x = clamp((e.clientX / view.clientWidth - 0.08) / 0.84, 0, 1);
    look.y = clamp((e.clientY / view.clientHeight - 0.12) / 0.76, 0, 1);
    place();
  });
  let drag = null;
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.pointerType === 'mouse' && !QQ.still())) return;
    drag = { x: e.clientX, y: e.clientY, lx: look.x, ly: look.y, moved: false };
  });
  const drop = () => {
    if (!drag) return;
    const { moved } = drag;
    drag = null;
    world.classList.remove('is-instant');
    if (!moved) return;
    const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    view.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => view.removeEventListener('click', swallow, { capture: true }), 0);
  };
  view.addEventListener('pointerup', drop);
  view.addEventListener('pointercancel', drop);
  view.addEventListener('scroll', () => { view.scrollTop = 0; view.scrollLeft = 0; });
  view.addEventListener('keydown', (e) => {
    const m = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
    if (!m) return;
    e.preventDefault();
    look.x = clamp(look.x + m[0], 0, 1);
    look.y = clamp(look.y + m[1], 0, 1);
    place();
  });
  objsEl.addEventListener('focusin', (e) => {
    const b = e.target.closest('.obj');
    if (b && b.matches(':focus-visible')) turnTo(O[Number(b.dataset.i)].at);
  });

  // ---------- 站在這裡的人：點了只會看到人物誌裡原本就有的介紹，不編他們說什麼 ----------
  function stand(list) {
    const sc = P ? QQ.scene(P.id) : {};
    const mist = /mist/.test(sc.fx || '');
    castEl.classList.toggle('is-dusk', sc.sound === 'night' || sc.sound === 'thunder'); // 圖本身就是晚上的地方，人也暗一點
    castEl.classList.toggle('is-lit', sc.sound === 'lanterns'); // 掛滿燈籠的地方，人也染一點暖暖的光
    castEl.innerHTML = list.map((s) => {
      const c = QQ.character(s.c);
      const pic = s.img || s.c;
      const st = QQ.standing[pic];
      return `<button type="button" class="person${st.foot ? (mist && s.at[1] > 65 ? ' is-misty' : '') : ' is-afloat'}" data-c="${s.c}" style="left:${s.at[0]}%;top:${s.at[1]}%;height:${s.h}%;aspect-ratio:${st.size.join('/')}${st.foot ? `;--fx:${st.foot[0]}%;--fw:${st.foot[1]}%` : ''}"><img src="images/people/${pic}.webp" width="${st.size[0]}" height="${st.size[1]}" alt="" decoding="async" draggable="false"><span class="person__name">${esc(c.name)}</span></button>`;
    }).join('');
  }
  castEl.addEventListener('focusin', (e) => {
    const b = e.target.closest('.person');
    if (b && b.matches(':focus-visible')) turnTo([parseFloat(b.style.left), parseFloat(b.style.top) - parseFloat(b.style.height) / 2]);
  });
  castEl.addEventListener('click', (e) => {
    const b = e.target.closest('.person');
    if (!b) return;
    const c = QQ.character(b.dataset.c);
    root.querySelectorAll('.is-on').forEach((x) => x.classList.remove('is-on'));
    b.classList.add('is-on');
    QQ.dialog({ name: esc(c.name), pages: [`${QQ.guard(c.level || 0, `<p>${esc(c.tagline)}</p>`)}<p><a href="${QQ.charHref(c.id)}">去人物誌看${esc(c.name)}</a></p>`], from: b, onclose: () => b.classList.remove('is-on') });
  });

  objsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.obj');
    if (!b) return;
    const o = O[Number(b.dataset.i)];
    if (o.to) { QQ.travel(o.to, o.at); return; }
    if (QQ.isRead(o.level)) { QQ.markSeen(P.id, o.key); b.classList.add('is-seen'); count(); }
    objsEl.querySelectorAll('.is-on').forEach((x) => x.classList.remove('is-on'));
    b.classList.add('is-on');
    if (small.matches) turnTo([o.at[0], Math.min(o.at[1] + 18, 100)]); // 手機：對話框在下面，先把東西移到上半邊
    QQ.dialog({ name: o.key === 'sign' ? esc(o.name) : QQ.isRead(o.level) || o.key[0] === 's' ? esc(o.name) : '還沒讀到的', pages: o.pages(), from: b, onclose: () => b.classList.remove('is-on') });
  });
  function count() {
    const c = QQ.sceneCount(P);
    const el = bar.querySelector('.scene__count');
    if (el) el.textContent = `看過 ${c.seen}／${c.all}`;
  }

  // ---------- 右下角的玉佩 ----------
  const orb = (key, pic, label) => `<button type="button" class="orb" data-panel="${key}" aria-haspopup="dialog">${pic}<span class="orb__tag">${label}</span></button>`;
  QQ.castHtml = (ids) => `<ul class="cast">${ids.map((id) => {
    const c = QQ.character(id);
    const pic = c.portraitBefore && !QQ.isRead(c.portraitBefore.level) ? c.portraitBefore : c.portrait;
    return `<li><a href="${QQ.charHref(id)}" style="--c:${c.color}"><span class="cast__pic">${pic ? `<img src="${esc(pic.src)}" alt="" loading="lazy">` : QQ.avatarHtml(c)}</span><strong>${esc(c.name)}</strong>${QQ.isRead(c.level || 0) ? `<span>${esc(c.tagline)}</span>` : ''}</a></li>`;
  }).join('')}</ul>`;
  const PANELS = {
    people: (p) => ({ title: `來過${p.name}的人`, wide: true, html: QQ.castHtml(QQ.peopleAt(p)) }),
    chapters: (p) => ({ title: `在${p.name}發生的章節`, html: QQ.placeChaptersHtml(p) }),
    pictures: (p) => ({ title: `${p.name}的插畫`, wide: true, html: `<div class="gallery">${QQ.placeImages(p).map((im) => QQ.figureHtml(im)).join('')}</div>` }),
    items: (p) => ({ title: `在${p.name}的東西`, html: `<ul class="mini-list">${QQ.itemsAt(p).map((it) => `<li><a href="items.html#${it.id}">${QQ.itemPic(it)}<span>${esc(it.name)}</span></a></li>`).join('')}</ul>` }),
    ways: () => ({ title: '從這裡可以走到', html: `<ul class="way-list">${exits(P).map((x) => `<li><button type="button" class="way" data-way="${x.id}">${QQ.art(x.art)}<span>${esc(x.label)}</span></button></li>`).join('')}</ul>` }),
  };
  function fillBar(p) {
    const people = QQ.peopleAt(p);
    const key = `place:${p.id}`;
    const face = people.length ? QQ.avatarHtml(QQ.character(people[0])) : '';
    bar.innerHTML = `<p class="scene__count"></p>
      ${people.length ? orb('people', face, '人物') : ''}
      ${QQ.chaptersAt(p.id).length ? orb('chapters', QQ.art('open-book'), '章節') : ''}
      ${QQ.placeImages(p).length ? orb('pictures', QQ.art('cloud-moon'), '插畫') : ''}
      ${QQ.itemsAt(p).length ? orb('items', QQ.art('lantern'), '東西') : ''}
      <button type="button" class="orb orb--ways" data-panel="ways" aria-haspopup="dialog">${QQ.art('cloud-ferry')}<span class="orb__tag">路</span></button>
      <a class="orb" href="${QQ.placeHref(p.id)}">${QQ.art('map-scroll')}<span class="orb__tag">卷宗</span></a>
      <button type="button" class="orb orb--fav" data-orbfav aria-pressed="${QQ.favs().includes(key)}" aria-label="把${esc(p.name)}收進手帳">${QQ.art('sakura')}<span class="orb__tag">收藏</span></button>`;
    count();
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-panel]');
    if (b) {
      QQ.closeDialog(true);
      const host = QQ.openScroll(PANELS[b.dataset.panel](P));
      host.onclick = (ev) => { const w = ev.target.closest('[data-way]'); if (w) { QQ.closeScroll(); QQ.travel(w.dataset.way); } };
      return;
    }
    const f = e.target.closest('[data-orbfav]');
    if (!f) return;
    const on = f.getAttribute('aria-pressed') !== 'true';
    QQ.setFav(`place:${P.id}`, on);
    f.setAttribute('aria-pressed', String(on));
    QQ.talk(on ? `${P.name}收進探索手帳了！` : '好，先從手帳拿掉。', 2600);
  });

  // ---------- 往旁邊走 ----------
  const spotOn = (id) => {
    const main = QQ.map.hotspots.find((h) => h.place === id);
    if (main) return { map: 'main', ...main };
    const ren = QQ.subMaps.renjian.hotspots.find((h) => h.place === id);
    return ren ? { map: 'renjian', ...ren } : null;
  };
  function exits(p) {
    const me = spotOn(p.id);
    let ids = (p.near || []).filter((id) => spotOn(id));
    // 只在地圖上的地名沒有寫附近：找地圖上最近的三個地方
    if (!ids.length && me) {
      ids = (me.map === 'main' ? QQ.map : QQ.subMaps.renjian).hotspots.filter((h) => h.place && h.place !== p.id && QQ.place(h.place))
        .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).map((h) => h.place);
      ids = [...new Set(ids)].slice(0, 3); // 地圖上有兩個牌子的地方（獵戶小屋）只算一次
    }
    const out = ids.map((id) => { const h = spotOn(id); return { id, label: QQ.place(id).name, left: me && h.map === me.map ? h.x < me.x : h.map === 'renjian', art: 'foxfire-pink' }; });
    if (p.id === 'chuxuepo') out.push({ id: 'shimen', label: '師門圖', left: false, art: 'map-scroll' });
    if (p.id === 'yunqidu' || p.region === 'renjian') out.push({ id: p.region === 'renjian' ? 'renjian' : 'renjian', label: '人間地圖', left: true, art: 'cloud-ferry' });
    return out;
  }
  function fillWays(p) {
    const list = exits(p);
    const side = (left) => {
      const part = list.filter((x) => x.left === left).slice(0, 4);
      return part.length ? `<div class="ways ways--${left ? 'l' : 'r'}">${part.map((x) => `<button type="button" class="signpost" data-way="${x.id}"><i aria-hidden="true">${QQ.pic(left ? 'M14 6l-6 6 6 6' : 'M10 6l6 6-6 6', 20)}</i><span><span class="visually-hidden">走到</span>${esc(x.label)}</span></button>`).join('')}</div>` : '';
    };
    ways.innerHTML = side(true) + side(false);
  }
  ways.addEventListener('click', (e) => { const w = e.target.closest('[data-way]'); if (w) QQ.travel(w.dataset.way); });

  // ---------- 糯米的情境提示：只講畫面上有什麼、可以怎麼點，不講故事 ----------
  function hint(p) {
    if (!QQ.talk || !talk.hidden) return;
    const tips = QQ.prefs.tips || 0;
    const c = QQ.sceneCount(p);
    const locked = O.filter((o) => !QQ.isRead(o.level)).length;
    const next = (n) => QQ.savePrefs({ tips: n });
    if (tips < 1) { next(1); QQ.talk(small.matches ? '點狐火，就能看看那裡有什麼。手指左右滑，還可以看到旁邊喔！' : '點狐火，就能看看那裡有什麼。滑鼠往旁邊移，還可以看到更多喔！', 7000); return; }
    if (tips < 2 && QQ.prefs.sound !== 'on') { next(2); QQ.talk('想聽聽看這裡的聲音嗎？', 9000, [{ label: '打開環境音', run: () => { QQ.savePrefs({ sound: 'on' }); document.dispatchEvent(new CustomEvent('qq:sound')); QQ.syncToggles(); } }, { label: '不用', quiet: true }]); return; }
    if (tips < 3) { next(3); QQ.talk('右下角的卷宗，寫著這裡所有的事。看過的都會記在探索手帳裡！', 6500); return; }
    if (p.kind === 'map') { QQ.talk(`${p.name}到了！這裡是地圖上的地名，小說裡沒有寫到喔。`, 4200); return; }
    if (c.seen === c.all && c.all > 1) { QQ.talk('這裡的狐火，你都看過了！', 3600); return; }
    if (p.id === 'chuxuepo') { QQ.talk('走進山門，裡面還有好多地方可以看！', 4200); return; }
    if (p.id === 'yunqidu') { QQ.talk('從這裡可以搭雲，去人間喔！', 4200); return; }
    if (locked) { QQ.talk(`有 ${locked} 團狐火還鎖著，等你讀到後面再來看。`, 4600); return; }
    QQ.talk(`${p.name}到了！還有 ${c.all - c.seen} 團狐火沒看過。`, 3800);
  }

  // ==================== 走進去、走出來 ====================
  // 還沒讀到的地方、圖裡畫到後面劇情的地方：先用一片雲海代替，不露出風景
  const VEILED = 'images/v2/hero.webp';
  const isOpen = (p) => QQ.isRead(QQ.placeFirst(p.id)) || opened.has(p.id);
  function bgOf(p, open) {
    const sc = QQ.scene(p.id);
    if (!open || (p.art && !QQ.isRead(p.art.spoiler || 0) && !opened.has(p.id))) return VEILED;
    return sc.bg || sc.sound ? `images/v3/s-${sc.bg || p.id}.webp` : (p.art && p.art.src) || VEILED;
  }
  let helloTimer = 0;
  let hintTimer = 0;
  function show(p) {
    P = p;
    const open = isOpen(p);
    const sc = QQ.scene(p.id);
    const src = bgOf(p, open);
    const veiled = src === VEILED;
    QQ.closeDialog(true);
    root.hidden = false;
    root.classList.toggle('is-locked', !open);
    root.classList.toggle('is-veiled', veiled);
    view.setAttribute('aria-label', `${p.name}。用方向鍵往旁邊看，用 Tab 鍵選狐火。`);
    look.zoom = (!veiled && sc.view && sc.view[2]) || 1;
    const start = () => { look.ar = bg.naturalWidth ? bg.naturalWidth / bg.naturalHeight : 1.5; snap(() => { fit(); turnTo(sc.view || [50, 50]); }); };
    bg.onload = start;
    bg.src = src;
    start();
    QQ.fx(world.querySelector('.fx'), open ? sc.fx || 'motes' : 'mist');
    QQ.sound.set(open ? sc.sound || 'breeze' : 'breeze');
    lock.hidden = open;
    bar.hidden = !open;
    if (!open) bar.innerHTML = '';
    if (open) {
      O = QQ.sceneObjects(p);
      stand(veiled ? [] : QQ.standingAt(p));
      const seen = QQ.seenAt(p.id);
      objsEl.innerHTML = O.map((o, i) => {
        const known = QQ.isRead(o.level);
        const fire = o.to ? QQ.art('cloud-ferry') : !known ? QQ.art('spoiler-lock') : o.cls === 'is-sign' ? '' : o.icon || (o.cls === 'is-quote' ? '<span class="obj__note">句</span>' : QQ.art('foxfire-pink'));
        return `<button type="button" class="obj ${o.cls || ''}${o.to ? ' is-way' : ''}${known ? '' : ' is-locked'}${o.key && seen.includes(o.key) ? ' is-seen' : ''}" data-i="${i}" data-key="${o.key}" style="left:${o.at[0]}%;top:${o.at[1]}%;--d:${(i * 0.37 % 2).toFixed(2)}s"${known ? '' : ` aria-label="${o.key[0] === 's' ? `${esc(o.name)}，` : ''}${QQ.chapterLabel(o.level)}才會知道"`}>${fire ? `<span class="obj__fire">${fire}</span>` : ''}<span class="obj__name">${esc(o.label)}</span></button>`;
      }).join('');
      fillBar(p);
      if (QQ.isRead(QQ.placeFirst(p.id))) { QQ.visit(p.id); QQ.savePrefs({ last: p.id }); }
    } else {
      O = [];
      objsEl.innerHTML = '';
      stand([]);
      const first = QQ.placeFirst(p.id);
      lock.innerHTML = `${QQ.art('spoiler-lock')}<h2>${esc(p.name)}</h2><p>這個地方在${QQ.chapterLabel(first)}才出現，先不劇透。</p>
        <p class="scene__acts"><button type="button" class="slip" data-anyway>還是要看</button><button type="button" class="slip" data-open-progress>調整讀到哪裡</button></p>`;
    }
    fillWays(p);
    // 地名浮現一下就淡掉
    const hello = $('.scene__hello');
    hello.classList.remove('is-on');
    clearTimeout(helloTimer);
    if (open && !QQ.still()) {
      hello.querySelector('strong').textContent = p.name;
      hello.querySelector('span').textContent = QQ.placeView(p).tagline;
      void hello.offsetWidth;
      hello.classList.add('is-on');
      helloTimer = setTimeout(() => hello.classList.remove('is-on'), 5200);
    }
    clearTimeout(hintTimer);
    if (open) hintTimer = setTimeout(() => { if (P === p && !root.hidden) hint(p); }, QQ.still() ? 900 : 5400);
  }
  lock.addEventListener('click', (e) => { if (e.target.closest('[data-anyway]')) { opened.add(P.id); show(P); view.focus({ preventScroll: true }); } });
  root.addEventListener('pointerdown', () => $('.scene__hello').classList.remove('is-on'));

  QQ.sceneView = {
    show,
    hide() { root.hidden = true; P = null; O = []; clearTimeout(hintTimer); objsEl.innerHTML = ''; QQ.fx(world.querySelector('.fx'), ''); QQ.closeDialog(true); },
    focus: () => (lock.hidden ? view : lock.querySelector('button')).focus({ preventScroll: true }),
    // 圖還沒下載好的時候，雲霧先等一下再散開
    ready: () => (bg.complete ? Promise.resolve() : new Promise((ok) => { bg.addEventListener('load', ok, { once: true }); bg.addEventListener('error', ok, { once: true }); })),
    preload(p) { new Image().src = bgOf(p, isOpen(p)); },
    now: () => P,
  };
})();
