/* 効果音：ファイルを使わず、ブラウザの音源でドット絵風の音を作る。最初のクリックのあとから鳴る。 */
(function () {
  var ctx = null, on = true;
  try { on = localStorage.getItem('shikumi-snd') !== '0'; } catch (e) {}
  function ac() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { ctx = new C(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // 1つの音：周波数 f から f2 へ、t 秒後に、長さ d 秒、波形 type、音量 v
  function tone(c, f, t, d, type, v, f2) {
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d + 0.02);
  }
  var N = { C5: 523, D5: 587, E5: 659, G5: 784, A5: 880, C6: 1047, E6: 1319, G4: 392, E4: 330, C4: 262 };
  var S = {
    tap: function (c) { tone(c, 660, 0, .05, 'square', .07); },
    select: function (c) { tone(c, 784, 0, .05, 'square', .08); tone(c, 1047, .05, .07, 'square', .08); },
    deselect: function (c) { tone(c, 659, 0, .05, 'square', .06); tone(c, 494, .05, .07, 'square', .06); },
    start: function (c) { [N.C5, N.E5, N.G5].forEach(function (f, i) { tone(c, f, i * .07, .1, 'square', .08); }); },
    ok: function (c) { [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { tone(c, f, i * .075, .13, 'square', .09); }); tone(c, N.C6, .3, .25, 'triangle', .1); },
    ng: function (c) { tone(c, 196, 0, .14, 'sawtooth', .09); tone(c, 147, .13, .22, 'sawtooth', .09); },
    press: function (c) { tone(c, 880, 0, .06, 'square', .07); tone(c, 1175, .07, .05, 'square', .06); },
    blip: function (c) { tone(c, 600, 0, .04, 'square', .05); },
    send: function (c) { tone(c, 500, 0, .25, 'triangle', .08, 1000); },
    pop: function (c) { tone(c, 440, 0, .09, 'sine', .12, 880); },
    write: function (c) { tone(c, 1500, 0, .025, 'triangle', .09); tone(c, 1300, .06, .025, 'triangle', .09); tone(c, 1700, .12, .03, 'triangle', .09); },
    undo: function (c) { tone(c, 900, 0, .3, 'triangle', .09, 300); },
    bad: function (c) { tone(c, 330, 0, .12, 'sawtooth', .1); tone(c, 247, .12, .12, 'sawtooth', .1); tone(c, 185, .24, .35, 'sawtooth', .1, 90); },
    good: function (c) { [N.G4, N.C5, N.E5, N.G5].forEach(function (f, i) { tone(c, f, i * .09, .16, 'square', .08); }); },
    alarm: function (c) { for (var i = 0; i < 3; i++) { tone(c, 880, i * .2, .09, 'square', .08); tone(c, 660, i * .2 + .1, .09, 'square', .08); } },
    fanfare: function (c) { [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { tone(c, f, i * .11, .16, 'square', .09); }); tone(c, N.E6, .48, .5, 'square', .09); tone(c, N.C6, .48, .5, 'triangle', .1); tone(c, N.G5, .48, .5, 'triangle', .08); }
  };
  window.Sfx = {
    play: function (name) {
      if (!on || !S[name]) return;
      var c = ac(); if (c) try { S[name](c); } catch (e) {}
    },
    unlock: function () { ac(); },
    isOn: function () { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem('shikumi-snd', on ? '1' : '0'); } catch (e) {} if (on) this.play('select'); }
  };
  document.addEventListener('pointerdown', function () { if (on) ac(); }, { once: true, capture: true });
})();
