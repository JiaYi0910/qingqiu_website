// 章節頁
(function () {
  const QQ = window.QQ;

  // 已讀、剛好讀到這裡、還沒讀
  function stateOf(ch) {
    if (QQ.progress !== null && QQ.progress === ch.no) return ['here', '讀到這裡'];
    return QQ.progress !== null && QQ.isRead(ch.no) ? ['read', '讀過'] : ['later', QQ.isRead(ch.no) ? '' : '還沒讀'];
  }
  const kadoHref = (ch) => `https://www.kadokado.com.tw/chapter/${encodeURIComponent(ch.kado)}`;

  function chapterHtml(ch) {
    const todo = !ch.written;
    const [state, word] = stateOf(ch);
    let html = `<li class="ch ch--${ch.line} is-${state}${todo ? ' is-todo' : ''}" id="ch-${ch.no}" data-line="${ch.line}">`;
    html += `<div class="ch__no">${QQ.chapterLabel(ch.no)}${word ? `<small>${word}</small>` : ''}</div><div class="ch__body">`;
    html += `<h3 class="ch__title">〈${QQ.esc(ch.title)}〉${QQ.lineTag(ch.line)}${todo ? `<span class="tag">${QQ.icon('nuomi_sleepy')}還沒寫</span>` : ''}</h3>`;
    let detail = '<div class="ch__detail">';
    if (ch.image) {
      detail += `<img class="ch__pic" src="${QQ.esc(ch.image.src)}" data-full="${QQ.esc(ch.image.src)}" data-caption="${QQ.esc(ch.image.caption)}" alt="${QQ.esc(ch.image.caption)}" loading="lazy">`;
    }
    detail += `<div><p>${QQ.esc(ch.summary)}</p>`;
    const placeIds = [...new Set((ch.places || []).map((p) => p.id))];
    if (placeIds.length) detail += `<div class="chips">${placeIds.map(QQ.placeChip).join('')}</div>`;
    // 首頁地圖上只亮這一章的地方，照出現的順序標號碼
    if (!todo && placeIds.length) detail += `<a class="btn btn--ghost btn--small" href="index.html?ch=${ch.no}">在地圖上看</a>`;
    // 已經在 KadoKado 上架的章節：去讀這一章（不算劇透，還沒讀到的章節也放在鎖外面）
    const kado = ch.kado ? `<a class="btn btn--ghost btn--small" href="${kadoHref(ch)}" target="_blank" rel="noopener">去 KadoKado 讀這一章 ↗</a>` : '';
    if (QQ.isRead(ch.no)) detail += kado;
    detail += '</div></div>';
    // 還沒讀到的章節：章名留著，重點和地點先藏起來
    html += QQ.guard(ch.no, detail, 'block', todo ? '還沒寫的章節大綱' : '你還沒讀到這一章');
    if (!QQ.isRead(ch.no)) html += kado;
    return `${html}</div></li>`;
  }

  // 最上面：目前讀到哪裡、上一章、下一章。只是帶路，不會自己改「讀到第幾章」
  function readingHtml() {
    const list = QQ.chapters.filter((ch) => ch.written);
    const p = QQ.progress;
    const at = p === null ? -1 : p >= QQ.ALL ? list.length - 1 : list.findIndex((ch) => ch.no === p);
    const cur = list[at];
    const next = list[at + 1];
    const now = p === null ? '還沒選讀到哪裡' : p >= QQ.ALL ? '現在全部顯示，沒有藏任何內容' : `${QQ.chapterLabel(p)}${cur ? `<span>〈${QQ.esc(cur.title)}〉</span>` : ''}`;
    let html = `<div class="reading__now">${QQ.art('bookmark')}<p><small>目前讀到</small><strong>${now}</strong></p><button type="button" class="btn btn--ghost btn--small" data-open-progress>調整</button></div><div class="reading__go">`;
    const prev = p !== null && p < QQ.ALL ? list[at - 1] : null;
    if (prev) html += `<a class="btn btn--ghost btn--small" href="#ch-${prev.no}">上一章</a>`;
    if (cur && p < QQ.ALL) html += `<a class="btn btn--ghost btn--small" href="#ch-${cur.no}">回到${QQ.chapterLabel(cur.no)}</a>`;
    if (next) html += `<a class="btn btn--ghost btn--small" href="#ch-${next.no}">${p === null ? `從${QQ.chapterLabel(next.no)}開始` : '下一章'}</a>${next.kado ? `<a class="btn btn--small" href="${kadoHref(next)}" target="_blank" rel="noopener">${p === null ? '開始閱讀' : '繼續閱讀'}${QQ.chapterLabel(next.no)} ↗</a>` : ''}`;
    return `${html}</div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const box = document.getElementById('volumes');
    box.innerHTML = QQ.volumes.map((v) => {
      const list = QQ.chapters.filter((ch) => ch.vol === v.id);
      return `<section class="volume" id="vol-${v.id}"><div class="volume__head"><h2>${QQ.esc(v.name)}</h2>
        <span>${QQ.esc(v.tone || '')}</span></div>
        <ol class="ch-list">${list.map(chapterHtml).join('')}</ol></section>`;
    }).join('');

    document.getElementById('reading').innerHTML = readingHtml();
    document.getElementById('toc').innerHTML = QQ.tocHtml(QQ.volumes.map((v) => ({ id: `vol-${v.id}`, label: v.name })), '各卷');

    const buttons = document.querySelectorAll('.filters button');
    buttons.forEach((b) => b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const want = b.dataset.line;
      box.querySelectorAll('.ch').forEach((li) => {
        const line = li.dataset.line;
        li.hidden = want !== 'all' && line !== want && line !== 'both';
      });
      // 整卷都沒有符合的章節（例如選過去線時的序章），連卷名一起藏起來
      box.querySelectorAll('.volume').forEach((sec) => {
        sec.hidden = !sec.querySelector('.ch:not([hidden])');
      });
    }));

    // 要去的那一章剛好被篩掉了：先全部放出來
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const t = a && document.getElementById(a.getAttribute('href').slice(1));
      if (t && t.closest('[hidden]')) buttons[0].click();
    }, true);
    QQ.openHash();
  });
})();
