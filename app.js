(function () {
  'use strict';
  var APPS = window.APPS, KIND = window.KIND_LABEL;
  var root = document.getElementById('app');
  var bar = document.getElementById('progress');
  var S = null; // いまの遊び

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // 並べ替えたあと、正解が最初に来たままなら入れ替える（先頭＝正解で当てられるのを防ぐ）
  function mix(a) {
    var b = shuffle(a);
    if (a.length > 2 && b[0] === a[0]) { var t = b[0]; b[0] = b[1]; b[1] = t; }
    return b;
  }

  /* ---------- 進行 ---------- */
  function start(id) {
    var app = APPS.filter(function (a) { return a.id === id; })[0];
    S = {
      app: app, view: 'step', i: 0,
      order: app.steps.map(function (st) { return mix(st.cards); }),
      sel: [], done: false, tries: 0, fb: null, showHint: false,
      lane: [], first: [], justAdded: [],
      wrapSel: [], wrapDone: false, wrapTries: 0, wrapFirst: null,
      failOrder: mix(app.incident.fail), failSel: null, failDone: false, failTries: 0, failFirst: null,
      note: ''
    };
    go(true);
  }
  function go(focus) {
    render(true);
    if (focus) {
      var q = root.querySelector('[data-focus]');
      if (q) q.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }
  function steps() { return S.app.steps; }

  /* ---------- 進みぐあい ---------- */
  function drawProgress() {
    if (!S || S.view === 'home') { bar.innerHTML = ''; return; }
    var n = steps().length + 3, cur;
    if (S.view === 'step') cur = S.i;
    else if (S.view === 'wrap') cur = steps().length;
    else if (S.view === 'fail') cur = steps().length + 1;
    else cur = steps().length + 2;
    var h = '', cols = steps().map(function (st) { return 'var(--' + st.kind + ')'; }).concat(['var(--inc)', 'var(--inc)', 'var(--ink)']);
    for (var k = 0; k < n; k++) h += '<i class="' + (k < cur ? 'done' : k === cur ? 'now' : '') + '" style="--c:' + cols[k] + '"></i>';
    bar.innerHTML = h;
  }

  /* ---------- 設計の流れ（右側） ---------- */
  function lanePanel() {
    var h = '<aside class="side" aria-label="設計の流れ"><h3>設計の流れ</h3><ol class="lane">';
    if (!S.lane.length) h += '<li class="empty">まだカードがありません</li>';
    var wrapping = S.view === 'wrap' && !S.wrapDone;
    var tx = S.wrapDone || S.view === 'fail' || S.view === 'memo';
    var k = 0;
    while (k < S.lane.length) {
      var c = S.lane[k];
      if (wrapping) {
        var on = S.wrapSel.indexOf(k) >= 0;
        h += '<li class="kind-' + c.kind + '"><button class="pick" type="button" data-act="lanepick" data-k="' + k + '" aria-pressed="' + on + '">' +
          '<span class="k">' + KIND[c.kind] + 'カード</span><span class="tt">' + esc(c.t) + '</span></button></li>';
        k++;
      } else if (tx && c.tx) {
        h += '<li class="kind-inc"><div class="wrap"><span class="cap">巻き戻しカード</span><span class="k" style="margin-bottom:6px">どちらかが失敗したら、全部取り消す</span>';
        var first = true;
        while (k < S.lane.length && S.lane[k].tx) {
          h += '<div class="item"><span class="k">' + KIND[S.lane[k].kind] + 'カード</span><span class="tt">' + esc(S.lane[k].t) + '</span></div>';
          k++; first = false;
        }
        h += '</div></li>';
      } else {
        var cls = ' class="kind-' + c.kind + (S.justAdded.indexOf(k) >= 0 ? ' new' : '') + '"';
        h += '<li' + cls + '><span class="k">' + KIND[c.kind] + 'カード</span><span class="tt">' + esc(c.t) + '</span></li>';
        k++;
      }
    }
    h += '</ol></aside>';
    return h;
  }

  /* ---------- 画面 ---------- */
  function renderHome() {
    var h = '<div class="view">' +
      '<h1>AIに頼む前に、<br>しくみをカードで決める</h1>' +
      '<p class="sub">アプリの設計を、カードを並べて体験します。プログラムは読めなくて大丈夫です。</p>' +
      '<ul class="rules">' +
      '<li class="k-screen"><b>ルール1</b><span>質問に答えて、カードを並べる</span></li>' +
      '<li class="k-inc"><b>ルール2</b><span>事件カードが出たら、巻き戻しカードで直す</span></li>' +
      '<li class="k-data"><b>ルール3</b><span>最後に、設計メモを書く</span></li></ul>' +
      '<p class="small sub" style="margin-top:10px">順番・点数・枚数は、画面が自動で数えます。</p>' +
      '<div class="section"><h2>4種類のカード</h2><div class="types">' +
      '<div class="type k-screen"><b>画面カード</b><span>見る・押すもの</span></div>' +
      '<div class="type k-data"><b>データカード</b><span>保存しておく情報</span></div>' +
      '<div class="type k-proc"><b>処理カード</b><span>裏で動く計算や確認</span></div>' +
      '<div class="type k-inc"><b>事件カード</b><span>うまくいかない場面</span></div></div></div>' +
      '<div class="section"><h2>題材を選ぶ</h2><div class="apps">';
    APPS.forEach(function (a) {
      h += '<button class="app" type="button" data-act="start" data-id="' + a.id + '"><b>' + esc(a.name) + '</b><span>' + esc(a.short) + '</span></button>';
    });
    h += '</div><p class="small sub" style="margin-top:12px">4人のチームなら、1つの画面を囲んで、相談しながら決めます。1題材は15分ほどです。</p></div></div>';
    return h;
  }

  function optionsHtml(cards, selArr, locked, rightIds) {
    var h = '<div class="options" role="group">';
    cards.forEach(function (c, idx) {
      var on = selArr.indexOf(idx) >= 0;
      var right = locked && c.ok;
      h += '<button class="opt' + (right ? ' right' : '') + '" type="button" data-act="opt" data-idx="' + idx + '" aria-pressed="' + on + '"' + (locked ? ' disabled' : '') + '>' +
        '<i class="num" aria-hidden="true">' + (idx + 1) + '</i><b>' + esc(c.t) + '</b><span>' + esc(c.n) + '</span></button>';
    });
    return h + '</div>';
  }

  function renderStep() {
    var st = steps()[S.i], cards = S.order[S.i];
    var need = st.cards.filter(function (c) { return c.ok; }).length;
    var h = '<div class="view play k-' + st.kind + '"><div>' +
      '<span class="kindtag">' + (S.i + 1) + ' / ' + steps().length + '　' + KIND[st.kind] + 'カード</span>' +
      '<h2 class="question" tabindex="-1" data-focus>' + esc(st.q) + '</h2>';
    h += optionsHtml(cards, S.sel, S.done);
    if (!S.done) {
      h += '<div class="row"><button class="btn" type="button" data-act="decide" id="decide"' + (S.sel.length === need ? '' : ' disabled') + '>これで決める</button>' +
        '<span class="count" id="count">' + need + 'つ選ぶ（いま ' + S.sel.length + 'つ）</span>' +
        '<button class="link" type="button" data-act="hint">ヒント</button></div>';
    }
    if (S.showHint && !S.done) h += '<div class="fb hint" style="margin-top:12px"><b>ヒント</b>　' + esc(st.hint) + '</div>';
    if (S.fb) h += S.fb;
    if (S.done) h += '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-act="next">' + (S.i === steps().length - 1 ? '事件が起きた' : 'つぎのカードへ') + '</button></div>';
    h += '</div>' + lanePanel() + '</div>';
    return h;
  }

  function incidentCard(small) {
    var x = S.app.incident;
    return '<div class="incident"><small>事件カード</small><b>' + esc(x.t) + '</b><p>' + esc(x.n) + '</p></div>';
  }

  function renderWrap() {
    var x = S.app.incident;
    var h = '<div class="view play k-inc"><div>' + incidentCard() +
      '<h2 class="question" tabindex="-1" data-focus>' + esc(x.wrapQ) + '</h2>' +
      '<p class="sub small">右の「設計の流れ」のカードを押して選びます。</p>';
    if (!S.wrapDone) {
      h += '<div class="row"><button class="btn" type="button" data-act="wrapdecide" id="decide"' + (S.wrapSel.length ? '' : ' disabled') + '>巻き戻しカードで囲む</button>' +
        '<span class="count" id="count">いま ' + S.wrapSel.length + '枚</span>' +
        '<button class="link" type="button" data-act="hint">ヒント</button></div>';
      if (S.showHint) h += '<div class="fb hint" style="margin-top:12px"><b>ヒント</b>　' + esc(x.wrapHint) + '</div>';
    }
    if (S.fb) h += S.fb;
    if (S.wrapDone) h += '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-act="tofail">つぎへ</button></div>';
    h += '</div>' + lanePanel() + '</div>';
    return h;
  }

  function renderFail() {
    var x = S.app.incident, h = '<div class="view play k-inc"><div>' + incidentCard() +
      '<h2 class="question" tabindex="-1" data-focus>' + esc(x.failQ) + '</h2><div class="options" role="group">';
    S.failOrder.forEach(function (o, idx) {
      var on = S.failSel === idx, right = S.failDone && o.ok;
      h += '<button class="opt' + (right ? ' right' : '') + '" type="button" data-act="failopt" data-idx="' + idx + '" aria-pressed="' + on + '"' + (S.failDone ? ' disabled' : '') + '><b>' + esc(o.l) + '</b></button>';
    });
    h += '</div>';
    if (!S.failDone) h += '<div class="row"><button class="btn" type="button" data-act="faildecide" id="decide"' + (S.failSel === null ? ' disabled' : '') + '>これで決める</button></div>';
    if (S.fb) h += S.fb;
    if (S.failDone) h += '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-act="tomemo">設計メモを書く</button></div>';
    h += '</div>' + lanePanel() + '</div>';
    return h;
  }

  /* ---------- 設計メモ ---------- */
  function memoParts() {
    var parts = { screen: [], data: [], proc: [], fail: [] };
    S.lane.forEach(function (c) { parts[c.kind].push(c.m); });
    parts.fail = S.app.incident.fail.filter(function (o) { return o.ok; }).map(function (o) { return o.m; });
    return parts;
  }
  function promptText() {
    var p = memoParts(), a = S.app;
    function lines(arr) { return arr.map(function (t) { return '・' + t; }).join('\n'); }
    var t = '次の設計メモのとおりに、「' + a.name + '」をWebアプリ（HTML・CSS・JavaScript）で作ってください。\n\n' +
      '【設計メモ】\n画面：\n' + lines(p.screen) + '\nデータ：\n' + lines(p.data) + '\n処理：\n' + lines(p.proc) + '\n失敗時：\n' + lines(p.fail) + '\n\n' +
      '【お願い】\n・メモに書いていないことは、推測で決めず、先に私に質問してください。';
    if (S.note.trim()) t += '\n・' + S.note.trim().replace(/\n+/g, '\n　');
    return t;
  }
  function renderMemo() {
    var p = memoParts(), a = S.app;
    var firsts = S.first.concat([S.wrapFirst, S.failFirst]);
    var good = firsts.filter(Boolean).length;
    function dd(arr) { return '<dd>' + arr.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</dd>'; }
    var h = '<div class="view"><span class="kindtag">設計メモ</span>' +
      '<h2 class="question" tabindex="-1" data-focus>できあがり。これをAIに渡すと、動くアプリが作れます</h2>' +
      '<div class="memo"><dl><dt class="k-screen">画面</dt>' + dd(p.screen) + '<dt class="k-data">データ</dt>' + dd(p.data) + '<dt class="k-proc">処理</dt>' + dd(p.proc) + '<dt class="k-inc">失敗時</dt>' + dd(p.fail) + '</dl></div>' +
      '<div class="cols"><div class="col warm"><h3>ぼんやり頼むと</h3><p class="say">「いい感じの' + esc(a.name) + 'を作って」</p>' +
      '<p class="sub small" style="margin:0">AIが決められなくて、勝手に決める。たとえば：</p><ul>' +
      a.vague.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="col good"><h3>設計メモを渡すと</h3><p class="say">上のことが、先に決まっている</p>' +
      '<p class="sub small" style="margin:0">AIは迷わずに作れる。直すのは、決めたところだけ。</p></div></div>' +
      '<div class="section" style="margin-top:28px"><h3>AIへの一言（自分の言葉で）</h3>' +
      '<textarea id="note" placeholder="例：スマホで見やすくしてください" aria-label="AIへの一言">' + esc(S.note) + '</textarea>' +
      '<div class="row" style="margin-top:12px"><button class="btn" type="button" data-act="copy" id="copybtn">AIに渡す文をコピー</button></div>' +
      '<div class="prompt" id="prompt">' + esc(promptText()) + '</div></div>' +
      '<div class="section" style="margin-top:28px"><h3>今回さわった、システムの仕組み</h3><ul class="learn">' +
      a.learn.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="stat sub" style="margin-top:12px">最初の答えが合っていたのは、' + firsts.length + '問のうち ' + good + '問でした。</p></div>' +
      '<div class="row" style="margin-top:20px"><button class="btn ghost" type="button" data-act="again">もう一度、同じ題材で</button>' +
      '<button class="btn ghost" type="button" data-act="home">別の題材を選ぶ</button></div></div>';
    return h;
  }

  function render(anim) {
    var h;
    if (!S || S.view === 'home') h = renderHome();
    else if (S.view === 'step') h = renderStep();
    else if (S.view === 'wrap') h = renderWrap();
    else if (S.view === 'fail') h = renderFail();
    else h = renderMemo();
    root.innerHTML = h;
    if (!anim) root.querySelectorAll('.view').forEach(function (v) { v.style.animation = 'none'; });
    S && (S.justAdded = []);
    drawProgress();
  }

  /* ---------- 判定 ---------- */
  function fbHtml(ok, title, items) {
    return '<div class="fb ' + (ok ? 'ok' : 'ng') + '" role="status"><h3>' + (ok ? '✓ ' : '') + esc(title) + '</h3><ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  }

  function decideStep() {
    var st = steps()[S.i], cards = S.order[S.i];
    var need = st.cards.filter(function (c) { return c.ok; }).length;
    var wrongs = [], rights = [];
    S.sel.forEach(function (idx) { (cards[idx].ok ? rights : wrongs).push(cards[idx]); });
    if (!wrongs.length && rights.length === need) {
      S.done = true;
      S.first[S.i] = S.tries === 0;
      var base = S.lane.length;
      rights.forEach(function (c) { S.lane.push({ kind: st.kind, t: c.t, m: c.m, tx: !!c.tx }); });
      S.justAdded = rights.map(function (_, k) { return base + k; });
      S.fb = fbHtml(true, '合っています', rights.map(function (c) { return '<b>' + esc(c.t) + '</b>　' + esc(c.why); }));
    } else {
      S.tries++;
      var items = [];
      wrongs.forEach(function (c) { items.push('<b>' + esc(c.t) + '</b>　' + esc(c.why)); });
      if (!wrongs.length) items.push('選んだカードは合っています。ほかにも要るカードがあります。');
      else if (rights.length) items.push('ほかの選んだカードは、合っています。');
      S.fb = fbHtml(false, 'もう一度考えてみよう', items);
    }
    render(false);
  }

  var TX_NO = {
    screen: '見せるだけのカードで、データを変えません。取り消す必要はありません。',
    data: '情報を持っているだけで、データを変えません。取り消す必要はありません。',
    proc: 'データを変える処理ではありません。取り消す必要はありません。'
  };
  function decideWrap() {
    var wrongs = [], miss = 0, k;
    S.lane.forEach(function (c, idx) {
      var on = S.wrapSel.indexOf(idx) >= 0;
      if (on && !c.tx) wrongs.push(c);
      if (!on && c.tx) miss++;
    });
    if (!wrongs.length && !miss) {
      S.wrapDone = true;
      S.wrapFirst = S.wrapTries === 0;
      S.fb = fbHtml(true, '合っています', ['保存して数字を変える処理だけを囲みました。どちらかが失敗したら、両方を取り消せます。']);
    } else {
      S.wrapTries++;
      var items = wrongs.map(function (c) { return '<b>' + esc(c.t) + '</b>　' + esc(TX_NO[c.kind === 'proc' ? 'proc' : c.kind]); });
      if (miss) items.push('囲んでいないカードがあります。データを書き換える処理を探してみよう。');
      S.fb = fbHtml(false, 'もう一度考えてみよう', items);
    }
    render(false);
  }

  function decideFail() {
    var o = S.failOrder[S.failSel];
    if (o.ok) {
      S.failDone = true; S.failFirst = S.failTries === 0;
      S.fb = fbHtml(true, '合っています', [esc(o.why)]);
    } else {
      S.failTries++;
      S.fb = fbHtml(false, 'もう一度考えてみよう', [esc(o.why)]);
    }
    render(false);
  }

  /* ---------- 操作 ---------- */
  function syncControls() {
    var btn = document.getElementById('decide'), cnt = document.getElementById('count');
    if (!btn) return;
    if (S.view === 'step') {
      var need = steps()[S.i].cards.filter(function (c) { return c.ok; }).length;
      btn.disabled = S.sel.length !== need;
      if (cnt) cnt.textContent = need + 'つ選ぶ（いま ' + S.sel.length + 'つ）';
    } else if (S.view === 'wrap') {
      btn.disabled = !S.wrapSel.length;
      if (cnt) cnt.textContent = 'いま ' + S.wrapSel.length + '枚';
    } else if (S.view === 'fail') {
      btn.disabled = S.failSel === null;
    }
  }
  function toggle(arr, v) { var k = arr.indexOf(v); if (k >= 0) arr.splice(k, 1); else arr.push(v); }

  function copy(text, btn) {
    function ok() { btn.textContent = 'コピーしました'; setTimeout(function () { btn.textContent = 'AIに渡す文をコピー'; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { btn.textContent = '選択してコピーしてください'; }
      document.body.removeChild(ta);
    }
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var idx = parseInt(t.getAttribute('data-idx'), 10);
    switch (act) {
      case 'start': start(t.getAttribute('data-id')); break;
      case 'opt':
        toggle(S.sel, idx);
        t.setAttribute('aria-pressed', S.sel.indexOf(idx) >= 0);
        syncControls(); break;
      case 'lanepick':
        var k = parseInt(t.getAttribute('data-k'), 10);
        toggle(S.wrapSel, k);
        t.setAttribute('aria-pressed', S.wrapSel.indexOf(k) >= 0);
        syncControls(); break;
      case 'failopt':
        S.failSel = idx;
        root.querySelectorAll('[data-act="failopt"]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
        syncControls(); break;
      case 'hint': S.showHint = true; render(false); break;
      case 'decide': decideStep(); break;
      case 'wrapdecide': decideWrap(); break;
      case 'faildecide': decideFail(); break;
      case 'next':
        S.fb = null; S.sel = []; S.done = false; S.tries = 0; S.showHint = false;
        if (S.i < steps().length - 1) S.i++; else S.view = 'wrap';
        go(true); break;
      case 'tofail': S.fb = null; S.showHint = false; S.view = 'fail'; go(true); break;
      case 'tomemo': S.fb = null; S.view = 'memo'; go(true); break;
      case 'copy': copy(promptText(), t); break;
      case 'again': start(S.app.id); break;
      case 'home': S = null; go(true); break;
    }
  });

  root.addEventListener('input', function (e) {
    if (e.target.id === 'note') {
      S.note = e.target.value;
      document.getElementById('prompt').textContent = promptText();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!S || e.target.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) {
      var o = root.querySelectorAll('.opt:not([disabled])')[parseInt(e.key, 10) - 1];
      if (o) o.click();
    } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      var b = root.querySelector('#decide:not([disabled]), [data-act=next], [data-act=tofail], [data-act=tomemo]');
      if (b) b.click();
    }
  });

  document.getElementById('brand').addEventListener('click', function () {
    if (S && S.view !== 'memo' && !window.confirm('最初の画面に戻りますか？いまの進み具合は消えます。')) return;
    S = null; go(true);
  });

  render(false);
})();
