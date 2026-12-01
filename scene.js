// ドット絵のお店。カードを置くと、お客さんと店員さんが動く。
(function () {
  'use strict';

  var PAL = { o: '#1b1410', s: '#f2c9a0', h: 'var(--h)', c: 'var(--cc)', p: 'var(--pp)', y: '#ffd23f', r: '#d63a3a', b: '#b9783a', w: '#ffffff', g: '#8a96b0' };
  var BODY = ['..oooo..', '.ohhhho.', '.ohhhho.', '.osssso.', '.osssso.', '..oooo..', '.occcco.', 'osccccso', 'osccccso', '.oppppo.', '.opoopo.', '.oo..oo.'];
  var ITEMS = {
    ticket: ['oooooooooo', 'oyyyyyyyyo', 'ooyyoyyyoo', 'oyyyyoyyyo', 'oyyyyyyyyo', 'oooooooooo'],
    box: ['oooooooooo', 'obbbbbbbbo', 'obbbwwbbbo', 'obbbwwbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'oooooooooo'],
    slot: ['oooooooooo', 'orrrrrrrro', 'owwwwwwwwo', 'owowowowwo', 'owwwwwwwwo', 'owowowowwo', 'owwwwwwwwo', 'oooooooooo']
  };

  function pix(rows) {
    var w = rows[0].length, h = rows.length, out = '';
    rows.forEach(function (row, y) {
      var x = 0;
      while (x < w) {
        var ch = row.charAt(x);
        if (ch === '.') { x++; continue; }
        var x2 = x; while (x2 < w && row.charAt(x2) === ch) x2++;
        out += '<rect x="' + x + '" y="' + y + '" width="' + (x2 - x) + '" height="1" style="fill:' + PAL[ch] + '"/>';
        x = x2;
      }
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>';
  }

  var POS = { door: [-10, 66], kiosk: [9, 67], kiosk2: [19, 71], counter: [38, 77], counter2: [51, 79], out: [-10, 80] };
  var ANCHOR = { kiosk: [15, 14], clerk: [51, 20], shelf: [84, 14], ledger: [84, 66] };
  var PACKET = { kiosk: [15, 40], clerk: [51, 44], shelf: [84, 34], ledger: [84, 72] };
  var HL = { kiosk: [3, 8, 24, 66], clerk: [30, 12, 40, 72], shelf: [70, 3, 28, 94] };

  function el(cls, html) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function Scene(app) {
    var T = window.SCENES[app.id];
    this.T = T; this.token = 0; this.pos = { A: 'door', B: 'none' }; this.stock = T.stock0; this.ledger = [];
    var root = el('scene');
    root.innerHTML =
      '<div class="store">' +
      '<div class="wall"></div><div class="floor"></div>' +
      '<div class="sign">' + T.sign + '</div>' +
      '<div class="hlbox" data-hl="kiosk"></div><div class="hlbox" data-hl="clerk"></div><div class="hlbox" data-hl="shelf"></div>' +
      '<div class="zone z-kiosk"><div class="ktop"></div><div class="kbody"><div class="kscreen"></div><div class="kbtns"><i></i><i></i><i></i></div></div><div class="kside"></div>' +
      '<span class="tag t-screen">画面<small>お客さんが触る</small></span></div>' +
      '<div class="zone z-clerk"><div class="clerk">' + pix(BODY) + '</div><div class="ctop"></div><div class="cfront"></div><div class="reg"></div>' +
      '<span class="tag t-proc">処理<small>裏で働く店員さん</small></span></div>' +
      '<div class="zone z-shelf"><div class="shelf"><div class="items"></div></div><div class="plate"></div>' +
      '<div class="book"><b>' + T.ledgerTitle + '</b><div class="lines"></div></div>' +
      '<span class="tag t-data">データ<small>しまっておく所</small></span></div>' +
      '<div class="cust" data-c="A" style="--h:#4a2c1a;--cc:#3a74e0;--pp:#2b3a5c">' + pix(BODY) + '</div>' +
      '<div class="cust" data-c="B" style="--h:#e0a040;--cc:#d6442c;--pp:#3b3b46">' + pix(BODY) + '</div>' +
      '<div class="packet"></div><div class="bubs"></div><div class="banner"></div></div>' +
      '<div class="cap px"><p></p></div>' +
      '<button class="link replay" type="button" data-act="replay">もう一度見る</button>';
    this.el = root;
    this.$ = function (s) { return root.querySelector(s); };
    var clerk = this.$('.clerk'); clerk.style.cssText = '--h:#ffffff;--cc:#2fae6a;--pp:#2b3a5c';
    var items = this.$('.items'), n = Math.max(12, T.stock0);
    for (var i = 0; i < n; i++) items.appendChild(el('item', pix(ITEMS[T.item])));
    this.items = items.children;
    this.bubs = {};
    this.apply({ A: 'door', B: 'none', screen: ['', '', ''], stock: T.stock0, ledger: [], hl: [], cap: '' }, true);
  }

  Scene.prototype.cancel = function () { this.token++; };

  Scene.prototype.setPos = function (who, key, instant) {
    var d = this.$('.cust[data-c="' + who + '"]');
    this.pos[who] = key;
    if (key === 'none') { d.style.opacity = 0; return; }
    d.style.opacity = 1;
    d.style.left = POS[key][0] + '%';
    d.style.top = POS[key][1] + '%';
  };

  Scene.prototype.setStock = function (n) {
    this.stock = n;
    for (var i = 0; i < this.items.length; i++) this.items[i].classList.toggle('gone', i >= n);
    var P = this.T.plate; this.$('.plate').textContent = P[0] + n + P[1];
  };
  Scene.prototype.setLedger = function (arr) {
    this.ledger = arr.slice();
    this.$('.lines').innerHTML = arr.map(function (t) { return '<p>' + t + '</p>'; }).join('');
  };
  Scene.prototype.setScreen = function (lines) {
    this.$('.kscreen').innerHTML = lines.map(function (t, i) { return '<p class="' + (i === 0 ? 'ttl' : '') + '">' + (t || '&nbsp;') + '</p>'; }).join('');
  };
  Scene.prototype.setHl = function (zones) {
    var self = this;
    ['kiosk', 'clerk', 'shelf'].forEach(function (z) {
      var b = self.$('.hlbox[data-hl="' + z + '"]'), r = HL[z];
      b.style.cssText = 'left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%';
      b.classList.toggle('on', zones.indexOf(z) >= 0);
    });
  };
  Scene.prototype.setCap = function (t) { this.$('.cap p').textContent = t; };
  Scene.prototype.clearBubs = function () { this.$('.bubs').innerHTML = ''; this.bubs = {}; this.$('.banner').className = 'banner'; this.$('.packet').className = 'packet'; };

  Scene.prototype.apply = function (o, instant) {
    this.clearBubs();
    var st = this.$('.store');
    if (instant) st.classList.add('nomove');
    this.setPos('A', o.A || 'none'); this.setPos('B', o.B || 'none');
    this.setScreen(o.screen || ['', '', '']); this.setStock(o.stock); this.setLedger(o.ledger || []);
    this.setHl(o.hl || []); this.setCap(o.cap || '');
    if (instant) { void st.offsetWidth; st.classList.remove('nomove'); }
  };

  Scene.prototype.bubble = function (who, text) {
    var box = this.$('.bubs'), b = this.bubs[who];
    var x, y;
    if (who === 'custA' || who === 'custB') { var p = POS[this.pos[who.slice(4)]] || [10, 70]; x = p[0] + 4; y = p[1] - 1; }
    else { x = ANCHOR[who][0]; y = ANCHOR[who][1]; }
    if (!b) { b = el('bubble px'); box.appendChild(b); this.bubs[who] = b; }
    b.style.left = x + '%'; b.style.top = y + '%'; b.textContent = text;
  };

  Scene.prototype.run = async function (list) {
    var tk = ++this.token, self = this;
    for (var i = 0; i < list.length; i++) {
      if (tk !== this.token) return;
      var c = list[i], ms = 600;
      if (c.go) { self.setPos(c.go, c.to); if (c.B) self.setPos('B', c.B); ms = 1100; }
      else if (c.press) { var kb = self.$('.kbtns'); kb.classList.add('press'); setTimeout(function () { kb.classList.remove('press'); }, 450); ms = 700; }
      else if (c.screen) { self.setScreen(c.screen); ms = 500; }
      else if (c.bub) { self.bubble(c.bub, c.t); ms = 1000; }
      else if (c.send) {
        var pk = self.$('.packet'), a = PACKET[c.send[0]], b = PACKET[c.send[1]];
        pk.textContent = c.t; pk.className = 'packet nomove'; pk.style.left = a[0] + '%'; pk.style.top = a[1] + '%';
        void pk.offsetWidth; pk.className = 'packet on'; pk.style.left = b[0] + '%'; pk.style.top = b[1] + '%';
        ms = 1200;
      }
      else if (c.stock !== undefined) { self.setStock(c.stock); ms = 700; }
      else if (c.ledger) { self.setLedger(c.ledger); ms = 800; }
      else if (c.rm) { self.setLedger(self.ledger.slice(0, -1)); ms = 800; }
      else if (c.flash) { var z = self.$('.z-' + (c.flash === 'shelf' ? 'shelf' : c.flash)); z.classList.add('f-' + c.c); (function (zz, cc) { setTimeout(function () { zz.classList.remove('f-' + cc); }, 700); })(z, c.c); ms = 500; }
      else if (c.banner) { var bn = self.$('.banner'); bn.textContent = c.banner; bn.className = 'banner on ' + (c.c || ''); ms = 1500; }
      else if (c.cap) { self.setCap(c.cap); ms = 300; }
      await sleep(ms);
      if (c.send && tk === this.token) self.$('.packet').className = 'packet';
    }
  };

  // 場面を最初の状態にして、見せる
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
