// 青丘小百科：八卷竹簡，抽一卷出來看（lore.html#分類代號）
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;

  // 一條規則要讀到第幾章才知道：level 優先，沒寫就用出處裡最早的一章
  const levelOf = (e) => (e.level != null ? e.level : QQ.minCh(e.ch));

  const bookHtml = (s) => `<p class="place-line">${esc(s.intro)}</p><dl class="lore-list">${s.entries.map((e) => `
      <dt>${esc(e.term)}</dt>
      <dd>${QQ.guard(levelOf(e), `${esc(e.text)}<span class="lore-ch">${(e.ch || []).map((no) => QQ.chapterChip(no, true)).join('')}</span>`, 'inline')}</dd>`).join('')}
    </dl>`;

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    room.insertAdjacentHTML('beforeend', `<nav class="bamboo" aria-label="分類">${QQ.lore.map((s) => `<a class="roll" href="#${s.id}">${QQ.icon(s.icon)}<strong>${esc(s.title)}</strong><small>${s.entries.length} 條</small></a>`).join('')}</nav>`);
    setTimeout(() => QQ.room((id) => {
      const s = QQ.lore.find((x) => x.id === id);
      if (!s) { QQ.closeScroll(); return; }
      const roll = room.querySelector(`[href="#${s.id}"]`);
      QQ.openScroll({ title: s.title, html: bookHtml(s), onclose: (swap) => { if (!swap && QQ.hashId() === id) { QQ.leaveHash(); roll.focus({ preventScroll: true }); } } });
    }), 0);
  });
})();
