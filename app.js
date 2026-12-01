(function () {
  'use strict';
  var APPS = window.APPS, KIND = window.KIND_LABEL;
  var root = document.getElementById('app');
  var phase = document.getElementById('phase');
  var resetBtn = document.getElementById('brand');
  var S = null;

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
  function mix(a) {
    var b = shuffle(a);
    if (a.length > 2 && b[0] === a[0]) { var t = b[0]; b[0] = b[1]; b[1] = t; }
    return b;
  }
  function steps() { return S.app.steps; }

  /* ---------- ドット絵 ---------- */
  var SPR = {
    screen: ['............','oooooooooooo','ollllllllllo','olmmmmmmmmlo','olmwwmmmmmlo','olmmmwwwmmlo','olmmmmmmmmlo','ollllllllllo','oooooooooooo','.....oo.....','...oooooo...','............'],
    data: ['............','...oooooo...','.ollllllllo.','.ommmmmmmmo.','.oooooooooo.','.ommmmmmmmo.','.ommmmmmmmo.','.oooooooooo.','.ommmmmmmmo.','.ommmmmmmmo.','..oooooooo..','............'],
    proc: ['............','..o..o..o...','.oooooooooo.','.ollllllllo.','oommmmmmmmoo','oommwwwwmmoo','.ommwwwwmmo.','oommmmmmmmoo','.ommmmmmmmo.','.oooooooooo.','..o..o..o...','............'],
    inc: ['............','......oooo..','.....oyyyo..','....oyyyo...','...oyyyo....','..oyyyyyyo..','..ooooyyyo..','.....oyyo...','....oyyo....','....oyo.....','....oo......','............'],
    neutral: ['............','....oo......','...oyyo.....','..oyyyyoooo.','.oyyyyyyyyyo','.oyyyyyyyyyo','..oyyyyoooo.','...oyyo.....','....oo......','............','............','............']
  };
  var PAL = { o: '#1b1410', m: 'var(--c)', l: 'var(--cl)', w: '#ffffff', y: '#ffd23f' };
  function sprite(kind, size) {
    var rows = SPR[kind], h = '';
    rows.forEach(function (row, y) {
      var x = 0;
      while (x < 12) {
        var ch = row.charAt(x);
        if (ch === '.') { x++; continue; }
        var x2 = x; while (x2 < 12 && row.charAt(x2) === ch) x2++;
        h += '<rect x="' + x + '" y="' + y + '" width="' + (x2 - x) + '" height="1" style="fill:' + PAL[ch] + '"/>';
        x = x2;
      }
    });
    return '<svg class="spr" viewBox="0 0 12 12" width="' + size + '" height="' + size + '" shape-rendering="crispEdges" aria-hidden="true">' + h + '</svg>';
  }

  /* ---------- 進行 ---------- */
  function start(id) {
    var app = APPS.filter(function (a) { return a.id === id; })[0];
    S = {
      app: app, view: 'step', i: 0,
      order: app.steps.map(function (st) { return mix(st.cards); }),
      sel: [], bad: [], done: false, tries: 0, fb: null, showHint: false,
      lane: [], first: [], justAdded: [],
      wrapSel: [], wrapDone: false, wrapTries: 0, wrapFirst: null,
      failOrder: mix(app.incident.fail), failSel: null, failDone: false, failTries: 0, failFirst: null,
      note: ''
    };
    S.scene = new window.Scene(app);
    S.scene.prepare('step', 0);
    go(true);
    if (!tutSeen) { tutSeen = true; setTimeout(function () { tutShow(0); }, 400); }
  }

  /* ---------- あそびかた（チュートリアル） ---------- */
  var TUT = [
    { sel: null, t: 'このゲームは？', d: 'アプリが動くしくみを、お店にたとえて体験します。\nAIにアプリを作ってもらうとき、「何を、どう作るか」を正しく伝えるための練習です。' },
    { sel: '.question', t: '① 質問を読む', d: 'ここに質問が出ます。\n例：「お客さんが券売機の前に立った。使う画面は、どれ？」' },
    { sel: '.center', t: '② お店を見る', d: 'お店は、アプリの中身のたとえです。\n画面＝お客さんが触る券売機\n処理＝裏で働く店員さん\nデータ＝しまっておく棚' },
    { sel: '.hand', t: '③ カードを選ぶ', d: '答えだと思うカードを、下から押して選びます。何枚選ぶかは、右に出ます。' },
    { sel: '#decide', t: '④ 「これで決定」を押す', d: '合っていれば、お店が動いて、なぜ合っているかを見せてくれます。まちがえても、何度でも選び直せます。' },
    { sel: '.railL', t: '⑤ 決まったカードがたまる', d: '合っていたカードは、ここにたまります。5つの質問に答えると、アプリの設計図が完成します。' },
    { sel: null, t: '⑥ 最後にトラブルが起きる', d: 'たとえば、最後の1枚を2人が同時に買ってしまう。\n「巻き戻し」（失敗したら、はじめの状態に戻す仕組み）のカードで直します。\n直せたら、AIに頼むためのメモが完成します。' }
  ];
  var tutLayer = null;
  function tutClose() {
    if (tutLayer) { tutLayer.remove(); tutLayer = null; }
    try { localStorage.setItem('shikumi-tut', '1'); } catch (e) {}
    var q = root.querySelector('[data-focus]'); if (q) q.focus({ preventScroll: true });
  }
  function tutShow(n) {
    if (n >= TUT.length) { tutClose(); return; }
    var st = TUT[n], target = st.sel ? document.querySelector(st.sel) : null;
    if (st.sel && !target) { tutShow(n + 1); return; }
    if (!tutLayer) { tutLayer = document.createElement('div'); tutLayer.className = 'tut'; document.body.appendChild(tutLayer); }
    var vw = window.innerWidth, vh = window.innerHeight, bw = Math.min(340, vw - 24), bh = 210, x, y, spot = '';
    if (target) {
      target.scrollIntoView({ block: 'nearest' });
      var r = target.getBoundingClientRect(), pad = 8;
      spot = '<div class="spot" style="left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px"></div>';
      var c = [[r.right + 16, r.top], [r.left - bw - 16, r.top], [r.left, r.bottom + 16], [r.left, r.top - bh - 16]], ok = false;
      for (var i = 0; i < c.length; i++) { if (c[i][0] >= 8 && c[i][0] + bw <= vw - 8 && c[i][1] >= 8 && c[i][1] + bh <= vh - 8) { x = c[i][0]; y = c[i][1]; ok = true; break; } }
      if (!ok) { x = r.left + 24; y = r.top + 24; }
      if (r.width > vw * .5 && r.height < 120) { x = r.left + 24; y = r.bottom + 18; }
    } else { x = (vw - bw) / 2; y = (vh - bh) / 2; spot = '<div class="spot none"></div>'; }
    x = Math.max(8, Math.min(x, vw - bw - 8)); y = Math.max(8, Math.min(y, vh - bh - 8));
    var dots = ''; TUT.forEach(function (_, k) { dots += '<i' + (k === n ? ' class="on"' : '') + '></i>'; });
    tutLayer.innerHTML = spot + '<div class="tbub" role="dialog" aria-label="あそびかた" style="left:' + x + 'px;top:' + y + 'px;width:' + bw + 'px"><div class="tdots">' + dots + '</div><b>' + esc(st.t) + '</b><p>' + esc(st.d).replace(/\n/g, '<br>') + '</p><div class="tbtn"><button class="link" type="button" data-t="skip">とばす</button><button class="btn px" type="button" data-t="next">' + (n === TUT.length - 1 ? 'はじめる' : '次へ') + '</button></div></div>';
    tutLayer.dataset.n = n;
    var nb = tutLayer.querySelector('[data-t=next]'); if (nb) nb.focus();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-t]');
    if (!t || !tutLayer) return;
    if (t.getAttribute('data-t') === 'skip') tutClose(); else tutShow(+tutLayer.dataset.n + 1);
  });
  document.addEventListener('keydown', function (e) { if (tutLayer && e.key === 'Escape') tutClose(); });
  window.addEventListener('resize', function () { if (tutLayer) tutShow(+tutLayer.dataset.n); });
  function tutStart() {
    if (!S) { start(APPS[0].id); }
    else if (S.view !== 'step') { start(S.app.id); }
    setTimeout(function () { tutShow(0); }, 150);
  }
  document.getElementById('how').addEventListener('click', tutStart);
  var sndBtn = document.getElementById('snd');
  function drawSnd() { var m = window.Sfx.mode(); sndBtn.textContent = m === 'all' ? '音：BGMと効果音' : m === 'sfx' ? '音：効果音だけ' : '音：なし'; sndBtn.setAttribute('aria-pressed', m !== 'off'); }
  sndBtn.addEventListener('click', function () { window.Sfx.cycle(); drawSnd(); });
  drawSnd();
  var tutSeen = false; try { tutSeen = !!localStorage.getItem('shikumi-tut'); } catch (e) {}

  function go(focus) {
    render(true);
    if (focus) {
      var q = root.querySelector('[data-focus]');
      if (q) q.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }

  function drawPhase() {
    if (!S) { phase.innerHTML = ''; resetBtn.hidden = true; return; }
    resetBtn.hidden = false;
    var n = steps().length, total = n + 4;
    var turn = S.view === 'step' ? S.i + (S.done ? 1 : 0) : S.view === 'alert' ? n + 1 : S.view === 'wrap' ? n + (S.wrapDone ? 3 : 2) : S.view === 'fail' ? n + 3 : total;
    var label = S.view === 'step' ? '質問 ' + (S.i + 1) + ' / ' + n : S.view === 'alert' || S.view === 'wrap' || S.view === 'fail' ? 'トラブル' : 'できあがり';
    phase.innerHTML = '<span class="prog"><b>' + label + '</b><span class="bar"><i style="width:' + Math.round(turn / total * 100) + '%"></i></span></span>';
  }

  /* ---------- 部品 ---------- */
  function cardHtml(c, idx, kind, on, locked, bad, num) {
    var right = locked && c.ok, dim = locked && !c.ok;
    return '<button class="card px k-' + kind + (right ? ' right' : '') + (dim ? ' dim' : '') + (bad ? ' bad' : '') + '" type="button" data-act="opt" data-idx="' + idx + '" aria-pressed="' + on + '"' + (locked ? ' disabled' : '') + '>' +
      '<span class="band"><em>' + KIND[kind] + 'カード</em><i class="num" aria-hidden="true">' + (num ? idx + 1 : '') + '</i></span>' +
      '<span class="art" style="background:' + window.Icons.bg(kind) + '">' + window.Icons.svg(c.t, kind) + '</span>' +
      '<b>' + esc(c.t) + '</b>' + (locked ? '<span class="note">' + esc(c.n) + '</span>' : '') + '</button>';
  }

  // 場：ここに決まったカードが設計になる
  function tableHtml() {
    var wrapping = S.view === 'wrap' && !S.wrapDone;
    var showTx = S.wrapDone || S.view === 'fail' || S.view === 'memo';
    var h = '<section class="table px' + (wrapping ? ' pick' : '') + '" aria-label="場"><p class="tlab">' + (wrapping ? '▼ ここから選ぶ' : 'あなたの設計図') + '　<b>' + steps().filter(function (_, i) { return S.lane.some(function (c) { return c.s === i; }); }).length + '/' + steps().length + '</b></p><div class="slots">';
    steps().forEach(function (st, i) {
      var chips = '';
      S.lane.forEach(function (c, k) {
        if (c.s !== i) return;
        var cls = 'chip' + (c.tx && showTx ? ' tx' : '') + (S.justAdded.indexOf(k) >= 0 ? ' new' : '');
        if (wrapping) {
          var on = S.wrapSel.indexOf(k) >= 0;
          chips += '<button type="button" class="' + cls + (on ? ' sel' : '') + '" data-act="lanepick" data-k="' + k + '" aria-pressed="' + on + '">' + esc(c.t) + '</button>';
        } else chips += '<div class="' + cls + '">' + esc(c.t) + '</div>';
      });
      var cur = S.view === 'step' && S.i === i && !S.done;
      h += '<div class="slot k-' + st.kind + (chips ? ' filled' : '') + (cur ? ' cur' : '') + '"><span class="lab">' + KIND[st.kind] + '</span>' + chips + (!chips && cur ? '<span class="ph">← いま ここを決める</span>' : '') + '</div>';
    });
    h += '</div>';
    if (showTx) h += '<p class="legend"><i></i>赤い枠：巻き戻しで囲んだカード</p>';
    return h + '</section>';
  }

  function incidentCard() {
    var x = S.app.incident;
    return '<div class="card px incident"><span class="band"><em>トラブルカード</em></span><span class="art" style="background:' + window.Icons.bg('inc') + '">' + window.Icons.svg('bolt', 'inc') + '</span><b>' + esc(x.t) + '</b><span class="note">' + esc(x.n) + '</span></div>';
  }

  function fbHtml(ok, title, items) {
    if (window.Sfx) window.Sfx.play(ok ? 'ok' : 'ng');
    return '<div class="fb px ' + (ok ? 'ok' : 'ng') + '" role="status"><p class="lead">▶ ' + esc(title) + '</p><ul>' +
      items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  }

  /* ---------- 画面 ---------- */
  var homeScene = null, demoTimer = 0;
  function renderHome() {
    var icon = { ticket: window.Icons.svg('購入画面', 'screen'), cart: window.Icons.svg('残り枚数', 'data'), booking: window.Icons.svg('人数 × 値段', 'proc') };
    var h = '<div class="view home"><div class="hero"><div class="hl-col">' +
      '<h1>アプリの<span class="hot">中身</span>を、<br>カードで組み立てよう</h1>' +
      '<p class="lede">身近なアプリの裏側を、お店にたとえて体験。<br>知識はいりません。</p></div>' +
      '<div class="homestage"><div id="homeSlot"></div></div></div>' +
      '<h2 class="sect">題材を選んで、はじめる</h2><div class="apps">';
    APPS.forEach(function (a) {
      h += '<button class="app a-' + a.id + '" type="button" data-act="start" data-id="' + a.id + '"><span class="aico">' + icon[a.id] + '</span>' +
        '<span class="atx"><b>' + esc(a.name) + '</b><span>' + esc(a.short) + '</span></span><em>あそぶ</em></button>';
    });
    return h + '</div></div>';
  }
  function homeDemo() {
    clearTimeout(demoTimer);
    var slot = document.getElementById('homeSlot');
    if (S || !slot || !homeScene) return;
    homeScene.play('good').then(function () {
      demoTimer = setTimeout(homeDemo, 2800);
    }, function () { demoTimer = setTimeout(homeDemo, 2800); });
  }

  function blueprintHtml() {
    var h = '<div class="bp" aria-label="設計図"><p class="bptl">あなたの設計図</p>';
    [['screen', '画面'], ['data', 'データ'], ['proc', '処理']].forEach(function (k) {
      var chips = '';
      S.lane.forEach(function (c, n) { if (c.kind === k[0]) chips += '<span class="chip k-' + k[0] + (S.justAdded.indexOf(n) >= 0 ? ' new' : '') + '">' + esc(c.t) + '</span>'; });
      h += '<div class="bpc k-' + k[0] + '"><b>' + k[1] + '</b>' + (chips || '<em>まだ</em>') + '</div>';
    });
    return h + '</div>';
  }
  function gameOpen(q, chip, kind, need, bp) {
    return '<div class="view game' + (bp ? ' stepmode' : '') + '"><h2 class="question px" tabindex="-1" data-focus><span class="qchip k-' + kind + '">' + esc(chip) + '</span><span class="qtx">' + esc(q) + '</span></h2>' +
      '<div class="stage"><aside class="rail railL">' + (bp ? blueprintHtml() : tableHtml()) + '</aside><div class="center"><div id="storeSlot"></div></div>' +
      '<aside class="rail railR"><div id="capSlot"></div>';
  }

  function renderStep() {
    var st = steps()[S.i], cards = S.order[S.i];
    var need = st.cards.filter(function (c) { return c.ok; }).length;
    var h = gameOpen(st.q, KIND[st.kind] + 'の質問　' + (S.i + 1) + '/' + steps().length, st.kind, '', true);
    if (!S.done) {
      h += '<div class="actions"><button class="btn px" type="button" data-act="decide" id="decide"' + (S.sel.length === need ? '' : ' disabled') + '>' + btnText(need) + '</button>' +
        '<button class="link hintbtn" type="button" data-act="hint">ヒントを見る</button></div>';
      if (S.showHint) h += '<p class="hintline">ヒント：' + esc(st.hint) + '</p>';
    }
    if (S.fb) h += S.fb;
    if (S.done) h += '<div class="actions"><button class="btn px" type="button" data-act="next">' + (S.i === steps().length - 1 ? 'トラブルが起きた' : '次の質問へ') + '</button></div>';
    h += '</aside></div><div class="hand">';
    cards.forEach(function (c, idx) { h += cardHtml(c, idx, st.kind, S.sel.indexOf(idx) >= 0, S.done, S.bad.indexOf(idx) >= 0, true); });
    return h + '</div></div>';
  }

  function todo(title, lines, note) {
    return '<div class="todo"><p class="todo-t">' + title + '</p><ol>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>' + (note ? '<p class="todo-n">' + note + '</p>' : '') + '</div>';
  }
  function wrapNeed() { return S.lane.filter(function (c) { return c.tx; }).length; }
  function wrapBtnText(need) { var d = need - S.wrapSel.length; return d > 0 ? 'あと ' + d + '枚 選ぶ' : d === 0 ? 'この' + need + '枚をセットにする' : (S.wrapSel.length - need) + '枚 多すぎます'; }
  function failBtnText() { return S.failSel === null ? '対応を1つ選ぶ' : 'これで決定'; }

  function renderAlert() {
    var x = S.app.incident;
    var h = gameOpen('トラブル発生！ 何が起きた？', 'トラブル　1/3', 'inc', '');
    h += '<div class="todo alertbox"><p class="todo-t">いま起きていること</p><p class="todo-b">' + esc(x.n) + '</p><p class="todo-b">このままだと：' + esc(x.alert) + '</p></div>';
    h += '<div class="actions"><button class="btn px red" type="button" data-act="towrap">どうすれば防げる？</button></div>';
    return h + '</aside></div><div class="hand">' + incidentCard() + '</div></div>';
  }

  function renderWrap() {
    var x = S.app.incident, need = wrapNeed();
    var h = gameOpen(x.wrapQ, 'トラブル　2/3', 'inc', '');
    if (!S.wrapDone) {
      h += todo('やること', ['左の設計図から、<b>' + need + '枚</b>を選ぶ', '「セットにする」を押す'], 'セット ＝ どちらかが失敗したら、もう一方も取り消す（巻き戻し）');
      h += '<div class="actions"><button class="btn px red" type="button" data-act="wrapdecide" id="decide"' + (S.wrapSel.length === need ? '' : ' disabled') + '>' + wrapBtnText(need) + '</button>' +
        '<button class="link hintbtn" type="button" data-act="hint">ヒントを見る</button></div>';
      if (S.showHint) h += '<p class="hintline">ヒント：' + esc(x.wrapHint) + '</p>';
    }
    if (S.fb) h += S.fb;
    if (S.wrapDone) h += '<div class="actions"><button class="btn px" type="button" data-act="tofail">次へ</button></div>';
    return h + '</aside></div><div class="hand">' + incidentCard() + '</div></div>';
  }

  function renderFail() {
    var x = S.app.incident;
    var h = gameOpen(x.failQ, 'トラブル　3/3', 'inc', '');
    if (!S.failDone) {
      h += todo('やること', ['下の3つから、正しい対応を<b>1つ</b>選ぶ', '「これで決定」を押す'], '');
      h += '<div class="actions"><button class="btn px" type="button" data-act="faildecide" id="decide"' + (S.failSel === null ? ' disabled' : '') + '>' + failBtnText() + '</button></div>';
    }
    if (S.fb) h += S.fb;
    if (S.failDone) h += '<div class="actions"><button class="btn px" type="button" data-act="tomemo">AIに渡すメモを書く</button></div>';
    h += '</aside></div><div class="hand wide">';
    S.failOrder.forEach(function (o, idx) {
      var on = S.failSel === idx, right = S.failDone && o.ok, dim = S.failDone && !o.ok;
      h += '<button class="card px k-neutral' + (right ? ' right' : '') + (dim ? ' dim' : '') + '" type="button" data-act="failopt" data-idx="' + idx + '" aria-pressed="' + on + '"' + (S.failDone ? ' disabled' : '') + '>' +
        '<span class="band"><em>対応カード</em><i class="num" aria-hidden="true">' + (idx + 1) + '</i></span><span class="art" style="background:' + window.Icons.bg('neutral') + '">' + window.Icons.svg(o.l, 'neutral') + '</span><b>' + esc(o.l) + '</b></button>';
    });
    return h + '</div></div>';
  }

  /* ---------- AIに渡すメモ ---------- */
  function memoParts() {
    var p = { screen: [], data: [], proc: [], fail: [] };
    S.lane.forEach(function (c) { p[c.kind].push(c.m); });
    p.fail = S.app.incident.fail.filter(function (o) { return o.ok; }).map(function (o) { return o.m; });
    return p;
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
    function sec(cls, name, arr) {
      return '<section><h3><i class="sq k-' + cls + '"></i>' + name + '</h3>' + arr.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</section>';
    }
    return '<div class="view memo-view"><h2 class="question px" tabindex="-1" data-focus>' + esc(a.name) + 'のAIに渡すメモ</h2>' +
      '<div class="mcols"><div class="mcol">' +
      '<div class="sheet px">' + sec('screen', '画面', p.screen) + sec('data', 'データ', p.data) + sec('proc', '処理', p.proc) + sec('inc', '失敗時', p.fail) + '</div>' +
      '<p class="stat">最初の答えが合っていたのは、' + firsts.length + '問のうち ' + good + '問。</p>' +
      '<h3 class="lab2">今回さわった、システムの仕組み</h3><ul class="learn">' + a.learn.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="mcol"><div class="versus"><div><h3>ぼんやり頼むと</h3><p class="say">「いい感じの' + esc(a.name) + 'を作って」</p>' +
      '<p class="sm">AIが決められず、勝手に決める。</p><ul>' + a.vague.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>' +
      '<div><h3>AIに渡すメモを渡すと</h3><p class="say">上のことが、先に決まっている</p><p class="sm">AIは迷わず作れる。直すのは、決めたところだけ。</p></div></div>' +
      '<h3 class="lab2">AIへの一言（自分の言葉で）</h3>' +
      '<textarea class="px" id="note" placeholder="例：スマホで見やすくしてください" aria-label="AIへの一言">' + esc(S.note) + '</textarea>' +
      '<div class="actions"><button class="btn px" type="button" data-act="copy" id="copybtn">AIに渡す文をコピー</button>' +
      '<button class="btn px ghost" type="button" data-act="again">同じ題材でもう一度</button>' +
      '<button class="btn px ghost" type="button" data-act="home">別の題材を選ぶ</button></div>' +
      '<pre class="prompt px" id="prompt">' + esc(promptText()) + '</pre></div></div></div>';
  }

  function render(anim) {
    var h;
    if (!S) h = renderHome();
    else if (S.view === 'step') h = renderStep();
    else if (S.view === 'alert') h = renderAlert();
    else if (S.view === 'wrap') h = renderWrap();
    else if (S.view === 'fail') h = renderFail();
    else h = renderMemo();
    root.innerHTML = h;
    if (!anim) root.querySelectorAll('.view').forEach(function (v) { v.style.animation = 'none'; });
    document.body.setAttribute('data-theme', S ? S.app.id : '');
    if (S) S.justAdded = [];
    var slot = document.getElementById('storeSlot');
    if (slot && S) slot.appendChild(S.scene.el);
    var cs = document.getElementById('capSlot');
    if (cs && S) cs.appendChild(S.scene.capEl);
    var hs = document.getElementById('homeSlot');
    if (hs && !S) {
      if (!homeScene) { homeScene = new window.Scene(APPS[0]); homeScene.silent = true; }
      homeScene.cancel(); homeScene.prepare('step', 0);
      hs.appendChild(homeScene.el);
      clearTimeout(demoTimer); demoTimer = setTimeout(homeDemo, 1200);
    } else { clearTimeout(demoTimer); if (homeScene) homeScene.cancel(); }
    drawPhase();
    if (window.Sfx) window.Sfx.bgm(S && (S.view === 'alert' || S.view === 'wrap' || S.view === 'fail') ? 'tense' : 'calm');
    if (S && S.afterRender) { var f = S.afterRender; S.afterRender = null; f(); }
  }

  /* ---------- 判定 ---------- */
  function decideStep() {
    var st = steps()[S.i], cards = S.order[S.i];
    var need = st.cards.filter(function (c) { return c.ok; }).length;
    var wrongs = [], rights = [];
    S.sel.forEach(function (idx) { (cards[idx].ok ? rights : wrongs).push(cards[idx]); });
    if (!wrongs.length && rights.length === need) {
      S.done = true; S.bad = [];
      S.first[S.i] = S.tries === 0;
      var base = S.lane.length;
      rights.forEach(function (c) { S.lane.push({ s: S.i, kind: st.kind, t: c.t, m: c.m, tx: !!c.tx }); });
      S.justAdded = rights.map(function (_, k) { return base + k; });
      S.fb = fbHtml(true, '合っています', rights.map(function (c) { return '<b>' + esc(c.t) + '</b>　' + esc(c.why); }));
      S.afterRender = function () { S.scene.play('step', S.i); };
    } else {
      S.tries++;
      S.bad = S.sel.filter(function (idx) { return !cards[idx].ok; });
      var items = wrongs.map(function (c) { return '<b>' + esc(c.t) + '</b>　' + esc(c.why); });
      if (!wrongs.length) items.push('選んだカードは合っています。ほかにも要るカードがあります。');
      else if (rights.length) items.push('ほかの選んだカードは、合っています。');
      S.fb = fbHtml(false, 'ちがいます。もう一度', items);
    }
    render(false);
  }

  var TX_NO = {
    screen: '見せるだけのカードで、データを変えません。取り消す必要はありません。',
    data: '情報を持っているだけで、データを変えません。取り消す必要はありません。',
    proc: 'データを変える処理ではありません。取り消す必要はありません。'
  };
  function decideWrap() {
    var wrongs = [], miss = 0;
    S.lane.forEach(function (c, idx) {
      var on = S.wrapSel.indexOf(idx) >= 0;
      if (on && !c.tx) wrongs.push(c);
      if (!on && c.tx) miss++;
    });
    if (!wrongs.length && !miss) {
      S.wrapDone = true; S.wrapFirst = S.wrapTries === 0;
      S.fb = fbHtml(true, '合っています', ['保存して数字を変える処理だけを囲みました。どちらかが失敗したら、両方を取り消せます。']);
      S.afterRender = function () { S.scene.play('good'); };
    } else {
      S.wrapTries++;
      var items = wrongs.map(function (c) { return '<b>' + esc(c.t) + '</b>　' + esc(TX_NO[c.kind]); });
      if (miss) items.push('囲んでいないカードがあります。データを書き換える処理を探してみよう。');
      S.fb = fbHtml(false, 'ちがいます。もう一度', items);
    }
    render(false);
  }
  function decideFail() {
    var o = S.failOrder[S.failSel];
    if (o.ok) { S.failDone = true; S.failFirst = S.failTries === 0; S.fb = fbHtml(true, '合っています', [esc(o.why)]); }
    else { S.failTries++; S.fb = fbHtml(false, 'ちがいます。もう一度', [esc(o.why)]); }
    render(false);
  }

  /* ---------- 操作 ---------- */
  function btnText(need) {
    var d = need - S.sel.length;
    return d > 0 ? 'あと ' + d + '枚 選ぶ' : d === 0 ? 'これで決定' : (S.sel.length - need) + '枚 多すぎます';
  }
  function cntText(need) {
    var d = need - S.sel.length;
    return d > 0 ? 'あと ' + d + '枚 選ぶ' : d === 0 ? 'OK！決定しよう' : S.sel.length - need + '枚 多すぎます';
  }
  function syncControls() {
    var btn = document.getElementById('decide'), cnt = document.getElementById('count');
    if (!btn) return;
    if (S.view === 'step') {
      var need = steps()[S.i].cards.filter(function (c) { return c.ok; }).length;
      btn.disabled = S.sel.length !== need;
      btn.textContent = btnText(need);
    } else if (S.view === 'wrap') {
      var wn = wrapNeed(); btn.disabled = S.wrapSel.length !== wn; btn.textContent = wrapBtnText(wn);
      if (cnt) cnt.textContent = 'いま ' + S.wrapSel.length + '枚';
    } else if (S.view === 'fail') { btn.disabled = S.failSel === null; btn.textContent = failBtnText(); }
  }
  function toggle(arr, v) { var k = arr.indexOf(v); if (k >= 0) arr.splice(k, 1); else arr.push(v); }

  function copy(text, btn) {
    function ok() { btn.textContent = 'コピーしました'; setTimeout(function () { btn.textContent = 'AIに渡す文をコピー'; }, 1800); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { btn.textContent = '選択してコピーしてください'; }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }

  root.addEventListener('click', function (e) {
    var tt = e.target.closest && e.target.closest('[data-act]');
    if (tt && window.Sfx) { var aa = tt.getAttribute('data-act'); if (aa === 'opt') window.Sfx.play(tt.getAttribute('aria-pressed') === 'true' ? 'deselect' : 'select'); else if (aa === 'failopt') window.Sfx.play('select'); else if (aa === 'start') window.Sfx.play('start'); else if (aa === 'lanepick') window.Sfx.play('select'); else if (aa === 'tomemo') window.Sfx.play('fanfare'); else if (aa === 'next' && S && S.i === steps().length - 1) window.Sfx.play('alarm'); else if (aa === 'tofail') window.Sfx.play('tap'); else if (aa !== 'decide' && aa !== 'wrapdecide' && aa !== 'faildecide') window.Sfx.play('tap'); }
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act'), idx = parseInt(t.getAttribute('data-idx'), 10);
    switch (act) {
      case 'how': tutStart(); break;
      case 'start': start(t.getAttribute('data-id')); break;
      case 'opt':
        toggle(S.sel, idx); S.bad = [];
        root.querySelectorAll('.card.bad').forEach(function (b) { b.classList.remove('bad'); });
        t.setAttribute('aria-pressed', S.sel.indexOf(idx) >= 0);
        syncControls(); break;
      case 'lanepick':
        var k = parseInt(t.getAttribute('data-k'), 10);
        toggle(S.wrapSel, k);
        var on = S.wrapSel.indexOf(k) >= 0;
        t.setAttribute('aria-pressed', on); t.classList.toggle('sel', on);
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
        S.fb = null; S.sel = []; S.bad = []; S.done = false; S.tries = 0; S.showHint = false;
        if (S.i < steps().length - 1) { S.i++; S.scene.prepare('step', S.i); } else { S.view = 'alert'; S.afterRender = function () { S.scene.play('bad'); }; }
        go(true); break;
      case 'towrap': S.view = 'wrap'; go(true); break;
      case 'tofail': S.fb = null; S.showHint = false; S.view = 'fail'; go(true); break;
      case 'tomemo': S.fb = null; S.view = 'memo'; go(true); break;
      case 'replay':
        if (S.view === 'step') S.scene.play('step', S.i);
        else if (S.view === 'alert') S.scene.play('bad');
        else if (S.view === 'wrap') S.scene.play(S.wrapDone ? 'good' : 'bad');
        else if (S.view === 'fail') S.scene.play('good');
        break;
      case 'copy': copy(promptText(), t); break;
      case 'again': start(S.app.id); break;
      case 'home': S.scene.cancel(); S = null; go(true); break;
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
      var o = root.querySelectorAll('.card[data-act]:not([disabled])')[parseInt(e.key, 10) - 1];
      if (o) o.click();
    } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      var b = root.querySelector('#decide:not([disabled]), [data-act=next], [data-act=tofail], [data-act=tomemo]');
      if (b) b.click();
    }
  });

  resetBtn.addEventListener('click', function () {
    if (S && S.view !== 'memo' && !window.confirm('最初の画面に戻りますか？いまの進み具合は消えます。')) return;
    if (S) S.scene.cancel();
    S = null; go(true);
  });
  document.getElementById('logo').addEventListener('click', function () {
    if (S && S.view !== 'memo' && !window.confirm('最初の画面に戻りますか？いまの進み具合は消えます。')) return;
    if (S) S.scene.cancel();
    S = null; go(true);
  });

  // 画面の大きさに合わせて、ゲーム画面（1280×768）を拡大縮小する
  var DW = 1280, DH = 768, frame = document.getElementById('frame');
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    if (vw <= 1000 || vh < 560) { document.body.classList.remove('framed'); frame.style.cssText = ''; return; }
    var sc = Math.min(vw / DW, vh / DH);
    document.body.classList.add('framed');
    frame.style.cssText = 'width:' + DW + 'px;height:' + DH + 'px;transform:scale(' + sc + ');transform-origin:0 0;position:absolute;left:' + ((vw - DW * sc) / 2) + 'px;top:' + ((vh - DH * sc) / 2) + 'px';
  }
  window.addEventListener('resize', fit);
  fit();
  render(false);
})();
