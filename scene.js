// 斜め上から見た、ボクセル（立体ドット）のお店。カードを置くと、お客さんと店員さんが動く。
(function () {
  'use strict';

  /* ---------- アイソメ描画 ---------- */
  var W = 30, H = 15, ZH = 24, CX = 250, CY = 118, VBW = 500, VBH = 400;
  function P(x, y, z) { return [CX + (x - y) * W, CY + (x + y) * H - z * ZH]; }
  function pt(a) { return a[0].toFixed(1) + ',' + a[1].toFixed(1); }
  function poly(pts, fill, extra) {
    return '<polygon points="' + pts.map(pt).join(' ') + '" fill="' + fill + '" stroke="' + fill + '" stroke-width=".8" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mixc(h, t, a) {
    var c = rgb(h); return 'rgb(' + c.map(function (v, i) { return Math.round(v + (t[i] - v) * a); }).join(',') + ')';
  }
  function shade(base) { return { top: mixc(base, [255, 255, 255], 0.28), left: base, right: mixc(base, [40, 20, 70], 0.14) }; }
  function box(x, y, z, w, d, h, base) {
    var s = shade(base);
    return poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], s.left) +
      poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], s.right) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], s.top);
  }
  function quadZ(z, x0, x1, y0, y1, fill, ex) { return poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], fill, ex); }
  function quadY(y, x0, x1, z0, z1, fill) { return poly([P(x0, y, z1), P(x1, y, z1), P(x1, y, z0), P(x0, y, z0)], fill); }
  function quadX(x, y0, y1, z0, z1, fill) { return poly([P(x, y0, z1), P(x, y1, z1), P(x, y1, z0), P(x, y0, z0)], fill); }

  var PALS = {
    ticket:  { floorA: '#ffeec9', floorB: '#ffe3a8', wall: '#fff6e0', band: '#f2a24b', slabA: '#ffd9a0', slabB: '#f2a24b', item: '#ffd23f', rug: '#f4b266', wood: '#c98a4b' },
    cart:    { floorA: '#e6f4de', floorB: '#d3ebc8', wall: '#f4faee', band: '#5aa56a', slabA: '#b9dba9', slabB: '#6fae78', item: '#c68642', rug: '#9ccc8f', wood: '#b27c45' },
    booking: { floorA: '#ffe9f0', floorB: '#ffd6e4', wall: '#fff3f7', band: '#e87ea1', slabA: '#ffc2d6', slabB: '#e87ea1', item: '#ffffff', rug: '#f7a8c2', wood: '#c98a6b' }
  };

  var N = 8;
  // お客さんの立ち位置（x, y）
  var POS = { door: [4, 7.7], kiosk: [2.3, 3.0], kiosk2: [2.3, 4.4], counter: [3.6, 5.6], counter2: [5.0, 5.6], out: [4, 7.7] };
  var ANC = { kiosk: [2.3, 3.7, 2.4], clerk: [4.5, 2.6, 2.9], shelf: [6.5, 1.0, 3.5], ledger: [7.0, 2.9, 2.2] };
  var PKT = { kiosk: [1.8, 3.2, 1.7], clerk: [4.5, 2.6, 1.9], shelf: [6.5, 1.0, 1.9], ledger: [7.0, 2.9, 1.5] };
  var PATCH = { kiosk: [0.3, 1.9, 3.0, 4.9], clerk: [3.0, 2.2, 6.0, 4.9], shelf: [5.0, 0.1, 7.9, 3.8] };

  function el(cls, html) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pc(x, y, z) { var p = P(x, y, z); return 'left:' + (p[0] / VBW * 100).toFixed(2) + '%;top:' + (p[1] / VBH * 100).toFixed(2) + '%'; }

  function person(x, y, c, face, k) {
    k = k || 1.25;
    function o(v) { return v * k; }
    var s = '<ellipse cx="' + P(x, y, 0)[0].toFixed(1) + '" cy="' + (P(x, y, 0)[1] + 1).toFixed(1) + '" rx="' + (11 * k).toFixed(1) + '" ry="' + (5 * k).toFixed(1) + '" fill="rgba(0,0,0,.16)"/>';
    s += box(x - o(.2), y - o(.1), 0, o(.16), o(.2), o(.55), c.pp) + box(x + o(.04), y - o(.1), 0, o(.16), o(.2), o(.55), c.pp);
    s += box(x - o(.25), y - o(.16), o(.55), o(.5), o(.32), o(.7), c.cc);
    s += box(x - o(.2), y - o(.14), o(1.25), o(.4), o(.28), o(.38), '#f2c9a0');
    s += box(x - o(.22), y - o(.16), o(1.5), o(.44), o(.32), o(.16), c.hh);
    if (face) s += quadY(y + o(.14), x - o(.12), x - o(.05), o(1.38), o(1.46), '#1b1410') + quadY(y + o(.14), x + o(.05), x + o(.12), o(1.38), o(1.46), '#1b1410');
    else s += quadY(y + o(.14), x - o(.2), x + o(.2), o(1.25), o(1.5), c.hh);
    return s;
  }

  function buildStatic(pal, item) {
    var a = '', b = '', c = '';
    // 影と島
    a += poly([P(0.6, 0.6, -1.2), P(N + 0.9, 0.6, -1.2), P(N + 0.9, N + 0.9, -1.2), P(0.6, N + 0.9, -1.2)], 'rgba(40,20,60,.14)');
    a += box(0, 0, -0.5, N, N, 0.5, pal.slabA) + box(0, 0, -1.0, N, N, 0.5, pal.slabB);
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++)
      a += quadZ(0, i, i + 1, j, j + 1, (i + j) % 2 ? pal.floorA : pal.floorB);
    // ラグと入口のマット
    a += quadZ(0.02, 2.9, 6.2, 5.0, 6.2, pal.rug);
    a += quadZ(0.02, 3.3, 4.7, 7.1, 8, pal.band);
    // 壁
    b += box(-0.3, -0.3, 0, N + 0.3, 0.3, 4.2, pal.wall) + box(-0.3, 0, 0, 0.3, N, 4.2, pal.wall);
    b += quadY(0, 0, N, 0, 0.6, pal.band) + quadX(0, 0, N, 0, 0.6, pal.band);
    // 看板（壁Aの上）
    b += quadY(0, 1.1, 5.0, 3.1, 3.95, '#7a4b22') + quadY(0, 1.2, 4.9, 3.18, 3.87, '#9b6a35');
    // 窓（壁Bの上）
    b += quadX(0, 5.0, 7.0, 2.2, 3.7, '#ffffff') + quadX(0, 5.12, 6.88, 2.32, 3.58, '#bfe9ff') + quadX(0, 5.97, 6.03, 2.32, 3.58, '#ffffff');
    // 券売機（壁Bに沿って）
    b += box(0.4, 2.0, 0, 1.1, 2.4, 2.9, '#6f86b8');
    b += quadX(1.5, 2.15, 4.25, 1.55, 2.75, '#17223b') + quadX(1.5, 2.25, 4.15, 1.65, 2.65, '#243a66');
    b += quadX(1.5, 2.3, 4.1, 0.9, 1.3, '#cfd9ef') + quadX(1.5, 2.45, 2.9, 0.3, 0.7, '#ffd23f') + quadX(1.5, 3.1, 3.55, 0.3, 0.7, '#cfd9ef') + quadX(1.5, 3.7, 4.1, 0.3, 0.7, '#cfd9ef');
    // 棚の枠（壁A）
    b += box(5.1, 0.12, 0, 2.7, 0.14, 3.2, '#a9794a');
    b += box(5.1, 0.12, 0, 0.14, 0.9, 3.2, '#c98a4b') + box(7.66, 0.12, 0, 0.14, 0.9, 3.2, '#c98a4b');
    for (var lv = 0; lv < 4; lv++) b += box(5.1, 0.12, lv * 1.0, 2.7, 0.9, 0.12, '#d9a066');
    // 机と帳簿
    c += box(6.3, 2.1, 0, 1.5, 1.5, 1.05, pal.wood);
    c += box(6.5, 2.3, 1.05, 1.1, 1.1, 0.1, '#fffaf0') + quadZ(1.17, 6.55, 7.05, 2.35, 3.3, '#f4ecd0') + quadZ(1.17, 7.05, 7.55, 2.35, 3.3, '#fffdf6');
    // 店員さんとカウンター
    var g = person(4.5, 2.6, { hh: '#ffffff', cc: '#2fae6a', pp: '#2b3a5c' }, true, 1.3);
    g += box(3.0, 3.5, 0, 3.0, 1.1, 1.0, pal.wood) + box(2.9, 3.4, 1.0, 3.2, 1.3, 0.14, '#fff2d8');
    g += box(5.3, 3.75, 1.14, 0.5, 0.4, 0.35, '#cfd6e6');
    // 観葉植物
    c += box(7.0, 5.6, 0, 0.6, 0.6, 0.55, '#d9805a') + box(7.1, 5.7, 0.55, 0.4, 0.4, 0.5, '#4caf6a') + box(6.95, 5.65, 0.9, 0.7, 0.5, 0.4, '#5fc47c');
    return { a: a, b: b, c: c, g: g };
  }

  function Scene(app) {
    var T = window.SCENES[app.id];
    this.T = T; this.pal = PALS[app.id]; this.token = 0; this.stock = T.stock0; this.ledger = [];
    this.people = { A: { key: 'door', x: 4, y: 7.7, a: 0 }, B: { key: 'none', x: 4, y: 7.7, a: 0 } };
    this.cols = { A: { hh: '#4a2c1a', cc: '#3a74e0', pp: '#2b3a5c' }, B: { hh: '#e0a040', cc: '#d6442c', pp: '#3b3b46' } };
    var st = buildStatic(this.pal, T.item);
    this.group = st.g;
    var root = el('scene');
    var patches = '';
    ['kiosk', 'clerk', 'shelf'].forEach(function (z) {
      var r = PATCH[z];
      patches += '<g class="patch" data-hl="' + z + '">' + quadZ(0.03, r[0], r[2], r[1], r[3], 'rgba(255,210,63,.4)', ' stroke="#e8590c" stroke-width="3" stroke-dasharray="7 5"') + '</g>';
    });
    root.innerHTML =
      '<div class="store"><svg class="iso" viewBox="0 0 ' + VBW + ' ' + VBH + '" shape-rendering="geometricPrecision" aria-hidden="true">' +
      '<g>' + st.a + '</g><g class="hls">' + patches + '</g><g>' + st.b + '</g><g class="items"></g><g>' + st.c + '</g><g class="ppl"></g></svg>' +
      '<div class="ov">' +
      '<div class="signtxt" style="' + pc(3.05, 0, 3.55) + '">' + T.sign + '</div>' +
      '<span class="tag t-screen" style="' + pc(0.3, 1.5, 3.6) + '">画面<small>お客さんが触る</small></span>' +
      '<span class="tag t-proc" style="' + pc(4.5, 2.6, 3.25) + '">処理<small>裏で働く店員さん</small></span>' +
      '<span class="tag t-data" style="' + pc(7.0, 0.2, 4.0) + '">データ<small>しまっておく所</small></span>' +
      '<div class="kscr px" style="' + pc(1.6, 4.7, 3.2) + '"></div>' +
      '<div class="plate" style="' + pc(6.45, 1.2, 0.2) + '"></div>' +
      '<div class="book px" style="' + pc(7.05, 3.4, 1.05) + '"><b>' + T.ledgerTitle + '</b><div class="lines"></div></div>' +
      '<div class="bubs"></div><div class="packet"></div><div class="banner"></div></div></div>';
    var capRoot = el('capbox', '<div class="cap px"><p></p></div><button class="link replay" type="button" data-act="replay">もう一度見る</button>');
    this.el = root; this.capEl = capRoot;
    this.$ = function (s) { return root.querySelector(s) || capRoot.querySelector(s); };
    this.bubs = {};
    this.apply({ A: 'door', B: 'none', screen: ['', '', ''], stock: T.stock0, ledger: [], hl: [], cap: '' }, true);
  }

  Scene.prototype.snd = function (n) { if (!this.silent && window.Sfx) window.Sfx.play(n); };
  Scene.prototype.cancel = function () { this.token++; };

  Scene.prototype.drawPeople = function () {
    var self = this, items = [{ key: 6.4, html: this.group }];
    ['A', 'B'].forEach(function (k) {
      var p = self.people[k];
      if (p.key === 'none' || p.a <= 0.01) return;
      items.push({ key: p.x + p.y, html: '<g opacity="' + p.a.toFixed(2) + '">' + person(p.x, p.y, self.cols[k], false, 1.3) + '</g>' });
    });
    items.sort(function (a, b) { return a.key - b.key; });
    this.$('.ppl').innerHTML = items.map(function (e) { return e.html; }).join('');
  };
  Scene.prototype.setPos = function (who, key) {
    var p = this.people[who];
    p.key = key;
    if (key === 'none') { this.drawPeople(); return; }
    var t = POS[key]; p.x = t[0]; p.y = t[1]; p.a = (key === 'door' || key === 'out') ? 0 : 1;
    this.drawPeople();
  };

  Scene.prototype.walk = function (who, key, tk) {
    var self = this, p = this.people[who], from = [p.x, p.y], to = POS[key];
    var viaX = p.key === 'door';
    var legs = viaX ? [[to[0], from[1]], to] : [[from[0], to[1]], to];
    var pts = [from].concat(legs), lens = [], total = 0;
    for (var i = 1; i < pts.length; i++) { var l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
    var dur = Math.max(300, total / 2.6 * 1000), t0 = performance.now();
    p.key = key; p.a = 1;
    return new Promise(function (resolve) {
      function frame(now) {
        if (tk !== self.token) { resolve(); return; }
        var u = Math.min(1, (now - t0) / dur), d = u * total, k = 0;
        while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
        var f = lens[k] ? Math.min(1, d / lens[k]) : 1, a = pts[k], b = pts[k + 1];
        p.x = a[0] + (b[0] - a[0]) * f; p.y = a[1] + (b[1] - a[1]) * f;
        if (key === 'out') p.a = u > 0.85 ? Math.max(0, 1 - (u - 0.85) / 0.15) : 1;
        self.drawPeople();
        if (u < 1) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
  };

  Scene.prototype.setStock = function (n) {
    this.stock = n;
    var s = '', cols = 4, T = this.T;
    for (var lv = 0; lv < 3; lv++) for (var i = 0; i < cols; i++) {
      var idx = lv * cols + i; if (idx >= n) continue;
      var x = 5.3 + i * 0.6, z = lv + 0.12;
      if (T.item === 'slot') s += box(x, 0.4, z, 0.5, 0.4, 0.5, '#ffffff') + quadY(0.8, x + 0.05, x + 0.45, z + 0.3, z + 0.45, '#e87ea1');
      else if (T.item === 'box') s += box(x, 0.35, z, 0.5, 0.5, 0.5, '#c68642') + quadZ(z + 0.5, x + 0.2, x + 0.3, 0.35, 0.85, '#f0d8a8');
      else s += box(x, 0.4, z, 0.5, 0.35, 0.4, '#ffd23f') + quadY(0.75, x + 0.08, x + 0.42, z + 0.12, z + 0.2, '#e8a800');
    }
    this.$('.items').innerHTML = s;
    var P2 = T.plate; this.$('.plate').textContent = P2[0] + n + P2[1];
  };
  Scene.prototype.setLedger = function (arr) {
    this.ledger = arr.slice();
    this.$('.lines').innerHTML = arr.length ? arr.map(function (t) { return '<p>' + t + '</p>'; }).join('') : '<p class="none">まだ なし</p>';
  };
  Scene.prototype.setScreen = function (lines) {
    this.$('.kscr').innerHTML = lines.map(function (t, i) { return '<p class="' + (i === 0 ? 'ttl' : '') + '">' + (t || '&nbsp;') + '</p>'; }).join('');
  };
  Scene.prototype.setHl = function (zones) {
    var self = this;
    ['kiosk', 'clerk', 'shelf'].forEach(function (z) { self.$('.patch[data-hl="' + z + '"]').style.display = zones.indexOf(z) >= 0 ? 'block' : 'none'; });
  };
  Scene.prototype.setCap = function (t) { this.$('.cap p').textContent = t; };
  Scene.prototype.clearBubs = function () { this.$('.bubs').innerHTML = ''; this.bubs = {}; this.$('.banner').className = 'banner'; this.$('.packet').className = 'packet'; };

  Scene.prototype.apply = function (o, instant) {
    this.clearBubs();
    var st = this.$('.store');
    this.setPos('A', o.A || 'none'); this.setPos('B', o.B || 'none');
    this.setScreen(o.screen || ['', '', '']); this.setStock(o.stock); this.setLedger(o.ledger || []);
    this.setHl(o.hl || []); this.setCap(o.cap || '');
  };

  Scene.prototype.bubble = function (who, text) {
    var box = this.$('.bubs'), b = this.bubs[who], pos;
    if (who === 'custA' || who === 'custB') { var p = this.people[who.slice(4)]; pos = pc(p.x, p.y, 2.0); }
    else { var a = ANC[who]; pos = pc(a[0], a[1], a[2]); }
    if (!b) { b = el('bubble px'); box.appendChild(b); this.bubs[who] = b; }
    b.style.cssText = pos; b.textContent = text;
  };

  Scene.prototype.run = async function (list) {
    var tk = ++this.token, self = this;
    for (var i = 0; i < list.length; i++) {
      if (tk !== this.token) return;
      var c = list[i], ms = 600;
      if (c.go) {
        var jobs = [self.walk(c.go, c.to, tk)];
        if (c.B) jobs.push(self.walk('B', c.B, tk));
        await Promise.all(jobs); ms = 150;
      }
      else if (c.press) { self.snd('press'); var kp = self.$('.kscr'); kp.classList.add('press'); setTimeout(function () { kp.classList.remove('press'); }, 450); ms = 700; }
      else if (c.screen) { self.setScreen(c.screen); ms = 500; }
      else if (c.bub) { self.snd('blip'); self.bubble(c.bub, c.t); ms = 1000; }
      else if (c.send) {
        self.snd('send'); var pk = self.$('.packet'), a = PKT[c.send[0]], b = PKT[c.send[1]];
        pk.textContent = c.t; pk.className = 'packet nomove'; pk.style.cssText = pc(a[0], a[1], a[2]);
        void pk.offsetWidth; pk.className = 'packet on'; pk.style.cssText = pc(b[0], b[1], b[2]);
        ms = 1200;
      }
      else if (c.stock !== undefined) { self.snd('pop'); self.setStock(c.stock); ms = 700; }
      else if (c.ledger) { self.snd('write'); self.setLedger(c.ledger); ms = 800; }
      else if (c.rm) { self.snd('undo'); self.setLedger(self.ledger.slice(0, -1)); ms = 800; }
      else if (c.flash) {
        self.snd(c.c === 'red' ? 'ng' : 'ok'); var pz = self.$('.patch[data-hl="' + c.flash + '"]');
        var poly0 = pz.querySelector('polygon'), col = c.c === 'red' ? '#d03a3a' : '#14894e';
        pz.style.display = 'block'; poly0.setAttribute('fill', c.c === 'red' ? 'rgba(208,58,58,.35)' : 'rgba(20,137,78,.3)'); poly0.setAttribute('stroke', col);
        (function (z, pp) { setTimeout(function () { pp.setAttribute('fill', 'rgba(255,210,63,.4)'); pp.setAttribute('stroke', '#e8590c'); }, 800); })(pz, poly0);
        ms = 600;
      }
      else if (c.banner) { self.snd(c.c === 'red' ? 'bad' : 'good'); var bn = self.$('.banner'); bn.textContent = c.banner; bn.className = 'banner on ' + (c.c || ''); ms = 1500; }
      else if (c.cap) { self.setCap(c.cap); ms = 300; }
      await sleep(ms);
      if (c.send && tk === this.token) self.$('.packet').className = 'packet';
    }
  };

  Scene.prototype.prepare = function (kind, i) {
    this.cancel();
    var s = kind === 'step' ? this.T.steps[i] : this.T[kind];
    this.apply(s.init, true);
  };
  Scene.prototype.play = function (kind, i) {
    var s = kind === 'step' ? this.T.steps[i] : this.T[kind];
    this.cancel();
    this.apply(s.init, true);
    return this.run(s.play);
  };

  window.Scene = Scene;
})();
