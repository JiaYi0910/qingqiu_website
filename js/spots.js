// 一個地方有哪些東西可以看：場景（js/scene.js）、師門圖和探索手帳都用這一份
// 文字全部來自 places.js、items.js，這裡只整理成一段一段，不另外寫故事；還沒讀到的交給 QQ.guard。
(function () {
  const QQ = window.QQ;
  const { esc } = QQ;

  const chips = (list) => (list.length ? `<p class="talk__chs"><span>寫在</span>${list.map((no) => `<a href="${QQ.chapterHref(no)}">${QQ.chapterLabel(no)}</a>`).join('')}</p>` : '');
  QQ.spotPages = function (s) {
    const more = s.more || [];
    const level = QQ.maxCh(s.ch);
    const chs = QQ.isRead(level) ? [...new Set([...(s.ch || []), ...more.filter((m) => QQ.isRead(m.level)).map((m) => m.level)])].sort((a, b) => a - b) : [];
    const pages = [QQ.guard(level, `<p>${esc(s.text)}</p>`), ...more.map((m) => QQ.guard(m.level, `<p>${esc(m.text)}</p>`))];
    pages[pages.length - 1] += chips(chs);
    return pages;
  };
  const paraPage = (t) => (typeof t === 'string' ? `<p>${esc(t)}</p>` : QQ.guard(t.level, `<p>${esc(t.text)}</p>`));
  QQ.itemsAt = (p) => (QQ.items || []).filter((it) => (it.places || []).includes(p.id) && QQ.isRead(QQ.itemFirst(it)));
  QQ.peopleAt = (p) => (p.characters || []).filter((id) => QQ.isRead(QQ.charFirst(id)));
  // 站在場景裡的人：讀到那一章才有（還沒讀到的，連圖都不會載）；糯米化形以前就是左下角那隻小狐狸。until：讀到那一章以後就不在這裡了
  QQ.standingAt = (p) => (QQ.scene(p.id).people || []).filter((s) => {
    const c = QQ.character(s.c);
    return c && QQ.standing[s.img || s.c] && !(s.until && QQ.isRead(s.until)) && [s.level, QQ.charFirst(s.c), c.portraitBefore ? c.portraitBefore.level : 0].every((n) => QQ.isRead(n || 0));
  });

  // 這個地方所有可以看的東西；探索手帳也用這個算「看過幾個」
  QQ.sceneObjects = function (p) {
    const sc = QQ.scene(p.id);
    const out = [];
    const used = { s: new Set(), b: new Set(), q: new Set() };
    const add = {
      s(i, at) { const s = p.spots[i]; const level = QQ.maxCh(s.ch); out.push({ key: `s${i}`, at, name: s.name, label: s.name, level, pages: () => QQ.spotPages(s) }); },
      b(i, at, label) { const t = p.body[i]; const level = typeof t === 'string' ? 0 : t.level; out.push({ key: `b${i}`, at, name: label, label: QQ.isRead(level) ? label : '？', level, pages: () => [paraPage(t)] }); },
      q(i, at) { const q = p.quotes[i]; out.push({ key: `q${i}`, at, name: '一句話', label: QQ.isRead(q.ch) ? '一句話' : '？', level: q.ch, cls: 'is-quote', pages: () => [QQ.quoteHtml(q)] }); },
    };
    let sign = sc.sign || null;
    (sc.objs || []).forEach((o) => {
      if (o.sign) sign = o.at;
      if (o.to) out.push({ key: '', at: o.at, name: o.label, label: o.label, level: 0, to: o.to });
      ['s', 'b', 'q'].forEach((k) => {
        if (o[k] == null || !((k === 's' ? p.spots : k === 'b' ? p.body : p.quotes) || [])[o[k]]) return;
        used[k].add(o[k]);
        add[k](o[k], o.at, o.label);
      });
    });
    // 沒有排到位置的：小地方自己找空位（初雪坡裡面的小地方在師門圖上，不放在這裡）；介紹的段落放在木牌裡
    const inside = (sc.objs || []).some((o) => o.to === 'shimen');
    if (!inside) (p.spots || []).forEach((s, i) => { if (!used.s.has(i)) add.s(i, null); });
    (p.quotes || []).forEach((q, i) => { if (!used.q.has(i)) add.q(i, null); });
    const v = QQ.placeView(p);
    const rest = (p.body || []).filter((_, i) => !used.b.has(i));
    out.unshift({
      key: 'sign', at: sign, name: p.name, label: p.name, level: 0, cls: 'is-sign',
      pages: () => [`<p>${esc(v.tagline)}</p>${v.where ? `<p class="muted">${esc(v.where)}</p>` : ''}${p.mapNote ? `<p class="muted">${esc(p.mapNote)}</p>` : ''}${p.kind === 'map' ? '<p class="muted">這是地圖上的地名，小說裡沒有寫到。</p>' : ''}`, ...rest.map(paraPage)],
    });
    QQ.itemsAt(p).slice(0, Math.max(0, 11 - out.length)).forEach((it) => {
      out.push({
        key: `i-${it.id}`, at: (sc.items || {})[it.id] || null, name: it.name, label: it.name, level: 0, cls: 'is-item', icon: QQ.itemPic(it),
        pages: () => [`${QQ.guard(QQ.itemLast(it), `<p>${esc(it.text)}</p>`)}<p><a href="items.html#${it.id}">去多寶格裡看${esc(it.name)}</a></p>`],
      });
    });
    // 自動找空位：離其他東西最遠的地方
    const taken = out.filter((o) => o.at).map((o) => o.at);
    out.filter((o) => !o.at).forEach((o) => {
      let best = null;
      let far = -1;
      for (let y = 46; y <= 76; y += 6) {
        for (let x = 14; x <= 86; x += 4) {
          const d = Math.min(99, ...taken.map((t) => Math.hypot((t[0] - x) * 1.1, (t[1] - y) * 1.5))) - Math.abs(x - 50) * 0.08;
          if (d > far) { far = d; best = [x, y]; }
        }
      }
      o.at = best;
      taken.push(best);
    });
    return out;
  };
  // 看過幾個、一共幾個（還沒讀到的不算在裡面，手帳才不會看起來永遠缺一塊）
  QQ.sceneCount = function (p) {
    const inside = QQ.scene(p.id).objs || [];
    const keys = QQ.sceneObjects(p).filter((o) => o.key && QQ.isRead(o.level)).map((o) => o.key);
    if (inside.some((o) => o.to === 'shimen')) (p.spots || []).forEach((s, i) => { if (!keys.includes(`s${i}`) && QQ.isRead(QQ.maxCh(s.ch))) keys.push(`s${i}`); });
    const seen = QQ.seenAt(p.id);
    return { seen: keys.filter((k) => seen.includes(k)).length, all: keys.length };
  };
})();
