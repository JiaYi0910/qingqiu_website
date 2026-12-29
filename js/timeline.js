// 時間軸：照真正發生的順序，一站一站走（timeline.html#snow-1～4 是四場雪，#era-0… 是中間的日子）
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  const SNOW_NAMES = ['', '第一場雪', '第二場雪', '第三場雪', '第四場雪'];

  // 一件事要讀到第幾章才知道：level 優先，還沒寫的算 99，其他取相關章節裡最後一章
  const levelOf = (x) => (x.level != null ? x.level : (x.todo ? 99 : QQ.maxCh(x.ch)));

  function linksHtml(x) {
    const ch = (x.ch || []).map((no) => QQ.chapterChip(no, true)).join('');
    const pl = (x.places || []).map((id) => { const p = QQ.place(id); return p ? `<a class="chip" href="index.html?place=${encodeURIComponent(id)}">${esc(p.name)}</a>` : ''; }).join('');
    return ch || pl ? `<div class="chips">${ch}${pl}</div>` : '';
  }
  const todo = (x) => (x.todo ? `<span class="tag">${QQ.icon('nuomi_sleepy')}還沒寫</span>` : '');

  function snowHtml(s) {
    return `<h2 tabindex="-1">${QQ.icon('snowflake')}${SNOW_NAMES[s.snow]}${todo(s)}</h2>${QQ.isRead(levelOf(s)) ? `<p class="station__note">${esc(s.when)}</p>` : ''}
      <div class="station__body">${QQ.guard(levelOf(s), `<p class="station__snow">${esc(s.text)}</p>${linksHtml(s)}`)}</div>`;
  }
  const eventLi = (ev) => `<li class="tl"><p class="tl__head">${esc(ev.when)}${todo(ev)}</p><p>${esc(ev.text)}</p>${linksHtml(ev)}</li>`;

  const firstOf = (e) => Math.min(...e.events.map(levelOf));
  function eraHtml(e) {
    // 連在一起、還沒讀到的事，合成一個「只看這段」
    let items = '';
    let hidden = [];
    const flush = () => {
      if (!hidden.length) return;
      const lv = Math.min(...hidden.map(levelOf));
      items += `<li class="tl-locked">${QQ.guard(lv, `<ol class="timeline">${hidden.map(eventLi).join('')}</ol>`, 'block',
        `${hidden.length} 件你還沒讀到的事（${QQ.chapterLabel(lv)}起）`)}</li>`;
      hidden = [];
    };
    e.events.forEach((ev) => {
      if (QQ.isRead(levelOf(ev))) { flush(); items += eventLi(ev); } else hidden.push(ev);
    });
    flush();
    const all = `<h2 tabindex="-1">${QQ.icon(e.icon)}${esc(e.title)}${QQ.lineTag(e.line)}</h2><p class="station__note">${esc(e.note || '')}</p><div class="station__body"><ol class="timeline">${items}</ol></div>`;
    // 整段都還沒讀到：連標題一起藏
    const first = firstOf(e);
    return QQ.isRead(first) ? all : `<h2 tabindex="-1">還沒讀到的日子</h2><div class="station__body">${QQ.guard(first, `<div>${all}</div>`, 'block', `一段你還沒讀到的故事（${QQ.chapterLabel(first)}起）`)}</div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    let era = 0;
    const stops = QQ.timeline.map((x) => {
      if (x.snow) return { id: `snow-${x.snow}`, label: SNOW_NAMES[x.snow], icon: 'snowflake', open: true, html: () => snowHtml(x), bg: 'images/v3/s-north-snow.webp', fx: 'snow', sound: 'snow' };
      const known = QQ.isRead(firstOf(x));
      const now = x.line === 'now';
      const stop = { id: `era-${era}`, label: known ? x.title : '？', icon: known ? x.icon : '', html: () => eraHtml(x), bg: known ? `images/v3/s-${now ? 'yunye' : 'songtaoshan'}.webp` : '', fx: now ? 'leaves' : known ? 'snow' : 'mist', sound: now ? 'chimes' : 'wind' };
      era += 1;
      return stop;
    });
    room.insertAdjacentHTML('beforeend', `<section class="station" id="station" aria-live="polite"></section>
      <button type="button" class="orb arrow arrow--l" data-step="-1" aria-label="往前一站">${QQ.pic('M14.5 5.5 8 12l6.5 6.5')}</button>
      <button type="button" class="orb arrow arrow--r" data-step="1" aria-label="往後一站">${QQ.pic('M9.5 5.5 16 12l-6.5 6.5')}</button>
      <nav class="rail" aria-label="每一站">${stops.map((s) => `<a href="#${s.id}"><i>${s.icon ? `<img src="images/icons/${s.icon}.webp" alt="">` : QQ.art('spoiler-lock')}</i><span>${esc(s.label)}</span></a>`).join('')}</nav>`);
    const station = document.getElementById('station');
    const [prev, next] = room.querySelectorAll('.arrow');
    let at = 0;
    function show(i, first) {
      at = i;
      const s = stops[i];
      station.innerHTML = s.html();
      QQ.enhance(station);
      QQ.stage(s.bg, s.fx, s.sound);
      prev.disabled = i === 0;
      next.disabled = i === stops.length - 1;
      room.querySelectorAll('.rail a').forEach((a, k) => {
        if (k === i) { a.setAttribute('aria-current', 'step'); a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: first || QQ.still() ? 'instant' : 'smooth' }); } else a.removeAttribute('aria-current');
      });
      if (!first) station.querySelector('h2').focus({ preventScroll: true });
    }
    const step = (d) => { const i = at + d; if (stops[i]) QQ.goHash(stops[i].id, true); };
    room.querySelectorAll('.arrow').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
    document.addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]') || e.target.matches('input')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    // 手機：左右滑換一站
    let x0 = null;
    station.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    station.addEventListener('touchend', (e) => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0]; const dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1); }, { passive: true });
    let started = false;
    setTimeout(() => QQ.room((id) => { const i = stops.findIndex((s) => s.id === id); show(Math.max(i, 0), !started); started = true; }), 0);
  });
})();
