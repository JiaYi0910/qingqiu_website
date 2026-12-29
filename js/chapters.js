// 章節卷軸：一幅可以往旁邊拉的長卷（手機是從上往下走）。上面是現在線，下面是過去線，兩條線都有的在中間。
//   chapters.html#ch-章號   打開那一章的卷宗        chapters.html#vol-v1   拉到那一卷
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;

  // 已讀、剛好讀到這裡、還沒讀
  function stateOf(ch) {
    if (QQ.progress !== null && QQ.progress === ch.no) return ['here', '讀到這裡'];
    return QQ.progress !== null && QQ.isRead(ch.no) ? ['read', '讀過'] : ['later', QQ.isRead(ch.no) ? '' : '還沒讀'];
  }
  const kadoHref = (ch) => `https://www.kadokado.com.tw/chapter/${encodeURIComponent(ch.kado)}`;
  const LINE = { now: '現在線', past: '過去線', both: '兩條線' };

  function knotHtml(ch) {
    const [state, word] = stateOf(ch);
    const fire = ch.line === 'past' ? 'foxfire-blue' : ch.line === 'both' ? 'sakura' : 'foxfire-pink';
    return `<li class="knot knot--${ch.line} is-${state}" id="ch-${ch.no}" data-line="${ch.line}"><a href="#ch-${ch.no}"><span class="knot__fire">${QQ.art(fire)}</span><span class="knot__no">${QQ.chapterLabel(ch.no)}</span><span class="knot__name">${esc(ch.title)}</span><span class="visually-hidden">${LINE[ch.line] || ''}${word ? `，${word}` : ''}</span></a></li>`;
  }

  // 打開一章
  function detailHtml(ch) {
    const todo = !ch.written;
    let text = `<p class="ch-detail__sum">${esc(ch.summary)}</p>`;
    const placeIds = [...new Set((ch.places || []).map((p) => p.id))];
    if (placeIds.length) text += `<p class="muted">這一章走過的地方</p><div class="chips">${placeIds.map((id) => { const p = QQ.place(id); return p ? `<a class="chip" href="index.html?place=${encodeURIComponent(id)}">${QQ.art('foxfire-pink')}${esc(p.name)}</a>` : ''; }).join('')}</div>`;
    const kado = ch.kado ? `<a class="slip" href="${kadoHref(ch)}" target="_blank" rel="noopener">去 KadoKado 讀這一章 ↗</a>` : '';
    // 地圖上只亮這一章的地方，照出現的順序標號碼
    const map = !todo && placeIds.length ? `<a class="slip" href="index.html?ch=${ch.no}">在地圖上走一遍</a>` : '';
    const pic = ch.image ? `<div><img src="${esc(ch.image.src)}" data-full="${esc(ch.image.src)}" data-caption="${esc(ch.image.caption)}" alt="${esc(ch.image.caption)}"></div>` : '';
    const inner = `<div class="ch-detail${pic ? ' has-pic' : ''}">${pic}<div>${text}<div class="acts">${map}${QQ.isRead(ch.no) ? kado : ''}</div></div></div>`;
    const i = QQ.chapters.indexOf(ch);
    const step = (c, label) => (c ? `<button type="button" class="slip" data-go="${c.no}">${label}・${QQ.chapterLabel(c.no)}</button>` : '<span></span>');
    // 還沒讀到的章節：章名留著，重點和地點先藏起來；去 KadoKado 讀不算劇透，放在鎖外面
    return `<p>${QQ.lineTag(ch.line)}${todo ? '<span class="tag">還沒寫</span>' : ''}<span class="muted">${esc((QQ.volumes.find((v) => v.id === ch.vol) || {}).name || '')}・${stateOf(ch)[1] || '還沒選讀到哪裡'}</span></p>
      ${QQ.guard(ch.no, inner, 'block', todo ? '還沒寫的章節大綱' : '你還沒讀到這一章')}${QQ.isRead(ch.no) ? '' : `<div class="acts">${kado}</div>`}
      <div class="acts acts--end">${step(QQ.chapters[i - 1], '上一章')}${step(QQ.chapters[i + 1], '下一章')}</div>`;
  }

  // 最上面：目前讀到哪裡、接下來讀哪一章。只是帶路，不會自己改「讀到第幾章」
  function readingHtml() {
    const list = QQ.chapters.filter((ch) => ch.written);
    const p = QQ.progress;
    const at = p === null ? -1 : p >= QQ.ALL ? list.length - 1 : list.findIndex((ch) => ch.no === p);
    const next = list[at + 1];
    const now = p === null ? '還沒選讀到哪裡' : p >= QQ.ALL ? '現在全部顯示' : `讀到${QQ.chapterLabel(p)}`;
    return `<span>${now}</span><button type="button" class="link-btn" data-open-progress>調整</button>${list[at] && p < QQ.ALL ? `<button type="button" class="link-btn reading__more" data-here>拉到這裡</button>` : ''}
      ${next && next.kado ? `<a class="btn btn--small" href="${kadoHref(next)}" target="_blank" rel="noopener">${p === null ? '開始讀' : '接著讀'}${QQ.chapterLabel(next.no)} ↗</a>` : ''}`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    room.insertAdjacentHTML('beforeend', `
      <section class="reading" id="reading" aria-label="閱讀進度">${readingHtml()}</section>
      <div class="handscroll"><div class="handscroll__view" tabindex="0" role="group" aria-label="章節長卷，可以左右拉"><div class="track">
        <svg class="track__line" aria-hidden="true"><path></path></svg>
        ${QQ.volumes.map((v) => `<section class="vol" id="vol-${v.id}"><div class="vol__head"><h2>${esc(v.name)}</h2><p>${esc(v.tone || '')}</p></div><ol>${QQ.chapters.filter((ch) => ch.vol === v.id).map(knotHtml).join('')}</ol></section>`).join('')}
      </div></div></div>
      <div class="dock" role="group" aria-label="看哪一條線、跳到哪一卷">
        <button type="button" class="slip" data-line="all" aria-pressed="true">全部</button>
        <button type="button" class="slip" data-line="now" aria-pressed="false">${QQ.art('foxfire-pink')}現在線</button>
        <button type="button" class="slip" data-line="past" aria-pressed="false">${QQ.art('foxfire-blue')}過去線</button>
        <button type="button" class="slip" data-vols aria-haspopup="dialog">跳到某一卷</button>
      </div>`);
    const view = room.querySelector('.handscroll__view');
    const track = room.querySelector('.track');
    const small = window.matchMedia('(max-width: 899px)');

    // 把每一章的狐火用線連起來（位置照畫面算，換大小就重畫）
    function drawLine() {
      const r = track.getBoundingClientRect();
      const pts = [...track.querySelectorAll('.knot__fire')].map((el) => { const b = el.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
      const svg = room.querySelector('.track__line');
      svg.setAttribute('width', r.width);
      svg.setAttribute('height', r.height);
      let d = '';
      pts.forEach(([x, y], i) => {
        if (!i) { d = `M${x} ${y}`; return; }
        const [px, py] = pts[i - 1];
        d += small.matches ? `C${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}` : `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
      });
      svg.querySelector('path').setAttribute('d', d);
    }
    if ('ResizeObserver' in window) new ResizeObserver(drawLine).observe(track); else drawLine();
    if (document.fonts) document.fonts.ready.then(drawLine);

    const pull = (el, now) => {
      const a = el.getBoundingClientRect();
      const b = view.getBoundingClientRect();
      const o = { behavior: now || QQ.still() ? 'instant' : 'smooth' };
      if (small.matches) o.top = view.scrollTop + a.top - b.top - 60; else o.left = view.scrollLeft + a.left - b.left - (el.matches('.vol') ? 20 : b.width / 2 - 46);
      view.scrollTo(o);
    };
    // 滾輪往下轉＝往旁邊拉；滑鼠也可以按著拖
    view.addEventListener('wheel', (e) => { if (small.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); view.scrollLeft += e.deltaMode ? e.deltaY * 30 : e.deltaY; }, { passive: false });
    let drag = null;
    view.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0 && !small.matches) drag = { x: e.clientX, l: view.scrollLeft, moved: false }; });
    window.addEventListener('pointermove', (e) => { if (!drag) return; if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true; if (drag.moved) view.scrollLeft = drag.l - (e.clientX - drag.x); });
    window.addEventListener('pointerup', () => { const d = drag; drag = null; if (d && d.moved) { const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); }; view.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => view.removeEventListener('click', stop, { capture: true }), 0); } });
    view.addEventListener('dragstart', (e) => e.preventDefault());

    room.addEventListener('click', (e) => {
      const b = e.target.closest('.dock [data-line]');
      if (b) {
        room.querySelectorAll('.dock [data-line]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        track.querySelectorAll('.knot').forEach((k) => k.classList.toggle('is-off', b.dataset.line !== 'all' && k.dataset.line !== b.dataset.line && k.dataset.line !== 'both'));
      }
      if (e.target.closest('[data-vols]')) {
        QQ.openScroll({ title: '跳到某一卷', html: `<ul class="way-list">${QQ.volumes.map((v) => `<li><a class="way" href="#vol-${v.id}">${QQ.art('open-book')}<span>${esc(v.name)}<small class="muted">　${esc(v.tone || '')}</small></span></a></li>`).join('')}</ul>` });
      }
      if (e.target.closest('[data-here]')) pull(document.getElementById(`ch-${QQ.progress}`));
    });

    // 一開始就停在讀到的那一章
    const here = QQ.progress !== null && QQ.progress < QQ.ALL ? document.getElementById(`ch-${QQ.progress}`) : null;
    if (here) pull(here, true);
    setTimeout(() => QQ.room((id) => {
      const vol = id.startsWith('vol-') && document.getElementById(id);
      const ch = id.startsWith('ch-') && QQ.chapters.find((c) => `ch-${c.no}` === id);
      if (!ch) { QQ.closeScroll(); if (vol) pull(vol); return; }
      const k = document.getElementById(id);
      pull(k, true);
      const host = QQ.openScroll({ title: `${QQ.chapterLabel(ch.no)}〈${ch.title}〉`, html: detailHtml(ch), wide: !!ch.image, onclose: (swap) => { if (!swap && QQ.hashId() === id) { QQ.leaveHash(); k.querySelector('a').focus({ preventScroll: true }); } } });
      host.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) QQ.goHash(`ch-${b.dataset.go}`, true); };
    }), 0);
  });
})();
