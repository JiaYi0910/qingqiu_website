// 樂曲：一首一輪月亮。用的是右上角那個播放器（js/player.js），所以離開這一頁也會繼續播。
//   music.html#suxue   打開那一首的歌詞
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;
  const time = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  // 邊聽邊逛的外框裡，播放器在外框那一層
  const player = () => { if (QQ.player) return QQ.player; try { return window.top.QQ.player; } catch (e) { return null; } };
  const PLAY = '<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

  const songHtml = (s) => `<article class="moon" data-song="${esc(s.id)}">
      <button type="button" class="moon__disc" data-play aria-label="播放〈${esc(s.title)}〉"><img src="${esc(s.cover)}" alt="" width="600" height="600"><span>${PLAY}</span></button>
      <div class="moon__body"><h2>〈${esc(s.title)}〉</h2>
        <p><span class="tag">${esc(s.kind)}</span></p>
        <p class="moon__time">0:00 / ${time(s.duration)}</p>
        <input type="range" min="0" max="1000" value="0" aria-label="〈${esc(s.title)}〉播到哪裡">
        <div class="acts">${s.lyrics ? `<a class="slip" href="#${esc(s.id)}">歌詞</a>` : ''}${s.youtube ? `<a class="slip" href="${esc(s.youtube)}" target="_blank" rel="noopener">在 YouTube 聽 ↗</a>` : ''}</div></div>
    </article>`;
  const lyricsHtml = (s) => `<div class="lyrics">${s.lyrics.map((part) => `<section><p class="lyrics__label">${esc(part.label)}</p>${part.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</section>`).join('')}</div>`;

  document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('main');
    const songs = QQ.music.songs;
    room.insertAdjacentHTML('beforeend', `<div class="moons">${songs.map(songHtml).join('')}</div><p class="music-copy">曲子和歌詞的著作權屬於昭昭⋆.˚✮，請勿轉載、重製或拿去做其他影片的配樂。</p>`);
    let seeking = null;
    function tick() {
      const p = player();
      if (!p || document.hidden) return;
      const st = p.state();
      songs.forEach((s) => {
        const el = room.querySelector(`[data-song="${s.id}"]`);
        const mine = st.id === s.id;
        const on = mine && st.playing;
        if (el.classList.contains('is-playing') !== on) {
          el.classList.toggle('is-playing', on);
          el.querySelector('.moon__disc span').innerHTML = on ? PAUSE : PLAY;
          el.querySelector('.moon__disc').setAttribute('aria-label', `${on ? '暫停' : '播放'}〈${s.title}〉`);
        }
        if (seeking === s.id) return;
        const t = mine ? st.t : 0;
        const d = (mine && st.d) || s.duration;
        el.querySelector('.moon__time').textContent = `${time(t)} / ${time(d)}`;
        el.querySelector('input').value = d ? Math.round((t / d) * 1000) : 0;
      });
    }
    room.addEventListener('click', (e) => {
      const b = e.target.closest('[data-play]');
      const p = player();
      if (!b || !p) return;
      const id = b.closest('[data-song]').dataset.song;
      const st = p.state();
      if (st.id === id && st.playing) p.pause(); else p.playSong(id).then(tick, tick);
      tick();
    });
    room.addEventListener('input', (e) => { const el = e.target.closest('[data-song]'); if (el) { seeking = el.dataset.song; const s = songs.find((x) => x.id === seeking); el.querySelector('.moon__time').textContent = `${time((e.target.value / 1000) * s.duration)} / ${time(s.duration)}`; } });
    room.addEventListener('change', (e) => { const el = e.target.closest('[data-song]'); const p = player(); if (el && p) p.seek(el.dataset.song, e.target.value / 1000); seeking = null; tick(); });
    setInterval(tick, 500);
    setTimeout(tick, 0);
    setTimeout(() => QQ.room((id) => {
      const s = songs.find((x) => x.id === id && x.lyrics);
      if (!s) { QQ.closeScroll(); return; }
      QQ.openScroll({ title: `〈${s.title}〉歌詞`, html: lyricsHtml(s), wide: true, onclose: (swap) => { if (!swap && QQ.hashId() === id) { QQ.leaveHash(); room.querySelector(`[href="#${id}"]`).focus({ preventScroll: true }); } } });
    }), 0);
  });
})();
