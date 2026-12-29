// 角色頁
(function () {
  const QQ = window.QQ;

  // 還沒讀到這個人第一次出場的章節：整張卡片先藏起來
  const appeared = (c) => QQ.isRead(QQ.charFirst(c.id));

  function factsHtml(c) {
    const rows = (c.facts || []).map(([k, v, lv]) =>
      `<dt>${QQ.esc(k)}</dt><dd>${QQ.guard(lv || 0, QQ.esc(v), 'inline')}</dd>`);
    // 糯米的尾巴：只列到讀者讀到的章節
    if (c.tails) {
      const known = c.tails.filter(([no]) => QQ.isRead(no));
      const more = c.tails.length - known.length;
      const text = known.map(([no, n]) => `${QQ.chapterLabel(no)}${'零一二三四五六七八九'[n]}條`).join(' → ');
      const rest = more ? QQ.guard(QQ.maxCh(c.tails.map(([no]) => no)), ` → ${c.tails.filter(([no]) => !QQ.isRead(no)).map(([no, n]) => `${QQ.chapterLabel(no)}${'零一二三四五六七八九'[n]}條`).join(' → ')}`, 'inline', '後面還有') : '';
      rows.splice(1, 0, `<dt>尾巴</dt><dd>${QQ.esc(text)}${rest}</dd>`);
    }
    return rows.length ? `<dl class="facts">${rows.join('')}</dl>` : '';
  }

  function portraitHtml(c) {
    let p = c.portrait;
    if (c.portraitBefore && !QQ.isRead(c.portraitBefore.level)) p = c.portraitBefore;
    if (!p) return '';
    // 角色設定圖：圖片下面一顆按鈕，點了看大圖
    let sheet = '';
    if (c.sheet) {
      const btn = `<button type="button" class="sheet-btn" data-full="${QQ.esc(c.sheet.src)}" data-caption="">${QQ.icon('name_tag')}角色設定圖</button>`;
      sheet = QQ.guard(c.sheet.spoiler || 0, btn, 'inline', `角色設定圖（${QQ.chapterLabel(c.sheet.spoiler || 0)}）`);
    }
    return `<div class="char__pic"><img src="${QQ.esc(p.src)}" data-full="${QQ.esc(p.full || p.src)}" alt="${QQ.esc(p.caption)}" data-caption="">${sheet}</div>`;
  }

  function charHtml(c) {
    const chapters = QQ.chaptersWith(c.id);
    let inner = '';
    if (c.banner) {
      inner += `<img class="char__banner" src="${QQ.esc(c.banner.src)}" data-full="${QQ.esc(c.banner.src)}" alt="${QQ.esc(c.banner.caption)}的橫幅" data-caption="" loading="lazy">`;
    }
    inner += `<div class="char__head">${portraitHtml(c)}<div class="char__info">`;
    inner += `<h2>${QQ.esc(c.name)}${QQ.icon(c.icon)}</h2><p class="char__line">${QQ.esc(c.tagline)}</p>`;
    inner += factsHtml(c);
    inner += `<div class="prose">${QQ.paras(c.body)}</div>`;
    inner += (c.quotes || []).map(QQ.quoteHtml).join('');
    inner += '</div></div><div class="char__more">';
    if ((c.images || []).length) {
      inner += `<h3>插畫</h3><div class="gallery">${c.images.map((im) => QQ.figureHtml(im, true)).join('')}</div>`;
    }
    if ((c.places || []).length) {
      inner += `<h3>常出現的地方</h3><div class="chips">${c.places.map(QQ.placeChip).join('')}</div>`;
    }
    if (chapters.length) {
      inner += `<h3>出場章節（讀到的有 ${chapters.length} 章）</h3><div class="chips">${chapters.map((ch) => QQ.chapterChip(ch.no, true)).join('')}</div>`;
    }
    if ((c.stickers || []).length) {
      inner += `<h3>表情貼</h3><ul class="stickers">${c.stickers.map(([file, name]) =>
        `<li><img src="images/icons/${QQ.esc(file)}.webp" alt="" loading="lazy" width="72" height="72"><span>${QQ.esc(name)}</span></li>`).join('')}</ul>`;
    }
    inner += '</div>';
    const first = QQ.charFirst(c.id);
    const body = appeared(c) ? inner : QQ.guard(first, inner, 'card', `${QQ.chapterLabel(first)}登場的人`);
    return `<article class="char" id="${c.id}" data-kind="main" data-name="${appeared(c) ? QQ.esc(c.name) : ''}" style="--c:${c.color}">${body}</article>`;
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
      labels += `<g class="rel-label${e.style === 'love' ? ' rel-label--love' : ''}"><rect x="${mx - w / 2}" y="${my - 11}" width="${w}" height="22" rx="11"/><text x="${mx}" y="${my + 4}">${QQ.esc(e.label)}</text></g>`;
      if (e.sub && QQ.isRead(e.subLevel || 0)) labels += `<text class="rel-sub" x="${mx}" y="${my + 30}">${QQ.esc(e.sub)}</text>`;
    });
    Object.values(pos).forEach((n) => {
      const c = QQ.character(n.id);
      defs += `<clipPath id="rel-clip-${n.id}"><circle cx="${n.x}" cy="${n.y}" r="${r}"/></clipPath>`;
      const face = c.avatar
        ? `<image href="${QQ.esc(c.avatar)}" x="${n.x - r}" y="${n.y - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#rel-clip-${n.id})"/>`
        : `<text class="rel-mark" x="${n.x}" y="${n.y + 8}">${QQ.esc(c.mark || c.name.slice(-1))}</text>`;
      nodes += `<a class="rel-node" href="#${n.id}"><title>${QQ.esc(c.name)}</title>
        <circle cx="${n.x}" cy="${n.y}" r="${r + 4}" fill="${c.color}"/>${face}
        <text class="rel-name" x="${n.x}" y="${n.y + r + 22}">${QQ.esc(c.name)}</text></a>`;
    });
    return `<svg class="rel-svg" viewBox="0 0 ${R.width} ${R.height}" role="img" aria-label="角色關係圖"><defs>${defs}</defs>${lines}${labels}${nodes}</svg>`;
  }

  // 配角：小卡片。有好幾張圖（例如石頭小時候和老了）時，一次只顯示一張，下面用按鈕切換
  function minorPics(c) {
    const pics = [c.portrait, ...(c.images || [])].filter(Boolean);
    if (!pics.length) return '';
    const img = (im) => `<img src="${QQ.esc(im.src)}" data-full="${QQ.esc(im.full || im.src)}" data-caption="${QQ.esc(im.caption)}" alt="${QQ.esc(im.caption)}" loading="lazy">`;
    if (pics.length === 1) return `<div class="minor__pics">${img(pics[0])}</div>`;
    const tabs = pics.map((im, i) => {
      const label = QQ.esc(im.caption.replace(c.name, '').replace(/的$/, '') || im.caption);
      const locked = !QQ.isRead(QQ.imageLevel(im));
      // 還沒讀到的圖：按鈕只寫是哪一章的，點開才換成圖說
      return `<button type="button" class="pic-tab" data-i="${i}" aria-pressed="${i === 0}">${locked ? `${QQ.art('spoiler-lock')}只看${QQ.chapterLabel(QQ.imageLevel(im))}的圖<template>${label}</template>` : label}</button>`;
    }).join('');
    return `<div class="minor__pics minor__pics--tabs">${pics.map((im, i) => `<div class="pic-pane"${i ? ' hidden' : ''}>${QQ.isRead(QQ.imageLevel(im)) ? img(im) : `<template>${img(im)}</template>`}</div>`).join('')}
      <div class="pic-tabs" role="group" aria-label="切換圖片">${tabs}</div></div>`;
  }

  function minorHtml(c) {
    const chapters = QQ.chaptersWith(c.id);
    const first = QQ.charFirst(c.id);
    const inner = `${minorPics(c)}
      <h3>${QQ.avatarHtml(c, 'sm')}${QQ.esc(c.name)}${QQ.icon(c.icon)}</h3>
      ${QQ.guard(c.level || 0, `<p>${QQ.esc(c.tagline)}</p>`)}
      <div class="chips">${(c.places || []).map(QQ.placeChip).join('')}</div>
      ${chapters.length ? `<p class="minor__ch">出場：${chapters.map((ch) => `<a href="${QQ.chapterHref(ch.no)}">${QQ.chapterLabel(ch.no)}</a>`).join('、')}</p>` : ''}`;
    const body = appeared(c) ? inner : QQ.guard(first, inner, 'card', `${QQ.chapterLabel(first)}登場的人`);
    return `<div class="card minor" id="${c.id}" data-kind="minor" data-name="${appeared(c) ? QQ.esc(c.name) : ''}" style="--c:${c.color}">${body}</div>`;
  }

  function setupPicTabs(root) {
    root.addEventListener('click', (e) => {
      const tab = e.target.closest('.pic-tab');
      if (!tab) return;
      const box = tab.closest('.minor__pics--tabs');
      const tpl = tab.querySelector('template');
      if (tpl) tab.textContent = tpl.content.textContent;
      const pane = box.querySelectorAll('.pic-pane')[Number(tab.dataset.i)];
      const hid = pane.querySelector('template');
      if (hid) { hid.replaceWith(hid.content); QQ.enhance(pane); }
      const i = Number(tab.dataset.i);
      box.querySelectorAll('.pic-pane').forEach((p, j) => { p.hidden = j !== i; });
      box.querySelectorAll('.pic-tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const main = QQ.characters.filter((c) => !c.minor);
    const minor = QQ.characters.filter((c) => c.minor);
    const rel = document.getElementById('relations');
    rel.innerHTML = relationsSvg();
    rel.scrollLeft = (rel.scrollWidth - rel.clientWidth) / 2; // 手機放不下整張，先停在中間
    const all = main.concat(minor);
    // 上面的名單：只列已經登場的人
    const picker = document.getElementById('char-picker');
    picker.innerHTML = all.filter(appeared).map((c) =>
      `<a href="#${c.id}" data-kind="${c.minor ? 'minor' : 'main'}" data-name="${QQ.esc(c.name)}">${QQ.avatarHtml(c)}<span>${QQ.esc(c.name)}</span></a>`).join('');
    const later = all.filter((c) => !appeared(c)).length;
    document.getElementById('char-later').textContent = later ? `還有 ${later} 個人你還沒讀到。` : '';
    const list = document.getElementById('char-list');
    list.innerHTML = main.map(charHtml).join('')
      + `<section class="section" id="minor"><h2>其他的人</h2><div class="cards cards--3">${minor.map(minorHtml).join('')}</div></section>`;
    setupPicTabs(list);

    // 找名字、照「主要角色／其他的人」分
    const input = document.getElementById('char-find');
    const kinds = document.getElementById('char-kind');
    let kind = 'all';
    function apply() {
      const q = input.value.trim();
      let n = 0;
      document.querySelectorAll('#char-picker a, #char-list [data-kind]').forEach((el) => {
        el.hidden = (kind !== 'all' && el.dataset.kind !== kind) || (!!q && !el.dataset.name.includes(q));
        if (!el.hidden && el.id) n += 1;
      });
      document.getElementById('minor').hidden = !document.querySelector('#minor .minor:not([hidden])');
      document.getElementById('char-none').hidden = n > 0;
    }
    input.addEventListener('input', apply);
    kinds.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      kind = b.dataset.kind;
      kinds.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    });
    // 點名單、關係圖或別頁連過來的人，如果剛好被篩掉了，先全部放出來
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const t = a && document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (t && t.closest('[hidden]')) { input.value = ''; kinds.querySelector('[data-kind="all"]').click(); }
    }, true);
    QQ.openHash();
  });
})();
