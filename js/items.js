// 信物：一座多寶格，一格放一樣東西，點了打開它的來歷（items.html#代號）
// 還沒讀到它第一次出現的章節：那一格蓋著布，連名字都不寫；讀到一半：有名字，來歷先藏起來。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;

  // 物件圖：讀到它第一次出現就看得到，放在鎖起來的故事外面
  function artHtml(it) {
    const art = QQ.itemArt(it);
    return art ? `<div class="item-pic item-pic--art"><img src="${art.src}" data-full="${art.src}" data-caption="" alt="${esc(art.alt)}"></div>` : '';
  }
  function imgHtml(it) {
    if (!it.image) return '';
    return `<div class="item-pic"><img src="${esc(it.image.src)}" data-full="${esc(it.image.full || it.image.src)}" data-caption="" alt="${esc(it.image.caption)}"></div>`;
  }
  // 後來的章節又寫到它：more 裡的段落各自照章節上鎖；「現在在哪」用讀者讀到的最新一段
  function nowOf(it) {
    const later = (it.more || []).filter((m) => m.now && QQ.isRead(m.level));
    return later.length ? later[later.length - 1].now : it.now;
  }
  const chaptersOf = (it) => [...new Set([...(it.ch || []), ...(it.more || []).map((m) => m.level)])].sort((a, b) => a - b);

  function storyHtml(it) {
    let html = `${imgHtml(it)}<dl class="facts"><dt>從哪裡來</dt><dd>${esc(it.from)}</dd><dt>給了誰</dt><dd>${esc(it.to)}</dd><dt>現在在哪</dt><dd>${esc(nowOf(it))}</dd></dl>`;
    html += `<p>${esc(it.text)}</p>`;
    html += QQ.paras((it.more || []).map((m) => ({ level: m.level, text: m.text })));
    if (it.quote) {
      const ch = QQ.chapter(it.quote.ch) || {};
      html += `<blockquote class="quote">「${esc(it.quote.text)}」<cite>${QQ.chapterLabel(it.quote.ch)}〈${esc(ch.title || '')}〉</cite></blockquote>`;
    }
    const places = (it.places || []).map((id) => { const p = QQ.place(id); return p ? `<a class="chip" href="index.html?place=${encodeURIComponent(id)}">${esc(p.name)}</a>` : ''; }).join('');
    html += `<div class="chips">${(it.people || []).map(QQ.charChip).join('')}${places}</div>`;
    html += `<h3>出現在</h3><div class="chips">${chaptersOf(it).map((no) => `<a class="chip" href="${QQ.chapterHref(no)}">${QQ.chapterLabel(no)}</a>`).join('')}</div>`;
    return html;
  }

  function detail(it) {
    const first = QQ.itemFirst(it);
    const last = QQ.itemLast(it);
    if (!QQ.isRead(first)) return { title: '蓋著布的一格', html: QQ.guard(first, `<h3>${esc(it.name)}</h3>${artHtml(it)}${storyHtml(it)}`, 'block', `一樣${QQ.chapterLabel(first)}才出現的東西`) };
    const fav = `<p>${QQ.favBtn(`item:${it.id}`, it.name)}</p>`;
    if (QQ.isRead(last)) return { title: it.name, html: artHtml(it) + storyHtml(it) + fav };
    return { title: it.name, html: artHtml(it) + QQ.guard(last, `<div>${storyHtml(it)}</div>`, 'block', `這樣東西的故事寫到${QQ.chapterLabel(last)}`) + fav };
  }

  // 還沒讀到的東西：網址只寫 #x＋第幾格，不露出它的代號
  const hashOf = (it) => (QQ.isRead(QQ.itemFirst(it)) ? it.id : `x${QQ.items.indexOf(it)}`);

  function cellHtml(it) {
    const first = QQ.itemFirst(it);
    if (!QQ.isRead(first)) return `<li class="cell"><a href="#${hashOf(it)}">${QQ.art('spoiler-lock')}<strong>還沒讀到</strong><small>${QQ.chapterLabel(first)}</small></a></li>`;
    return `<li class="cell"><a href="#${it.id}">${QQ.itemPic(it, 'cell__pic')}<strong>${esc(it.name)}</strong></a></li>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    room.insertAdjacentHTML('beforeend', `<div class="cabinet"><ul>${QQ.items.map(cellHtml).join('')}</ul></div>`);
    setTimeout(() => QQ.room((id) => {
      const m = /^x(\d+)$/.exec(id);
      const it = m ? QQ.items[Number(m[1])] : QQ.items.find((x) => x.id === id);
      if (!it) { QQ.closeScroll(); return; }
      const cell = room.querySelector(`[href="#${hashOf(it)}"]`);
      const o = detail(it);
      QQ.openScroll({ ...o, onclose: (swap) => { if (!swap && QQ.hashId() === id) { QQ.leaveHash(); cell.focus({ preventScroll: true }); } } });
    }), 0);
  });
})();
