// 地點頁：place.html?id=chuxuepo
(function () {
  const QQ = window.QQ;

  function render(p) {
    const region = QQ.region(p.region);
    const parent = p.parent ? QQ.place(p.parent) : null;
    const view = QQ.placeView(p);
    const images = QQ.placeImages(p);
    const hero = images.find((im) => QQ.isRead(QQ.imageLevel(im))); // 第一張讀者讀過的圖
    const chapters = QQ.chaptersAt(p.id);
    const children = QQ.places.filter((x) => x.parent === p.id);
    const first = QQ.placeFirst(p.id);
    const known = QQ.isRead(first);
    const toc = []; // 旁邊的目錄：有內容的段落才列
    const sec = (id, title, html) => { toc.push({ id, label: title }); return `<section class="section" id="${id}"><h2>${title}</h2>${html}</section>`; };

    // 上面的路徑和地名：地名本來就寫在地圖上，沒讀到也看得到
    const top = `<nav class="breadcrumb" aria-label="目前位置"><a href="index.html?place=${encodeURIComponent(p.id)}">青丘地圖</a>${known ? `<span>${QQ.esc(region.name)}</span>${parent ? `<a href="${QQ.placeHref(parent.id)}">${QQ.esc(parent.name)}</a>` : ''}` : ''}<span aria-current="page">${QQ.esc(p.name)}</span></nav>
      <h1 class="place-name">${QQ.esc(p.name)}</h1>`;

    let head = `<div class="place-head"><div class="place-head__text"><p><span class="tag">${QQ.icon(region.icon)}${QQ.esc(region.name)}</span>${p.kind === 'map' ? '<span class="tag tag--map">小說裡沒有寫到</span>' : ''}</p>`;
    head += `<p class="place-line">${QQ.esc(view.tagline)}</p>`;
    if (view.where) head += `<p class="place-where">${QQ.esc(view.where)}</p>`;
    if (p.mapNote) head += `<p class="place-where">${QQ.esc(p.mapNote)}</p>`;
    head += `<p><a class="btn btn--ghost" href="index.html?place=${encodeURIComponent(p.id)}">在地圖上看</a></p></div>`;
    if (hero) {
      const cap = QQ.esc(hero.caption) + (hero.ch != null ? `・${QQ.chapterLabel(hero.ch)}` : '');
      head += `<figure class="place-pic"><img src="${QQ.esc(hero.src)}" data-full="${QQ.esc(hero.full || hero.src)}" data-caption="${cap}" alt="${QQ.esc(hero.caption)}"><figcaption>${cap}</figcaption></figure>`;
    }
    head += '</div>';

    let main = '';
    if ((p.body || []).length || (p.quotes || []).length) {
      main += sec('about', '概況', `<div class="prose">${QQ.paras(p.body)}</div>${(p.quotes || []).map(QQ.quoteHtml).join('')}`);
    }
    // 初雪坡：師門圖（點木牌會跳到下面的小地方）
    if (p.id === 'chuxuepo') main += sec('map-shimen', '師門圖', QQ.miniMapHtml('shimen', { spotsOf: p }));
    // 人間的地方：人間地圖，這個地方會標亮
    if (p.region === 'renjian') main += sec('map-renjian', '人間地圖', QQ.miniMapHtml('renjian', { active: p.id }));

    if ((p.spots || []).length || children.length) {
      let html = '<div class="cards">';
      (p.spots || []).forEach((s, i) => {
        // more：後來的章節又寫到這裡，每一段各自照章節上鎖（前面的介紹不會跟著被鎖住）
        const more = s.more || [];
        const chs = [...new Set([...(s.ch || []), ...more.filter((m) => QQ.isRead(m.level)).map((m) => m.level)])].sort((a, b) => a - b);
        const detail = `<p>${QQ.esc(s.text)}</p>${QQ.paras(more)}${chs.length ? `<div class="chips">${chs.map((no) => QQ.chapterChip(no, true)).join('')}</div>` : ''}`;
        html += `<div class="card" id="spot-${i}"><h3>${QQ.esc(s.name)}</h3>${QQ.guard(QQ.maxCh(s.ch), detail)}</div>`;
      });
      children.forEach((c) => {
        html += `<div class="card"><h3><a href="${QQ.placeHref(c.id)}">${QQ.esc(c.name)}</a></h3><p>${QQ.esc(QQ.placeView(c).tagline)}</p></div>`;
      });
      main += sec('spots', '這裡的小地方', `${html}</div>`);
    }
    if (images.length > 1 || (images.length && !hero)) {
      main += sec('pictures', '插畫', `<div class="gallery">${images.map((im) => QQ.figureHtml(im)).join('')}</div>`);
    }
    if (chapters.length) {
      const li = ({ ch, hits }) => `<li class="tl tl--${ch.line}"><p class="tl__head"><a href="${QQ.chapterHref(ch.no)}">${QQ.chapterLabel(ch.no)}〈${QQ.esc(ch.title)}〉</a>${QQ.lineTag(ch.line)}</p>
          ${hits.map((h) => `<p>${h.spot ? `<strong>${QQ.esc(h.spot)}</strong>：` : ''}${QQ.esc(h.what)}</p>`).join('')}</li>`;
      const seen = chapters.filter((x) => QQ.isRead(x.ch.no));
      const later = chapters.filter((x) => !QQ.isRead(x.ch.no));
      let html = seen.length ? `<ol class="timeline">${seen.map(li).join('')}</ol>` : '';
      if (later.length) {
        html += QQ.guard(later[0].ch.no, `<ol class="timeline">${later.map(li).join('')}</ol>`, 'block',
          `你還沒讀到的 ${later.length} 章（${QQ.chapterLabel(later[0].ch.no)}起）`);
      }
      main += sec('chapters', '在這裡發生的章節', html);
    }

    // 旁邊：人、東西、附近
    let rel = '';
    const people = (p.characters || []).filter((id) => QQ.isRead(QQ.charFirst(id)));
    if (people.length) rel += sec('people', '在這裡出現的角色', `<div class="chips">${people.map(QQ.charChip).join('')}</div>`);
    const items = (QQ.items || []).filter((it) => (it.places || []).includes(p.id) && QQ.isRead(QQ.itemFirst(it)));
    if (items.length) {
      rel += sec('things', '在這裡的東西', `<ul class="mini-list">${items.map((it) =>
        `<li><a href="items.html#${it.id}">${it.image && QQ.isRead(QQ.itemLast(it)) ? `<img src="${QQ.esc(it.image.src)}" alt="" loading="lazy">` : QQ.icon(it.icon)}<span>${QQ.esc(it.name)}</span></a></li>`).join('')}</ul>`);
    }
    if ((p.near || []).length) rel += sec('near', '附近', `<div class="chips">${p.near.map(QQ.placeChip).join('')}</div>`);

    const inner = `${head}${main || rel ? `<div class="with-side"><div class="side-col">${QQ.tocHtml(toc)}</div><div class="main-col">${main}${rel ? `<div class="rel">${rel}</div>` : ''}</div></div>` : ''}`;
    // 讀者還沒讀到這個地方第一次出現的章節：除了名字，全部先藏起來
    return top + (known ? inner : `<div class="spoiler-page">${QQ.guard(first, inner, 'block', `「${p.name}」在${QQ.chapterLabel(first)}才出現`)}</div>`);
  }

  // 給 Google 看的標題、描述、canonical（每個地點一個網址）。
  // 不管讀者讀到哪一章，這裡都只用不劇透的介紹：地點的 safe 欄位，或序章就出現的地點自己的介紹。
  function setSeo(p) {
    const region = QQ.region(p.region);
    const first = QQ.placeFirst(p.id);
    const intro = (p.safe && p.safe.tagline) || (p.kind === 'map' || first === 0 ? p.tagline : '')
      || `${p.name}，在${region ? region.name : '青丘'}。`;
    const title = `${p.name}｜墨染櫻雪 地點`;
    const desc = `${intro}《墨染櫻雪》九尾狐原創小說的地點介紹：小說裡的樣子、風景插畫、發生在這裡的章節。`;
    const url = `https://jiayi0910.github.io/qingqiu_website/place.html?id=${encodeURIComponent(p.id)}`;
    document.title = title;
    const meta = (sel, attr, value) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, value); };
    meta('meta[name="description"]', 'content', desc);
    meta('meta[property="og:title"]', 'content', title);
    meta('meta[property="og:description"]', 'content', desc);
    meta('meta[property="og:url"]', 'content', url);
    let canon = document.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.rel = 'canonical';
      document.head.appendChild(canon);
    }
    canon.href = url;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const main = document.getElementById('place');
    const p = QQ.place(QQ.param('id'));
    if (!p) {
      // 找不到的地點不要被 Google 收進去
      const robots = document.createElement('meta');
      robots.name = 'robots';
      robots.content = 'noindex';
      document.head.appendChild(robots);
      main.innerHTML = `<div class="lost"><div class="lost__foxes">${QQ.icon('nuomi_what')}</div><h1>找不到這個地方</h1><p><a class="btn" href="index.html#map">回青丘地圖</a></p></div>`;
      return;
    }
    setSeo(p);
    main.innerHTML = render(p);
    if (QQ.isRead(QQ.placeFirst(p.id))) QQ.visit(p.id);
    QQ.openHash(); // 從師門圖點進來（#spot-3）：捲到那個小地方
  });
})();
