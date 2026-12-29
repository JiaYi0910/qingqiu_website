// 環境動畫和環境音（每一頁都會載入；js/data/scenes.js 決定每個地方用哪一種）
//   QQ.fx(容器, 'snow mist')   在容器裡放會動的東西；換成別的種類會先清掉舊的
//   QQ.sound.set('rain')       換成這個地方的聲音（環境音開關打開時才會有聲音）
// 動畫只動 transform、translate、opacity，雪和雨是整片一起移動，手機才不會卡；「動畫」關掉時由 css 停住。
// 聲音不是音檔，是用瀏覽器即時合成的（風、雨、水聲、蟲鳴、風鈴），所以不用下載。以後有真的錄音再換。
(function () {
  const QQ = window.QQ;
  const few = window.matchMedia('(max-width: 899px)').matches;

  // ==================== 動畫 ====================
  // 固定的亂數：每次畫出來的位置都一樣，不會一換場景就跳
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const many = (cls, n, m) => Array.from({ length: few ? m : n }, (_, i) =>
    `<i class="${cls}" style="--x:${(rnd(i, 1) * 100).toFixed(1)}%;--y:${(rnd(i, 2) * 100).toFixed(1)}%;--s:${(0.6 + rnd(i, 3) * 0.8).toFixed(2)};--t:${(9 + rnd(i, 4) * 10).toFixed(1)}s;--d:-${(rnd(i, 5) * 19).toFixed(1)}s"></i>`).join('');
  const KINDS = {
    snow: () => '<i class="fx-sheet fx-snow1"></i><i class="fx-sheet fx-snow2"></i>',
    blizzard: () => '<i class="fx-sheet fx-snow1 is-fast"></i><i class="fx-sheet fx-snow2 is-fast"></i>',
    rain: () => '<i class="fx-sheet fx-rain1"></i><i class="fx-sheet fx-rain2"></i>',
    petals: () => many('fx-petal', 14, 8),
    white: () => many('fx-petal is-white', 14, 8),
    red: () => many('fx-petal is-red', 10, 6),
    leaves: () => many('fx-petal is-leaf', 10, 6),
    gold: () => many('fx-petal is-gold', 10, 6),
    fireflies: () => many('fx-fly', 14, 9),
    motes: () => many('fx-mote', 14, 9),
    embers: () => many('fx-ember', 14, 8),
    mist: () => '<i class="fx-mist fx-mist1"></i><i class="fx-mist fx-mist2"></i>',
    ripples: () => many('fx-ripple', 7, 5),
    thunder: () => '<i class="fx-flash"></i>',
  };
  QQ.fx = function (host, kinds) {
    if (!host || host.dataset.fx === (kinds || '')) return;
    host.dataset.fx = kinds || '';
    host.innerHTML = (kinds || '').split(' ').map((k) => (KINDS[k] ? KINDS[k]() : '')).join('');
  };

  // ==================== 聲音 ====================
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let buffers = null;
  let now = null; // 現在的聲音：{ name, out, stops }
  let want = null;
  const isOn = () => QQ.prefs.sound === 'on';

  // 三種底噪：白（雨）、粉（水）、棕（風、海、悶雷），各四秒，頭尾接得起來
  function makeNoise(c) {
    const n = c.sampleRate * 4;
    const out = {};
    ['white', 'pink', 'brown'].forEach((kind) => {
      const b = c.createBuffer(1, n, c.sampleRate);
      const d = b.getChannelData(0);
      let p = 0; let q = 0; let r = 0;
      for (let i = 0; i < n; i += 1) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w * 0.5;
        else if (kind === 'pink') { p = 0.997 * p + w * 0.03; q = 0.96 * q + w * 0.09; r = 0.6 * r + w * 0.25; d[i] = (p + q + r) * 0.9; } else { p = (p + 0.02 * w) / 1.02; d[i] = p * 3.2; }
      }
      const fade = Math.floor(c.sampleRate * 0.25);
      for (let i = 0; i < fade; i += 1) { const k = i / fade; d[i] = d[i] * k + d[n - fade + i] * (1 - k); }
      out[kind] = b;
      b.loopEnd = (n - fade) / c.sampleRate;
    });
    return out;
  }
  // 一層底噪：濾波器決定像什麼，慢慢起伏的 lfo 讓它像活的
  function bed(c, bufs, out, o) {
    const src = c.createBufferSource();
    src.buffer = bufs[o.n];
    src.loop = true;
    src.loopEnd = bufs[o.n].loopEnd;
    const f = c.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.value = o.f;
    f.Q.value = o.q || 0.5;
    const g = c.createGain();
    g.gain.value = o.g;
    src.connect(f).connect(g).connect(out);
    src.start(0, Math.random() * 3);
    const stops = [src];
    [[o.gl, g.gain], [o.fl, f.frequency]].forEach(([l, param]) => {
      if (!l) return;
      const lfo = c.createOscillator();
      const amt = c.createGain();
      lfo.frequency.value = l[0];
      amt.gain.value = l[1];
      lfo.connect(amt).connect(param);
      lfo.start();
      stops.push(lfo);
    });
    return stops;
  }
  // 一聲：風鈴、水滴、蟲鳴
  function ping(c, out, f, g, len, at) {
    const o = c.createOscillator();
    const v = c.createGain();
    o.frequency.value = f;
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(g, at + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(v).connect(out);
    o.start(at);
    o.stop(at + len + 0.05);
  }
  const chime = (c, out, at) => { const f = [1046.5, 1174.7, 1318.5, 1568, 1760][Math.floor(Math.random() * 5)]; ping(c, out, f, 0.05, 3.2, at); ping(c, out, f * 2.76, 0.014, 1.4, at); };
  const cricket = (c, out, at) => { const f = 3900 + Math.random() * 500; for (let i = 0; i < 7; i += 1) ping(c, out, f, 0.012, 0.045, at + i * 0.062); };
  function rumble(c, out, at, bufs) {
    const src = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    src.buffer = bufs.brown;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(190, at);
    f.frequency.linearRampToValueAtTime(60, at + 3.4);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.9, at + 0.18);
    g.gain.linearRampToValueAtTime(0.35, at + 0.9);
    g.gain.exponentialRampToValueAtTime(0.001, at + 3.6);
    src.connect(f).connect(g).connect(out);
    src.start(at, Math.random());
    src.stop(at + 3.7);
  }
  const WIND = { n: 'brown', type: 'bandpass', f: 420, q: 0.5, g: 0.5, gl: [0.09, 0.22], fl: [0.06, 160] };
  const SOFT = { ...WIND, f: 620, g: 0.26, gl: [0.11, 0.12] };
  // beds 一直有的聲音；every 每隔幾秒來一聲
  const PRESETS = {
    breeze: { beds: [SOFT] },
    wind: { beds: [WIND] },
    snow: { beds: [{ ...WIND, f: 300, g: 0.36, gl: [0.07, 0.16] }] },
    blizzard: { beds: [{ ...WIND, f: 520, g: 0.62, gl: [0.13, 0.28], fl: [0.09, 260] }, { n: 'pink', type: 'bandpass', f: 1500, q: 1.2, g: 0.05, gl: [0.17, 0.04] }] },
    rain: { beds: [{ n: 'white', type: 'bandpass', f: 3400, q: 0.35, g: 0.13, gl: [0.05, 0.03] }, { n: 'brown', f: 320, g: 0.22 }], every: [[0.35, 1.4, (c, o, at) => ping(c, o, 900 + Math.random() * 900, 0.018, 0.09, at)]] },
    stream: { beds: [{ n: 'pink', type: 'bandpass', f: 760, q: 0.7, g: 0.24, gl: [0.6, 0.05] }, { n: 'pink', type: 'bandpass', f: 1900, q: 1.1, g: 0.1, gl: [0.9, 0.04], fl: [0.35, 420] }] },
    fall: { beds: [{ n: 'pink', f: 1500, g: 0.26, gl: [0.16, 0.04] }, { n: 'brown', f: 260, g: 0.4 }] },
    lake: { beds: [{ n: 'pink', type: 'bandpass', f: 520, q: 0.8, g: 0.12, gl: [0.24, 0.07] }, { ...SOFT, g: 0.14 }] },
    sea: { beds: [{ n: 'pink', f: 900, g: 0.2, gl: [0.1, 0.16], fl: [0.1, 420] }, { n: 'brown', f: 220, g: 0.36, gl: [0.07, 0.14] }] },
    thunder: { beds: [{ ...WIND, f: 260, g: 0.5 }], every: [[9, 19, rumble]] },
    night: { beds: [{ ...SOFT, g: 0.13 }], every: [[1.1, 3.4, cricket]] },
    chimes: { beds: [{ ...SOFT, g: 0.2 }], every: [[2.2, 6.5, chime]] },
    lanterns: { beds: [{ ...SOFT, f: 380, g: 0.2 }], every: [[5, 12, chime]] },
  };
  // 把一種聲音接到 out 上，回傳要停的東西（tests 也用這個檢查音量）
  function build(c, bufs, name, out) {
    const p = PRESETS[name];
    const stops = p.beds.flatMap((b) => bed(c, bufs, out, b));
    const timers = [];
    (p.every || []).forEach(([a, b, fn]) => {
      let next = c.currentTime + a * (0.5 + Math.random());
      timers.push(() => { if (c.currentTime + 0.4 > next) { fn(c, out, Math.max(next, c.currentTime + 0.02), bufs); next += a + Math.random() * (b - a); } });
    });
    return { stops, tick: () => timers.forEach((t) => t()) };
  }
  let clock = 0;
  function start() {
    if (!AC || !isOn() || !want || (now && now.name === want)) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      buffers = makeNoise(ctx);
    }
    if (ctx.state === 'suspended') ctx.resume();
    fadeOut();
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.6);
    out.connect(master);
    now = { name: want, out, ...build(ctx, buffers, want, out) };
    if (!clock) clock = setInterval(() => { if (now && ctx.state === 'running') now.tick(); duck(); }, 250);
  }
  function fadeOut() {
    if (!now) return;
    const old = now;
    now = null;
    old.out.gain.cancelScheduledValues(ctx.currentTime);
    old.out.gain.setValueAtTime(old.out.gain.value, ctx.currentTime);
    old.out.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
    setTimeout(() => { old.stops.forEach((s) => { try { s.stop(); } catch (e) { /* 已經停了 */ } }); old.out.disconnect(); }, 1200);
  }
  // 音樂在播的時候，環境音放小聲一點
  function duck() {
    let playing = false;
    try { playing = (window.top.QQ.player || QQ.player).isPlaying(); } catch (e) { /* 沒有播放器 */ }
    master.gain.setTargetAtTime(playing ? 0.2 : 0.55, ctx.currentTime, 0.5);
  }
  QQ.sound = {
    set(name) { want = PRESETS[name] ? name : null; if (!want) fadeOut(); else start(); },
    now: () => (now ? now.name : null),
    names: Object.keys(PRESETS),
    build, makeNoise,
  };
  document.addEventListener('qq:sound', () => {
    if (isOn()) start(); else { fadeOut(); if (clock) { clearInterval(clock); clock = 0; } }
  });
  // 瀏覽器規定：讀者碰過頁面以後才能出聲。上一頁開著環境音的話，等第一次點擊才接著放
  ['pointerdown', 'keydown'].forEach((k) => window.addEventListener(k, () => { if (isOn()) { if (!now) start(); else if (ctx && ctx.state === 'suspended') ctx.resume(); } }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (isOn()) ctx.resume(); });

  // 有自己背景的功能頁：<body data-fx="petals mist" data-sound="breeze">
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.body;
    if (b.dataset.page === 'home') return;
    b.insertAdjacentHTML('afterbegin', '<div class="stage" aria-hidden="true"><div class="stage__pics"><div class="stage__pic"></div></div><div class="stage__fx"></div></div>');
    QQ.fx(document.querySelector('.stage__fx'), b.dataset.fx || '');
    if (b.dataset.sound) QQ.sound.set(b.dataset.sound);
  });
  // 換背景（人物、時間軸）：新的圖蓋在舊的上面淡進來；src 不寫就換回這一頁原本的
  QQ.stage = function (src, fx, sound) {
    const box = document.querySelector('.stage__pics');
    if (!box) return;
    const last = box.lastElementChild;
    if ((last.dataset.src || '') !== (src || '')) {
      const pic = document.createElement('div');
      pic.className = 'stage__pic';
      pic.dataset.src = src || '';
      if (src) pic.style.backgroundImage = `url(${src})`;
      box.appendChild(pic);
      setTimeout(() => { while (box.children.length > 1 && box.lastElementChild !== box.firstElementChild) box.firstElementChild.remove(); }, 900);
    }
    QQ.fx(document.querySelector('.stage__fx'), fx || document.body.dataset.fx || '');
    QQ.sound.set(sound || document.body.dataset.sound || null);
  };
  // 一個地方的背景圖：還沒讀到、或圖裡畫到後面劇情的，回傳空的（改用這一頁原本的雲海）
  QQ.sceneSrc = function (id) {
    const p = QQ.place(id);
    const sc = QQ.scene(id);
    return p && (QQ.scenes || {})[id] && QQ.isRead(QQ.placeFirst(id)) && QQ.isRead((p.art && p.art.spoiler) || 0) ? `images/v3/s-${sc.bg || id}.webp` : '';
  };
})();
