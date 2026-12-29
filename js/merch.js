// 周邊設計：星燈巷夜市的一個攤子，架上擺的是設計圖（沒有生產、也沒有販售，不寫價錢）
//   merch.html?char=moling   先只看那個角色的
(function () {
  const QQ = window.QQ;

  function cardHtml(m) {
    const c = QQ.character(m.char);
    const t = QQ.merchTypes.find((x) => x.id === m.type);
    const name = `${c.name}・${t.name}`;
    const img = `<img src="${QQ.esc(m.src)}" data-full="${QQ.esc(m.src)}" data-caption="${QQ.esc(name)}（設計圖）" alt="${QQ.esc(name)}" loading="lazy">`;
    return `<figure class="good" data-char="${m.char}" data-type="${m.type}">
      ${QQ.guard(m.spoiler || 0, img, 'fig', `${c.name}化形以後的樣子（${QQ.chapterLabel(m.spoiler || 0)}）`)}
      <figcaption>${QQ.avatarHtml(c, 'sm')}<span>${QQ.esc(c.name)}</span><span>${QQ.esc(t.name)}</span></figcaption>
      ${wantBtn(`${m.char}-${m.type}`, name)}
    </figure>`;
  }

  // 「想要這個」：記在 GoatCounter（事件 want-角色-種類），同一台裝置只算一次；不記錄是誰按的
  const WANT_KEY = 'qq-want';
  let wanted = {};
  try { wanted = JSON.parse(localStorage.getItem(WANT_KEY) || '{}'); } catch (e) { wanted = {}; }
  function wantBtn(id, name) {
    const done = !!wanted[id];
    return `<button type="button" class="want-btn${done ? ' is-done' : ''}" data-want="${QQ.esc(id)}" data-name="${QQ.esc(name)}"${done ? ' disabled' : ''}>
      ${QQ.icon(done ? 'nuomi_love' : 'hearts')}<span>${done ? '你說想要了，謝謝！' : '想要這個'}</span></button>`;
  }
  function onWant(btn) {
    const id = btn.dataset.want;
    if (wanted[id]) return;
    wanted[id] = Date.now();
    try { localStorage.setItem(WANT_KEY, JSON.stringify(wanted)); } catch (e) { /* 存不了就算了 */ }
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({ path: `want-${id}`, title: `想要：${btn.dataset.name}`, event: true });
    }
    btn.outerHTML = wantBtn(id, btn.dataset.name);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const chars = ['zhaozhao', 'moling', 'nuomi'].map(QQ.character);
    const H = QQ.merch.hero;
    room.insertAdjacentHTML('beforeend', `<section class="stall"><div class="stall__roof" aria-hidden="true"></div><div class="stall__body" tabindex="0" role="group" aria-label="周邊設計圖">
        <div class="stall__note"><p>這些是<strong>周邊的設計圖</strong>，目前還沒有生產，也沒有販售。喜歡哪一款，就按它下面的「想要這個」（只會記下那一款被想要了幾次，不會記錄是誰按的）。</p><a class="slip" href="https://discord.gg/Cu5AFdTFCa" target="_blank" rel="noopener">來 Discord 聊周邊 ↗</a></div>
        <div class="chips" id="merch-type" role="group" aria-label="種類"><button type="button" class="slip" data-type="all" aria-pressed="true">每一種</button>${QQ.merchTypes.map((t) => `<button type="button" class="slip" data-type="${t.id}" aria-pressed="false">${QQ.icon(t.icon)}${QQ.esc(t.name)}</button>`).join('')}</div>
        <div class="goods" id="merch-grid"><figure class="good is-wide" data-char="all" data-type="plush"><img src="${QQ.esc(H.src)}" data-full="${QQ.esc(H.src)}" data-caption="${QQ.esc(H.caption)}（設計圖）" alt="${QQ.esc(H.caption)}"><figcaption>${QQ.esc(H.caption)}</figcaption>${wantBtn('trio-plush', '三隻一組・娃娃吊飾')}</figure>${QQ.merch.items.map(cardHtml).join('')}</div>
        <p class="muted">設計圖的著作權屬於作者昭昭⋆.˚✮，請勿自行製作或販售。</p>
      </div></section>
      <div class="dock" id="merch-char" role="group" aria-label="角色"><button type="button" class="slip" data-char="all" aria-pressed="true">全部</button>${chars.map((c) => `<button type="button" class="slip" data-char="${c.id}" aria-pressed="false">${QQ.avatarHtml(c, 'sm')}${QQ.esc(c.name)}</button>`).join('')}</div>`);
    const grid = document.getElementById('merch-grid');
    grid.addEventListener('click', (e) => { const b = e.target.closest('.want-btn'); if (b) onWant(b); });

    const want = { char: 'all', type: 'all' };
    ['char', 'type'].forEach((k) => {
      const box = document.getElementById(`merch-${k}`);
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        want[k] = b.dataset[k];
        box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        grid.querySelectorAll('.good').forEach((el) => {
          el.hidden = (want.char !== 'all' && el.dataset.char !== 'all' && el.dataset.char !== want.char) || (want.type !== 'all' && el.dataset.type !== want.type);
        });
        room.querySelector('.stall__body').scrollTop = 0;
      });
    });
    // 從人物點進來（merch.html?char=moling）：先只看那個角色
    const pre = QQ.param('char');
    const b = pre && document.querySelector(`#merch-char [data-char="${CSS.escape(pre)}"]`);
    if (b) b.click();
    QQ.enhance(room);
  });
})();
