// 名句集：抽一支籤，籤上是小說裡的一句話（quotes.html#q-3 直接打開那一句）
// 只會抽到讀過的句子；從別頁連到還沒讀到的句子時，先蓋起來。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  const portraitOf = (c) => (c.portraitBefore && !QQ.isRead(c.portraitBefore.level) ? c.portraitBefore : c.portrait);

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const all = QQ.quotes;
    const known = all.filter((q) => QQ.isRead(q.ch));
    const count = known.length === all.length ? `一共 ${all.length} 句` : `讀到的有 ${known.length} 句，一共 ${all.length} 句`;
    let who = 'all';
    let at = -1;
    const pool = () => (who === 'all' ? known : known.filter((q) => q.who === who));
    room.insertAdjacentHTML('beforeend', `<section class="draw" id="draw" aria-live="polite"></section>
      <div class="dock" role="group" aria-label="名句集">
        <button type="button" class="slip" data-draw>再抽一支</button>
        <button type="button" class="slip" data-who aria-haspopup="dialog">誰說的</button>
        <button type="button" class="slip" data-list aria-haspopup="dialog">全部名句</button>
      </div>`);
    const box = document.getElementById('draw');

    function show(i) {
      at = i;
      const q = all[i];
      const c = QQ.character(q.who);
      const ch = QQ.chapter(q.ch) || {};
      const read = QQ.isRead(q.ch);
      const p = read ? portraitOf(c) : null;
      const long = [...q.text].length > 34;
      const text = `<p class="lot__text">「${esc(q.text)}」</p>`;
      const info = `<p class="draw__name"><a href="${QQ.charHref(c.id)}">${QQ.avatarHtml(c)}${esc(q.as || c.name)}</a></p><p>${esc(q.note || '')}</p>`;
      box.innerHTML = `<div class="draw__who">${p ? `<img src="${esc(p.src)}" alt="${esc(c.name)}">` : ''}</div>
        <div class="lot${long ? ' is-long' : ''}">${QQ.guard(q.ch, text, 'block', `${QQ.chapterLabel(q.ch)}的一句話`)}</div>
        <div class="draw__info">${read ? info : '<p>這句話你還沒讀到，先蓋著。</p>'}
          <div class="acts"><a class="slip" href="${QQ.chapterHref(q.ch)}">${QQ.chapterLabel(q.ch)}${read ? `〈${esc(ch.title || '')}〉` : ''}</a>${read ? QQ.favBtn(QQ.quoteKey(q), `「${q.text}」`) : ''}</div></div>`;
      QQ.enhance(box);
    }
    function draw() {
      const list = pool();
      let q = list[Math.floor(Math.random() * list.length)];
      if (list.length > 1) while (all.indexOf(q) === at) q = list[Math.floor(Math.random() * list.length)];
      return all.indexOf(q);
    }

    room.addEventListener('click', (e) => {
      if (e.target.closest('[data-draw]')) QQ.goHash(`q-${draw()}`, true);
      if (e.target.closest('[data-who]')) {
        const speakers = [...new Set(known.map((q) => q.who))].map(QQ.character);
        const host = QQ.openScroll({ title: '誰說的', html: `<div class="chips">${[`<button type="button" class="slip" data-pick="all" aria-pressed="${who === 'all'}">每個人</button>`].concat(speakers.map((c) => `<button type="button" class="slip" data-pick="${c.id}" aria-pressed="${who === c.id}">${QQ.avatarHtml(c, 'sm')}${esc(c.name)}</button>`)).join('')}</div>` });
        host.onclick = (ev) => {
          const b = ev.target.closest('[data-pick]');
          if (!b) return;
          who = b.dataset.pick;
          room.querySelector('[data-who]').textContent = who === 'all' ? '誰說的' : `${QQ.character(who).name}說的`;
          QQ.closeScroll();
          QQ.goHash(`q-${draw()}`, true);
        };
      }
      if (e.target.closest('[data-list]')) {
        QQ.openScroll({ title: '全部名句', html: `<p class="muted">${count}。</p><ol class="qlist">${all.map((q, i) => {
          if (who !== 'all' && q.who !== who) return '';
          const c = QQ.character(q.who);
          return `<li>${QQ.guard(q.ch, `<div><p class="qlist__text">「${esc(q.text)}」</p><p class="qlist__foot"><span>${esc(q.as || c.name)}</span><span>${QQ.chapterLabel(q.ch)}</span><a href="#q-${i}">抽出這一支</a></p></div>`, 'block', `${QQ.chapterLabel(q.ch)}的一句話`)}</li>`;
        }).join('')}</ol>` });
      }
    });

    setTimeout(() => QQ.room((id) => {
      const m = /^q-(\d+)$/.exec(id);
      const i = m && all[Number(m[1])] ? Number(m[1]) : draw();
      QQ.closeScroll();
      show(i);
    }), 0);
  });
})();
