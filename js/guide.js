// 糯米導遊（每一頁都有，在左下角）
// 她只講「這個畫面怎麼用、哪裡可以點」，不講故事；羅盤裡的「糯米提示」可以關掉。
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
    QQ.syncToggles();
    guide.classList.toggle('is-away', off);
  }
  guide.classList.toggle('is-away', away());
  // 羅盤裡的「糯米提示」開關
  document.addEventListener('qq:guide', () => { busy = false; hush(); guide.classList.toggle('is-away', away()); });

  function menu() {
    talk('想去哪裡？我帶你去！', 0, [
      { label: '青丘地圖', href: 'index.html#map' },
      { label: '打開羅盤', run: () => { const b = document.querySelector('[data-open-more]'); if (b) b.click(); } },
      { label: '探索手帳', href: 'journal.html' },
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
    { at: '.title__menu .is-main', line: '從這裡進青丘地圖。看到狐火就點下去，會真的走進那個地方喔！' },
    { at: '.more-btn', line: '迷路的時候看羅盤。人物、章節、信物都掛在裡面，夜色、動畫和聲音也在那裡開關。' },
    { at: '.progress-btn', line: '最重要的是這個書籤！先說你讀到第幾章，後面的內容我會幫你藏好，不劇透。' },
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
    characters: '點一個人，就可以走到他的地方看看。',
    chapters: '紅色的狐火是現在線，藍色的是過去線。點一團狐火，就會打開那一章。',
    timeline: '照真正發生的順序排的喔，一站一站往後走。',
    quotes: '按「再抽一支」，就會換一句話。',
    items: '格子裡的東西都可以拿起來看。',
    lore: '抽一卷竹簡出來，就可以看狐妖怎麼修行！',
    au: '左右滑，可以看大家在現代的樣子。',
    music: '點月亮就會開始播，去別的頁面也不會停。',
    merch: '想要哪一個，就按「想要這個」！',
    journal: '你去過哪裡、看過什麼，都記在這本手帳裡。',
    place: '這是這個地方的卷宗，想走進去看，按「走進去」那一張就可以。',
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
    if (body.matches('.is-scene, .has-drawer, .has-talk') || document.querySelector('dialog[open]')) return; // 已經走進一個地方了，場景有自己的提示
    if (isHome && !QQ.prefs.tour && body.classList.contains('is-title')) {
      QQ.savePrefs({ tour: 1 });
      talk('第一次來青丘嗎？我帶你看三個地方，很快的！', 14000, [{ label: '好啊', run: () => tour(0) }, { label: '不用了', quiet: true }]);
      return;
    }
    if (askProgress()) return;
    // 每一頁的提示，同一次來只說一遍；已經直接打開某個人、某一章的時候不說
    let said = [];
    try { said = JSON.parse(sessionStorage.getItem('qq-said') || '[]'); } catch (e) { /* 沒關係 */ }
    if (!LINES[page] || said.includes(page) || (location.hash && page !== 'place')) return;
    try { sessionStorage.setItem('qq-said', JSON.stringify(said.concat(page))); } catch (e) { /* 沒關係 */ }
    QQ.talk(LINES[page], 3600);
  };
  // 首頁等開場結束才打招呼（js/world.js 會叫 QQ.greet）
  if (!isHome) setTimeout(QQ.greet, 1200);
})();
