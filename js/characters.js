// 人物誌：先選一個人（蓋滿畫面的一排立繪），點了就走到那個人的場景
//   characters.html          選人（下面可以換成「其他的人」、看關係圖、找名字）
//   characters.html#代號     一個人的場景：立繪、背景是他常在的地方，資料收在幾張紙籤裡
// 立繪都是原本的圖，沒有改；還沒出場的人只看得到一片霧。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;

  // 還沒讀到這個人第一次出場的章節：整個人先藏起來
  const appeared = (c) => QQ.isRead(QQ.charFirst(c.id));
  const portraitOf = (c) => (c.portraitBefore && !QQ.isRead(c.portraitBefore.level) ? c.portraitBefore : c.portrait);

  function factsHtml(c) {
    const rows = (c.facts || []).map(([k, v, lv]) =>
      `<dt>${esc(k)}</dt><dd>${QQ.guard(lv || 0, esc(v), 'inline')}</dd>`);
    // 糯米的尾巴：只列到讀者讀到的章節
    if (c.tails) {
      const line = (list) => list.map(([no, n]) => `${QQ.chapterLabel(no)}${'零一二三四五六七八九'[n]}條`).join(' → ');
      const known = c.tails.filter(([no]) => QQ.isRead(no));
      const later = c.tails.filter(([no]) => !QQ.isRead(no));
      const rest = later.length ? QQ.guard(QQ.maxCh(later.map(([no]) => no)), ` → ${line(later)}`, 'inline', '後面還有') : '';
      rows.splice(1, 0, `<dt>尾巴</dt><dd>${esc(line(known))}${rest}</dd>`);
    }
    return rows.length ? `<dl class="facts">${rows.join('')}</dl>` : '';
  }
  // 角色設定圖
  const sheetHtml = (c) => (c.sheet ? QQ.guard(c.sheet.spoiler || 0, `<button type="button" class="slip" data-full="${esc(c.sheet.src)}" data-caption="">${QQ.icon('name_tag')}角色設定圖</button>`, 'inline', `角色設定圖（${QQ.chapterLabel(c.sheet.spoiler || 0)}）`) : '');

  // 紙籤：每一張打開一卷
  function slips(c) {
    const out = [];
    const add = (key, label, html, wide) => { if (html) out.push({ key, label, html, wide }); };
    const chapters = QQ.chaptersWith(c.id);
    if (c.minor) add('life', '身世', `${QQ.guard(c.level || 0, `<p class="place-line">${esc(c.tagline)}</p>`)}${factsHtml(c)}<div class="prose">${QQ.paras(c.body)}</div>`);
    else add('life', '身世', `<p class="place-line">${esc(c.tagline)}</p>${factsHtml(c)}<div class="prose">${QQ.paras(c.body)}</div><p>${sheetHtml(c)}</p>`);
    add('words', '話語', (c.quotes || []).map(QQ.quoteHtml).join(''));
    const banner = c.banner ? `<p><img src="${esc(c.banner.src)}" data-full="${esc(c.banner.src)}" alt="${esc(c.banner.caption)}的橫幅" data-caption="" loading="lazy"></p>` : '';
    const pics = (c.images || []).map((im) => QQ.figureHtml(im, !c.minor)).join('');
    add('pictures', '插畫', banner || pics ? `${banner}<div class="gallery">${c.minor && c.portrait ? QQ.figureHtml(c.portrait) : ''}${pics}</div>` : '', true);
    add('steps', '足跡', `${(c.places || []).length ? `<h3>常出現的地方</h3><div class="chips">${c.places.map((id) => `<a class="chip" href="index.html?place=${encodeURIComponent(id)}">${esc(QQ.place(id).name)}</a>`).join('')}</div>` : ''}${chapters.length ? `<h3>出場章節（讀到的有 ${chapters.length} 章）</h3><div class="chips">${chapters.map((ch) => QQ.chapterChip(ch.no, true)).join('')}</div>` : ''}`);
    add('stickers', '表情貼', (c.stickers || []).length ? `<ul class="stickers">${c.stickers.map(([file, name]) => `<li><img src="images/icons/${esc(file)}.webp" alt="" loading="lazy" width="84" height="84"><span>${esc(name)}</span></li>`).join('')}</ul>` : '');
    return out;
  }

  // 關係圖：用 SVG 畫，頭像可以點；還沒出場的人和還沒讀到的關係不畫
  function relationsSvg() {
    const R = QQ.relations;
    if (!R) return '';
    const r = 34;
    const pos = {};
    R.nodes.forEach((n) => {
      const c = QQ.character(n.id);
      if (c && appeared(c)) pos[n.id] = n;
    });
    let defs = '';
    let lines = '';
    let labels = '';
    let nodes = '';
    R.edges.forEach((edge) => {
      // later：讀到那一章以後，線上的字換成新的（例如師兄妹 → 夫妻）
      const e = edge.later && QQ.isRead(edge.later.level) ? { ...edge, ...edge.later, level: edge.level, subLevel: 0 } : edge;
      const a = pos[e.from];
      const b = pos[e.to];
      if (!a || !b || !QQ.isRead(e.level || 0)) return;
      lines += `<line class="rel-line${e.style === 'love' ? ' rel-line--love' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const w = [...e.label].length * 13 + 14;
      labels += `<g class="rel-label${e.style === 'love' ? ' rel-label--love' : ''}"><rect x="${mx - w / 2}" y="${my - 11}" width="${w}" height="22" rx="3"/><text x="${mx}" y="${my + 4}">${esc(e.label)}</text></g>`;
      if (e.sub && QQ.isRead(e.subLevel || 0)) labels += `<text class="rel-sub" x="${mx}" y="${my + 30}">${esc(e.sub)}</text>`;
    });
    Object.values(pos).forEach((n) => {
      const c = QQ.character(n.id);
      defs += `<clipPath id="rel-clip-${n.id}"><circle cx="${n.x}" cy="${n.y}" r="${r}"/></clipPath>`;
      const face = c.avatar
        ? `<image href="${esc(c.avatar)}" x="${n.x - r}" y="${n.y - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#rel-clip-${n.id})"/>`
        : `<text class="rel-mark" x="${n.x}" y="${n.y + 8}">${esc(c.mark || c.name.slice(-1))}</text>`;
      nodes += `<a class="rel-node" href="#${n.id}"><title>${esc(c.name)}</title>
        <circle cx="${n.x}" cy="${n.y}" r="${r + 4}" fill="${c.color}"/>${face}
        <text class="rel-name" x="${n.x}" y="${n.y + r + 22}">${esc(c.name)}</text></a>`;
    });
    return `<div class="rel-wrap" id="relations" tabindex="0" role="group" aria-label="關係圖，可以左右捲動"><svg class="rel-svg" viewBox="0 0 ${R.width} ${R.height}" role="img" aria-label="角色關係圖"><defs>${defs}</defs>${lines}${labels}${nodes}</svg></div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const opened = new Set(); // 按了「只看這個人」：只有這次有效
    const seen = (c) => appeared(c) || opened.has(c.id);
    let kind = 'main';
    room.insertAdjacentHTML('beforeend', `
      <nav class="cast-select" id="cast" aria-label="選一個人"></nav>
      <section class="who" id="who" hidden aria-live="polite"></section>
      <button type="button" class="orb arrow arrow--l" data-step="-1" aria-label="上一個人" hidden>${QQ.pic('M14.5 5.5 8 12l6.5 6.5')}</button>
      <button type="button" class="orb arrow arrow--r" data-step="1" aria-label="下一個人" hidden>${QQ.pic('M9.500 5.500 16 12l-6.5 6.5')}</button>
      <div class="dock" id="cast-dock" role="group" aria-label="人物誌">
        <button type="button" class="slip" data-kind="main" aria-pressed="true">主要角色</button>
        <button type="button" class="slip" data-kind="minor" aria-pressed="false">其他的人</button>
        <button type="button" class="slip" data-relations aria-haspopup="dialog">關係圖</button>
        <label class="find">${QQ.art('search-jade')}<input type="search" id="char-find" placeholder="找名字" aria-label="找角色的名字" autocomplete="off"></label>
      </div>`);
    const cast = document.getElementById('cast');
    const who = document.getElementById('who');
    const dock = document.getElementById('cast-dock');
    const input = document.getElementById('char-find');
    // 還沒登場的人：網址只寫 #x＋第幾個，連代號（拼音）都不露出來
    const hashOf = (c) => (seen(c) ? c.id : `x${QQ.characters.indexOf(c)}`);
    const byHash = (id) => { const m = /^x(\d+)$/.exec(id); return m ? QQ.characters[Number(m[1])] : QQ.character(id); };
    const listOf = (k) => QQ.characters.filter((c) => (k === 'minor') === !!c.minor);

    function fillCast(list) {
      cast.innerHTML = list.map((c) => {
        if (!seen(c)) {
          const first = QQ.charFirst(c.id);
          return `<a class="pick is-locked" href="#${hashOf(c)}" aria-label="${QQ.chapterLabel(first)}才登場的人"><span class="pick__text">${QQ.art('spoiler-lock')}<span class="pick__name">${QQ.chapterLabel(first)}登場</span></span></a>`;
        }
        const p = portraitOf(c);
        return `<a class="pick" href="#${c.id}">${p ? `<img src="${esc(p.src)}" alt="">` : ''}<span class="pick__text"><span class="pick__name">${esc(c.name)}</span></span></a>`;
      }).join('') || '<p class="scene__lock">沒有找到這個名字，也可能是你還沒讀到的人。</p>';
      cast.scrollLeft = 0;
    }
    function setKind(k) {
      kind = k;
      dock.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === k)));
      fillCast(listOf(k));
    }
    dock.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kind]');
      if (b) { input.value = ''; setKind(b.dataset.kind); }
      if (e.target.closest('[data-relations]')) {
        const host = QQ.openScroll({ title: '關係圖', html: relationsSvg(), wide: true });
        const w = host.querySelector('.rel-wrap');
        w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2; // 手機放不下整張，先停在中間
      }
    });
    input.addEventListener('input', () => {
      const q = input.value.trim();
      if (!q) { setKind(kind); return; }
      dock.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      fillCast(QQ.characters.filter((c) => appeared(c) && c.name.includes(q)));
    });

    // ---------- 一個人 ----------
    let at = null;
    let open = [];
    function showWho(c) {
      at = c;
      const known = seen(c);
      const p = portraitOf(c);
      const first = QQ.charFirst(c.id);
      const bg = known ? (c.places || []).map(QQ.sceneSrc).find(Boolean) : '';
      const sc = bg && (QQ.scenes || {})[(c.places || []).find((id) => QQ.sceneSrc(id) === bg)];
      QQ.stage(bg || '', (sc && sc.fx) || 'mist', (sc && sc.sound) || 'breeze');
      room.classList.add('is-far');
      who.hidden = false;
      open = known ? slips(c) : [];
      who.style.setProperty('--c', c.color);
      who.innerHTML = known
        ? `<div class="who__pic">${p ? `<img src="${esc(p.src)}" data-full="${esc(p.full || p.src)}" alt="${esc(p.caption || c.name)}" data-caption="">` : ''}</div>
          <div class="who__text"><h2 class="who__name" tabindex="-1">${esc(c.name)}${QQ.icon(c.icon)}</h2>
            ${QQ.guard(c.level || 0, `<p class="who__line">${esc(c.tagline)}</p>`)}
            <div class="who__menu">${open.map((s, i) => `<button type="button" class="slip" data-slip="${i}" aria-haspopup="dialog">${s.label}</button>`).join('')}${QQ.favBtn(`char:${c.id}`, c.name)}</div>
            ${(c.places || []).length ? `<div class="who__where"><p class="muted">常在這些地方，點了就走過去</p><div class="chips">${c.places.map((id) => `<a class="chip" href="index.html?place=${encodeURIComponent(id)}">${QQ.art('foxfire-pink')}${esc(QQ.place(id).name)}</a>`).join('')}</div></div>` : ''}</div>`
        : `<div class="scene__lock">${QQ.art('spoiler-lock')}<h2 tabindex="-1">還沒登場</h2><p>這個人在${QQ.chapterLabel(first)}才登場，先不劇透。</p><p class="scene__acts"><button type="button" class="slip" data-anyway>只看這個人</button><button type="button" class="slip" data-open-progress>調整讀到哪裡</button></p></div>`;
      QQ.enhance(who);
      QQ.hudName(known ? c.name : '人物誌');
      document.title = `${known ? c.name : '人物誌'}｜墨染櫻雪`;
      const h = who.querySelector('h2');
      if (h) h.focus({ preventScroll: true });
    }
    const TITLE = document.title;
    function showCast() {
      const was = at;
      at = null;
      who.hidden = true;
      who.innerHTML = '';
      room.classList.remove('is-far');
      QQ.stage('', '', '');
      QQ.hudName('人物誌');
      document.title = TITLE;
      if (was) {
        if (!!was.minor !== (kind === 'minor')) setKind(was.minor ? 'minor' : 'main'); else if (!input.value) fillCast(listOf(kind));
        const a = cast.querySelector(`[href="#${hashOf(was)}"]`);
        if (a) { a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); a.focus({ preventScroll: true }); }
      }
    }
    who.addEventListener('click', (e) => {
      const b = e.target.closest('[data-slip]');
      if (b) { const s = open[Number(b.dataset.slip)]; QQ.openScroll({ title: `${at.name}・${s.label}`, html: s.html, wide: s.wide }); }
      if (e.target.closest('[data-anyway]')) { opened.add(at.id); showWho(at); }
    });
    room.querySelectorAll('.arrow').forEach((b) => b.addEventListener('click', () => {
      const list = listOf(at && at.minor ? 'minor' : 'main');
      QQ.goHash(hashOf(list[(list.indexOf(at) + Number(b.dataset.step) + list.length) % list.length]), true);
    }));
    QQ.hudBack = () => { if (!at) return false; QQ.leaveHash(); return true; };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at && !e.defaultPrevented && !document.querySelector('dialog[open]')) QQ.leaveHash(); });

    setKind('main');
    setTimeout(() => QQ.room((id) => {
      if (QQ.scrollOpen()) QQ.closeScroll();
      const c = byHash(id);
      room.querySelectorAll('.arrow').forEach((b) => { b.hidden = !c; });
      dock.hidden = !!c;
      if (c) showWho(c); else { showCast(); if (id === 'minor') setKind('minor'); }
    }), 0);
  });
})();
