// 番外・現代校園：一張一張掛著的畫，往旁邊走著看
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const items = QQ.au.items;
    setTimeout(() => QQ.hudName('番外'), 0);
    room.insertAdjacentHTML('beforeend', `<div class="gallery-walk" tabindex="0" role="group" aria-label="番外的畫，可以左右滑">
        <section class="hang hang--intro"><div class="hang__note"><h2>番外・現代校園</h2><p>${esc(QQ.au.intro)}</p><p class="muted">番外篇，和正篇的劇情無關。</p></div></section>
        ${items.map((it, i) => `<figure class="hang"><img src="${esc(it.src)}" data-full="${esc(it.src)}" data-caption="${esc(it.title)}" alt="${esc(it.title)}"${i > 1 ? ' loading="lazy"' : ''}>
          <figcaption><strong>${esc(it.title)}</strong>${esc(it.text)}</figcaption></figure>`).join('')}
      </div>
      <button type="button" class="orb arrow arrow--l" data-step="-1" aria-label="上一張">${QQ.pic('M14.5 5.5 8 12l6.5 6.5')}</button>
      <button type="button" class="orb arrow arrow--r" data-step="1" aria-label="下一張">${QQ.pic('M9.5 5.5 16 12l-6.5 6.5')}</button>`);
    const walk = room.querySelector('.gallery-walk');
    const cards = [...walk.children];
    const [prev, next] = room.querySelectorAll('.arrow');
    const now = () => { const mid = walk.scrollLeft + walk.clientWidth / 2; let k = 0; cards.forEach((c, i) => { if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[k].offsetLeft + cards[k].offsetWidth / 2 - mid)) k = i; }); return k; };
    let goal = null;
    let timer = 0;
    function step(d) {
      goal = Math.max(0, Math.min(cards.length - 1, (goal === null ? now() : goal) + d));
      const c = cards[goal];
      walk.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - walk.clientWidth / 2, behavior: QQ.still() ? 'instant' : 'smooth' });
      clearTimeout(timer);
      timer = setTimeout(() => { goal = null; }, 700);
    }
    const sync = () => { const i = now(); prev.disabled = i === 0; next.disabled = i === cards.length - 1; };
    walk.addEventListener('scroll', sync, { passive: true });
    sync();
    room.querySelectorAll('.arrow').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
    document.addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    let last = 0;
    walk.addEventListener('wheel', (e) => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp - last < 380 || Math.abs(e.deltaY) < 8) return; last = e.timeStamp; step(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  });
})();
