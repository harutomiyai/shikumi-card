/* 効果音：ファイルを使わず、ブラウザの音源でドット絵風の音を作る。最初のクリックのあとから鳴る。 */
(function () {
  var ctx = null, mode = 'all', want = 'off', bus = null, timer = 0, nextT = 0, step = 0, song = 'off';
  try { var m = localStorage.getItem('shikumi-snd'); mode = m === '0' || m === 'off' ? 'off' : m === 'sfx' ? 'sfx' : 'all'; } catch (e) {}
  function sfxOn() { return mode !== 'off'; }
  function ac() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { ctx = new C(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    if (!bus) { bus = ctx.createGain(); bus.gain.value = 1; bus.connect(ctx.destination); }
    return ctx;
  }
  // 1つの音：周波数 f から f2 へ、t 秒後に、長さ d 秒、波形 type、音量 v
  function tone(c, f, t, d, type, v, f2, dest) {
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(dest || c.destination); o.start(t0); o.stop(t0 + d + 0.02);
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

  /* ---- BGM：やさしい4小節のループ。トラブルのときは短調に ---- */
  var SONGS = {
    calm: { bpm: 92, roots: [131, 110, 87, 98], chords: [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]],
      mel: [[659, 0, 784, 0, 880, 784, 0, 659], [523, 0, 659, 0, 784, 0, 659, 0], [440, 0, 523, 0, 659, 587, 0, 523], [587, 0, 784, 0, 494, 0, 587, 0]] },
    tense: { bpm: 110, roots: [110, 87, 147, 165], chords: [[220, 262, 330], [175, 220, 262], [294, 349, 440], [330, 415, 494]],
      mel: [[659, 0, 0, 523, 0, 0, 494, 0], [440, 0, 0, 523, 0, 0, 440, 0], [587, 0, 0, 698, 0, 0, 587, 0], [659, 0, 622, 0, 659, 0, 0, 0]] }
  };
  function bgmStep(c, t) {
    var sg = SONGS[song], bar = Math.floor(step / 8) % 4, k = step % 8, ch = sg.chords[bar];
    var o = [0, 1, 2, 1, 0, 1, 2, 1][k], d = 60 / sg.bpm / 2;
    tone(c, ch[o] * 2, t - c.currentTime, d * .9, 'square', .018, 0, bus);
    if (k === 0 || k === 4) tone(c, sg.roots[bar], t - c.currentTime, d * 1.8, 'triangle', .07, 0, bus);
    var mf = sg.mel[bar][k]; if (mf) tone(c, mf, t - c.currentTime, d * 1.5, 'triangle', .05, 0, bus);
  }
  function sched() {
    var c = ctx; if (!c || song === 'off') return;
    while (nextT < c.currentTime + .35) {
      if (step % 32 === 0 && want !== 'off' && want !== song) song = want; // 4小節の切れ目で曲を替える
      bgmStep(c, nextT); nextT += 60 / SONGS[song].bpm / 2; step++;
    }
  }
  function pump() {
    var need = mode === 'all' && want !== 'off' && !document.hidden;
    if (need && !timer) { var c = ac(); if (!c) return; song = want; step = 0; nextT = c.currentTime + .15; timer = setInterval(sched, 100); }
    else if (!need && timer) { clearInterval(timer); timer = 0; song = 'off'; }
  }
  document.addEventListener('visibilitychange', function () { if (ctx) { if (document.hidden) ctx.suspend(); else if (sfxOn()) ctx.resume(); } pump(); });
  window.Sfx = {
    play: function (name) {
      if (!sfxOn() || !S[name]) return;
      var c = ac(); if (c) try { S[name](c); } catch (e) {}
    },
    unlock: function () { ac(); },
    mode: function () { return mode; },
    cycle: function () { mode = mode === 'all' ? 'sfx' : mode === 'sfx' ? 'off' : 'all'; try { localStorage.setItem('shikumi-snd', mode); } catch (e) {} pump(); if (sfxOn()) this.play('select'); return mode; },
    bgm: function (name) { want = name; if (mode === 'all' && !timer && ctx) pump(); }
  };
  document.addEventListener('pointerdown', function () { if (sfxOn()) { ac(); pump(); } }, { once: true, capture: true });
})();
