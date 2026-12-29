// 糯米導遊（每一頁都有，在右下角）
// 點她會打開一個小對話框：帶路的按鈕、再介紹一次、先收起來。第一次來首頁的人，會問要不要介紹三個地方（可以跳過，只問一次）。
// 其他程式要糯米說話：QQ.talk('一句話', 毫秒, [{ label, run }])
(function () {
  const QQ = window.QQ;
  const body = document.body;
  const page = body.dataset.page;
  const isHome = page === 'home';

  body.insertAdjacentHTML('beforeend', `
    <aside class="guide" aria-label="糯米導遊">
      <div class="guide__say" id="guide-say" hidden><p aria-live="polite"></p><div class="guide__acts"></div></div>
      <button type="button" class="guide__btn" aria-expanded="false" aria-controls="guide-say" aria-label="糯米導遊">
        <img src="images/icons/nuomi_hi.webp" alt="" width="104" height="104"><span class="guide__call">叫糯米</span>
      </button>
    </aside>`);
  const guide = document.querySelector('.guide');
  const btn = guide.querySelector('.guide__btn');
  const img = btn.querySelector('img');
  const say = guide.querySelector('.guide__say');
  const text = say.querySelector('p');
  const acts = say.querySelector('.guide__acts');
  let timer = 0;

  function face(name) {
    const src = `images/icons/${name}.webp`;
    if (!img.src.endsWith(src)) img.src = src;
  }
  function hush() {
    clearTimeout(timer);
    say.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.querySelectorAll('.is-pointed').forEach((el) => el.classList.remove('is-pointed'));
    face('nuomi_hi');
  }
  // ms = 0：一直開著，等讀者按
  function talk(line, ms, actions, mood) {
    clearTimeout(timer);
    document.querySelectorAll('.is-pointed').forEach((el) => el.classList.remove('is-pointed'));
    text.textContent = line;
    acts.innerHTML = '';
    (actions || []).forEach((a) => {
      const b = document.createElement(a.href ? 'a' : 'button');
      if (a.href) b.href = a.href; else b.type = 'button';
      b.textContent = a.label;
      if (a.quiet) b.className = 'is-quiet';
      b.addEventListener('click', () => { hush(); if (a.run) a.run(); });
      acts.appendChild(b);
    });
    face(mood || 'nuomi_happy');
    say.hidden = false;
    btn.setAttribute('aria-expanded', String(!ms));
    if (ms) timer = setTimeout(hush, ms);
  }
  // 收起來的時候，糯米不主動說話（讀者自己點的除外）
  const away = () => QQ.prefs.guide === 'off';
  QQ.talk = (line, ms, actions, mood) => { if (!away() && !busy) talk(line, ms || 3800, actions, mood); };
  QQ.hush = () => { if (!busy) hush(); };
  let busy = false; // 介紹到一半，不要被別的話蓋掉

  function setAway(off) {
    QQ.savePrefs({ guide: off ? 'off' : 'on' });
    guide.classList.toggle('is-away', off);
  }
  guide.classList.toggle('is-away', away());

  function menu() {
    talk('想去哪裡？我帶你去！', 0, [
      { label: '青丘地圖', href: 'index.html#map' },
      { label: '所有頁面', run: () => { const b = [...document.querySelectorAll('[data-open-more]')].find((x) => x.offsetParent); if (b) b.click(); } },
      { label: '再介紹一次', run: () => tour(0) },
      { label: '先收起來', quiet: true, run: () => { setAway(true); btn.focus({ preventScroll: true }); } },
    ]);
  }
  btn.addEventListener('click', () => {
    if (away()) { setAway(false); talk('我來了！', 2600); return; }
    busy = false;
    if (say.hidden || !acts.childElementCount) menu(); else hush();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || say.hidden) return;
    const inside = guide.contains(document.activeElement);
    busy = false;
    hush();
    if (inside) { e.stopPropagation(); btn.focus({ preventScroll: true }); }
  }, true);

  // ---------- 三步介紹：地圖、人物和章節、防劇透 ----------
  const show = (sel) => [...document.querySelectorAll(sel)].find((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed');
  const STEPS = [
    { at: '[data-nav="map"]', line: '這裡是青丘地圖。點地圖上的狐火，就能看看那是什麼地方；不想找的話，旁邊也有地點清單。' },
    { at: '[data-nav="chapters"]', line: '想認識大家就看人物誌，想知道故事走到哪了，就翻章節卷軸。' },
    { at: '.progress-btn', line: '最重要的在這裡！先說你讀到第幾章，後面的內容我會幫你藏好，不劇透。' },
  ];
  function tour(i) {
    QQ.savePrefs({ tour: 1 });
    if (away()) setAway(false);
    const s = STEPS[i];
    const end = () => { busy = false; };
    const last = i === STEPS.length - 1;
    busy = true;
    talk(`${s.line}（${i + 1}／${STEPS.length}）`, 0, last
      ? [{ label: '選章節', run: () => { end(); QQ.openProgress(); } }, { label: '知道了', quiet: true, run: end }]
      : [{ label: '下一個', run: () => tour(i + 1) }, { label: '跳過', quiet: true, run: end }]);
    const t = show(s.at);
    if (t) t.classList.add('is-pointed');
    const first = acts.querySelector('button');
    if (first && guide.contains(document.activeElement)) first.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tour]')) { tour(0); acts.querySelector('button').focus({ preventScroll: true }); }
  });

  // ---------- 打招呼 ----------
  const LINES = {
    characters: '這裡是大家的介紹！點名字可以跳過去。',
    chapters: '現在線、過去線，點上面的按鈕可以分開看。',
    timeline: '照真正發生的順序排的喔，從拜師那年開始。',
    quotes: '這些話，我都記得！',
    items: '每一樣東西，都有一個沒說出口的故事。',
    lore: '狐妖怎麼修行，這裡都有寫！',
    au: '如果大家生在現代……墨凌還是很兇。',
    music: '這是昭昭做的曲子，可以邊逛邊聽喔！',
    merch: '想要哪一個，就按「想要這個」！',
    404: '這裡什麼都沒有……我們回去吧？',
  };
  // 還沒選讀到哪裡：問一聲（同一個分頁只問一次）
  function askProgress() {
    let asked = false;
    try { asked = sessionStorage.getItem('qq-asked') === '1'; } catch (e) { /* 沒關係 */ }
    if (QQ.progress !== null || asked || page === '404') return false;
    try { sessionStorage.setItem('qq-asked', '1'); } catch (e) { /* 沒關係 */ }
    QQ.talk('先跟我說你讀到第幾章，我才不會劇透！', 9000, [{ label: '選章節', run: () => QQ.openProgress() }]);
    return true;
  }
  QQ.greet = function () {
    if (away() || busy) return;
    if (body.classList.contains('has-drawer') && window.innerWidth < 900) return; // 手機上正在看一個地方，先不打擾
    if (isHome && !QQ.prefs.tour && !body.classList.contains('is-map')) {
      QQ.savePrefs({ tour: 1 });
      talk('第一次來青丘嗎？我帶你看三個地方，很快的！', 14000, [{ label: '好啊', run: () => tour(0) }, { label: '不用了', quiet: true }]);
      return;
    }
    if (askProgress()) return;
    if (LINES[page]) QQ.talk(LINES[page], 3600);
  };
  // 首頁等開場結束才打招呼（js/world.js 會叫 QQ.greet）
  if (!isHome) setTimeout(QQ.greet, 1200);
})();
