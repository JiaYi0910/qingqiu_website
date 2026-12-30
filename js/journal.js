// 探索手帳：你去過的地方、讀過的章節、收藏的東西，攤開成一本書。
// 都是網站本來就記在這台裝置上的（qingqiu.v2、qq-progress、qq-want），沒有送到別的地方。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  const go = (id) => `index.html?place=${encodeURIComponent(id)}`;

  // 左頁：一個地方一個圓印；去過的有風景，沒去過的是空的
  function stampHtml(p, visited) {
    const known = QQ.isRead(QQ.placeFirst(p.id));
    const been = visited.includes(p.id);
    const sc = QQ.scene(p.id);
    const n = been ? QQ.sceneCount(p) : null;
    const note = !known ? `${QQ.chapterLabel(QQ.placeFirst(p.id))}` : been ? (n.all ? (n.seen >= n.all ? '都看過了' : `看過 ${n.seen}／${n.all}`) : '') : '還沒去';
    const veiled = !QQ.isRead((p.art && p.art.spoiler) || 0);
    return `<li><a class="stamp${been ? ' is-seen' : ''}" href="${go(p.id)}"><i${been && !veiled ? ` style="background-image:url(images/v3/t-${sc.bg || p.id}.webp)"` : ''}>${known ? '' : QQ.art('spoiler-lock')}</i>${esc(p.name)}<small>${note}</small></a></li>`;
  }

  // 右頁：收藏
  function favRows() {
    const kinds = { place: [], char: [], item: [], quote: [] };
    let later = 0;
    QQ.favs().forEach((key) => {
      const [kind, ...rest] = key.split(':');
      const id = rest.join(':');
      let row = null;
      let level = 0;
      if (kind === 'place') { const p = QQ.place(id); if (p) { level = QQ.placeFirst(id); row = { name: p.name, href: go(id), note: QQ.placeView(p).tagline }; } }
      if (kind === 'char') { const c = QQ.character(id); if (c) { level = QQ.charFirst(id); row = { name: c.name, href: QQ.charHref(id), pic: QQ.avatarHtml(c) }; } }
      if (kind === 'item') { const it = QQ.items.find((x) => x.id === id); if (it) { level = QQ.itemFirst(it); row = { name: it.name, href: `items.html#${id}`, pic: it.pic ? QQ.itemPic(it) : QQ.icon(it.icon, 'icon--lg') }; } }
      if (kind === 'quote') { const i = QQ.quotes.findIndex((q) => QQ.quoteKey(q) === key); if (i >= 0) { const q = QQ.quotes[i]; level = q.ch; row = { name: `「${q.text}」`, href: `quotes.html#q-${i}`, note: `${q.as || QQ.character(q.who).name}・${QQ.chapterLabel(q.ch)}` }; } }
      if (!row) return;
      if (!QQ.isRead(level)) { later += 1; return; }
      kinds[kind].push({ ...row, key });
    });
    const block = (title, list) => (list.length ? `<h3>${title}</h3><ul class="fav-list">${list.map((r) => `<li>${r.pic || ''}<a href="${r.href}">${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</a>${QQ.favBtn(r.key, r.name)}</li>`).join('')}</ul>` : '');
    const html = block('地方', kinds.place) + block('人物', kinds.char) + block('信物', kinds.item) + block('名句', kinds.quote);
    return { html, later, n: QQ.favs().length };
  }

  function wants() {
    let w = {};
    try { w = JSON.parse(localStorage.getItem('qq-want') || '{}') || {}; } catch (e) { w = {}; }
    const list = Object.keys(w).map((id) => {
      if (id === 'trio-plush') return '三隻一組・娃娃吊飾';
      const m = QQ.merch.items.find((x) => `${x.char}-${x.type}` === id);
      return m ? `${QQ.character(m.char).name}・${QQ.merchTypes.find((t) => t.id === m.type).name}` : '';
    }).filter(Boolean);
    return list.length ? `<h2>說過想要的周邊設計</h2><p>${list.map(esc).join('、')}</p>` : '';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const visited = QQ.visited();
    const written = QQ.chapters.filter((ch) => ch.written);
    const read = QQ.progress === null ? 0 : written.filter((ch) => QQ.isRead(ch.no)).length;
    const fav = favRows();
    const regions = Object.keys(QQ.regions).map((id) => {
      const list = QQ.places.filter((p) => p.region === id);
      return `<h3>${esc(QQ.region(id).name)}</h3><ul class="stamps">${list.map((p) => stampHtml(p, visited)).join('')}</ul>`;
    }).join('');
    const dots = QQ.chapters.map((ch) => `<a class="${QQ.progress !== null && QQ.isRead(ch.no) ? 'is-read' : ''}${QQ.progress === ch.no ? ' is-here' : ''}" href="${QQ.chapterHref(ch.no)}" aria-label="${QQ.chapterLabel(ch.no)}${QQ.progress !== null && QQ.isRead(ch.no) ? '，讀過' : ''}">${ch.no === 0 ? '序' : ch.no >= 99 ? '尾' : ch.no}</a>`).join('');
    room.insertAdjacentHTML('beforeend', `<div class="book">
        <section class="leafpage" tabindex="0" aria-labelledby="book-places"><div class="book__sum"><p><strong>${visited.length}</strong><span>去過的地方（共 ${QQ.places.length}）</span></p><p><strong>${read}</strong><span>讀過的章節（共 ${written.length}）</span></p><p><strong>${fav.n}</strong><span>收藏</span></p></div>
          <h2 id="book-places">走過的地方</h2>${regions}</section>
        <section class="leafpage" tabindex="0" aria-labelledby="book-read"><h2 id="book-read">讀過的章節</h2><p class="muted">${QQ.progress === null ? '還沒選讀到哪裡' : QQ.progress >= QQ.ALL ? '現在全部顯示' : `讀到${QQ.chapterLabel(QQ.progress)}`}　<button type="button" class="link-btn" data-open-progress>調整</button></p><div class="read-dots">${dots}</div>
          <h2 class="book__h">收藏</h2>${fav.html || '<p class="muted">還沒有收藏。地方、人物、信物、名句上面都有一朵櫻花，按了就會收在這裡。</p>'}${fav.later ? `<p class="muted">另外有 ${fav.later} 樣你還沒讀到，先幫你收著。</p>` : ''}
          ${wants()}
          <p class="muted book__end">這本手帳只記在這台裝置的瀏覽器裡，清除瀏覽資料就會不見。</p></section>
      </div>`);
  });
})();
