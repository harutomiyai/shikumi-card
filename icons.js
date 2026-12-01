// カードの絵：小さな島に、立体ドットの物をのせる。
(function () {
  'use strict';
  var W = 14, H = 7, ZH = 11, CX = 60, CY = 16;
  function P(x, y, z) { return [CX + (x - y) * W, CY + (x + y) * H - z * ZH]; }
  function pt(a) { return a[0].toFixed(1) + ',' + a[1].toFixed(1); }
  function poly(p, f) { return '<polygon points="' + p.map(pt).join(' ') + '" fill="' + f + '" stroke="' + f + '" stroke-width=".6" stroke-linejoin="round"/>'; }
  function rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mixc(h, t, a) { var c = rgb(h); return 'rgb(' + c.map(function (v, i) { return Math.round(v + (t[i] - v) * a); }).join(',') + ')'; }
  function B(x, y, z, w, d, h, c) {
    var top = mixc(c, [255, 255, 255], 0.3), right = mixc(c, [40, 20, 70], 0.16);
    return poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], c) +
      poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], right) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top);
  }
  function QZ(z, x0, x1, y0, y1, f) { return poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], f); }
  function QY(y, x0, x1, z0, z1, f) { return poly([P(x0, y, z1), P(x1, y, z1), P(x1, y, z0), P(x0, y, z0)], f); }

  var C = { blue: '#3a74e0', lb: '#a9c6ff', green: '#2fae6a', orange: '#f0902a', red: '#d63a3a', yellow: '#ffd23f', white: '#ffffff', gray: '#a7b3cc', dark: '#34406a', brown: '#c68642', pink: '#f08cae', cream: '#fff1cc', purple: '#8c6fd6' };
  var TILE = { screen: '#bcd3ff', data: '#bdeccf', proc: '#ffd9a8', inc: '#7a6aa0', neutral: '#d6d0ee' };
  var BG = { screen: '#e3edff', data: '#e0f6ea', proc: '#fff0dc', inc: '#4a3e66', neutral: '#eeeaf9' };

  function person(x, y, shirt, pants, hair) {
    return B(x - .3, y - .1, 0, .25, .3, .7, pants) + B(x + .05, y - .1, 0, .25, .3, .7, pants) +
      B(x - .35, y - .2, .7, .7, .5, .9, shirt) + B(x - .28, y - .17, 1.6, .56, .44, .5, '#f2c9a0') +
      B(x - .3, y - .2, 2.0, .6, .5, .22, hair) + QY(y + .27, x - .18, x - .06, 1.82, 1.94, '#1b1410') + QY(y + .27, x + .06, x + .18, 1.82, 1.94, '#1b1410');
  }

  var ART = {
    screen: function () { return B(1.25, 1.25, 0, .5, .5, .35, C.gray) + B(.75, 1.0, .35, 1.5, .4, 1.4, C.dark) + QY(1.4, .85, 2.15, .55, 1.6, C.lb) + QY(1.4, .95, 1.8, 1.2, 1.35, C.white) + QY(1.4, .95, 1.5, .9, 1.05, C.white) + QY(1.4, .95, 1.9, .65, .8, C.yellow); },
    login: function () { return B(.9, .9, 0, 1.2, 1.2, 1.0, C.yellow) + B(1.0, 1.2, 1.0, .25, .3, .7, C.gray) + B(1.75, 1.2, 1.0, .25, .3, .7, C.gray) + B(1.0, 1.2, 1.7, 1.0, .3, .25, C.gray) + QY(2.1, 1.35, 1.65, .35, .75, C.dark); },
    chart: function () { return B(.3, 1.1, 0, .5, .6, .8, C.blue) + B(.9, 1.1, 0, .5, .6, 1.4, C.green) + B(1.5, 1.1, 0, .5, .6, 1.1, C.orange) + B(2.1, 1.1, 0, .5, .6, 1.9, C.pink); },
    map: function () { return B(.4, .4, 0, 2.2, 2.2, .15, C.cream) + QZ(.17, .6, 2.4, 1.3, 1.5, C.lb) + QZ(.17, 1.5, 1.7, .6, 1.5, C.lb) + B(1.35, 1.35, .15, .3, .3, .8, C.red) + B(1.15, 1.15, .95, .7, .7, .6, C.red) + B(1.4, 1.4, 1.3, .2, .2, .2, C.white); },
    plus: function () { return B(.7, .7, 0, 1.6, 1.6, 1.2, C.brown) + QZ(1.2, 1.0, 2.0, 1.35, 1.65, C.white) + QZ(1.2, 1.35, 1.65, 1.0, 2.0, C.white); },
    star: function () { return B(1.2, 1.2, 0, .6, .6, .3, C.gray) + B(1.35, 1.35, .3, .3, .3, 1.5, C.yellow) + B(.85, 1.35, .9, 1.3, .3, .35, C.yellow) + B(1.05, 1.35, 1.4, .9, .3, .3, C.yellow); },
    people: function () { return person(1.5, 1.4, C.blue, C.dark, '#4a2c1a'); },
    ticket: function () { return B(.5, .5, 0, 2.0, 1.2, .3, C.yellow) + B(.7, .8, .3, 2.0, 1.2, .3, '#ffb627') + B(.9, 1.1, .6, 1.6, 1.1, .3, C.yellow) + QY(2.2, 1.0, 1.2, .62, .85, C.dark) + QY(2.2, 1.5, 2.3, .65, .75, '#e8a800'); },
    stock: function () { return B(.4, .4, 0, 1, 1, 1, C.orange) + B(1.6, .4, 0, 1, 1, 1, C.orange) + B(.4, 1.6, 0, 1, 1, 1, C.orange) + B(1.6, 1.6, 0, 1, 1, 1, C.orange) + B(1.0, 1.0, 1, 1, 1, 1, C.yellow); },
    list: function () { return B(.5, .5, 0, 2, 2, .3, C.blue) + B(.5, .5, .3, 2, 2, .3, C.white) + B(.5, .5, .6, 2, 2, .3, C.lb) + QZ(.92, .8, 2.2, .85, 1.0, C.gray) + QZ(.92, .8, 2.2, 1.3, 1.45, C.gray) + QZ(.92, .8, 1.6, 1.75, 1.9, C.gray); },
    seat: function () { var s = '', i, j; for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) s += B(.35 + i * .8, .35 + j * .8, 0, .6, .6, .5 + ((i + j) % 2) * .3, (i + j) % 2 ? C.pink : C.purple); return s; },
    cart: function () { return B(.6, .6, 0, 1.8, 1.8, .8, C.brown) + B(.9, .9, .8, .55, .55, .6, C.red) + B(1.5, 1.1, .8, .55, .55, .95, C.green) + B(1.2, 1.6, .8, .5, .5, .5, C.yellow); },
    box: function () { return B(.7, .7, 0, 1.6, 1.6, 1.3, C.brown) + QZ(1.3, 1.35, 1.65, .7, 2.3, C.cream) + QY(2.3, 1.35, 1.65, 0, 1.3, C.cream); },
    calendar: function () { return B(.6, 1.0, 0, 1.8, 1.0, 1.4, C.white) + B(.6, 1.0, 1.4, 1.8, 1.0, .3, C.red) + QY(2.0, .85, 1.05, .6, .8, C.gray) + QY(2.0, 1.25, 1.45, .6, .8, C.gray) + QY(2.0, 1.65, 1.85, .6, .8, C.gray) + QY(2.0, .85, 1.05, .2, .4, C.pink); },
    house: function () { return B(.6, .6, 0, 1.8, 1.8, 1.2, C.cream) + B(.5, .5, 1.2, 2, 2, .4, C.red) + B(.8, .8, 1.6, 1.4, 1.4, .4, C.red) + QY(2.4, 1.3, 1.7, 0, .7, C.brown); },
    calc: function () { var s = B(.7, .5, 0, 1.6, 2.0, .5, C.dark) + QZ(.5, .9, 2.1, .7, 1.1, C.lb), i, j, cols = [C.orange, C.gray, C.gray]; for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) s += B(.95 + i * .45, 1.3 + j * .5, .5, .3, .3, .1, j === 1 && i === 2 ? C.orange : C.gray); return s; },
    check: function () { var s = '', i, j; for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) { if (i === 1 && j === 1) continue; s += B(.4 + i * .6, .4 + j * .6, .4, .55, .55, .45, C.blue); } return s + B(2.2, 2.2, .3, .4, .4, .4, C.brown) + B(2.55, 2.55, .3, .3, .3, .4, C.brown); },
    ledger: function () { return B(.6, .7, 0, 1.8, 1.6, .5, '#8a5a2f') + B(.7, .8, .5, 1.6, 1.4, .2, C.white) + QZ(.72, .9, 2.1, 1.05, 1.15, C.gray) + QZ(.72, .9, 2.1, 1.5, 1.6, C.gray) + B(2.0, .8, .75, .15, 1.2, .15, C.red); },
    minus: function () { return B(.4, .9, 0, 1, 1, 1, C.orange) + B(.4, .9, 1, 1, 1, 1, C.orange) + B(1.9, 1.3, .7, .7, .7, .7, '#e6ebf5') + QZ(1.4, 2.0, 2.5, 1.55, 1.65, C.red); },
    link: function () { return B(.3, 1.0, 0, .9, .9, .9, C.blue) + B(1.2, 1.2, .3, .6, .4, .3, C.gray) + B(1.8, 1.0, 0, .9, .9, .9, C.green); },
    trash: function () { return B(.9, .9, 0, 1.2, 1.2, 1.2, C.gray) + B(.8, .8, 1.2, 1.4, 1.4, .2, C.dark) + B(1.35, 1.35, 1.4, .3, .3, .2, C.dark) + QY(2.1, 1.1, 1.2, .2, 1.0, C.white) + QY(2.1, 1.5, 1.6, .2, 1.0, C.white); },
    palette: function () { return B(1.4, .4, 0, .9, .9, .9, C.blue) + B(.4, .5, 0, .9, .9, .9, C.red) + B(.9, 1.5, 0, .9, .9, .9, C.yellow); },
    mail: function () { return B(.5, .8, 0, 2, 1.4, .6, C.white) + poly([P(.5, .8, .6), P(2.5, .8, .6), P(1.5, 1.5, .6)], '#ffd6d6') + QZ(.62, 2.0, 2.4, 1.6, 2.0, C.red); },
    truck: function () { return B(.4, .9, .3, 1.4, 1.2, 1.0, C.white) + B(1.8, .9, .3, .8, 1.2, .7, C.blue) + B(.6, 2.0, 0, .4, .25, .35, C.dark) + B(1.9, 2.0, 0, .4, .25, .35, C.dark) + QY(2.1, 2.0, 2.4, .8, 1.0, C.lb); },
    undo: function () { return B(1.0, 1.15, 0, 1.6, .5, .35, C.orange) + B(.35, .95, 0, .65, .9, .35, C.orange) + B(2.2, 1.65, 0, .4, .5, .35, C.orange); },
    idle: function () { return B(1.0, 1.0, 0, 1, 1, 1, C.gray) + B(2.1, 1.0, 1.2, .35, .35, .35, C.lb) + B(2.4, 1.0, 1.7, .3, .3, .3, C.lb); },
    bolt: function () { return B(1.0, 1.2, .1, .7, .6, .5, C.yellow) + B(1.2, 1.2, .6, 1.1, .6, .5, C.yellow) + B(1.2, 1.2, 1.1, .7, .6, .5, C.yellow) + B(1.6, 1.2, 1.6, .7, .6, .5, C.yellow); }
  };

  var MAP = {
    '購入画面': 'screen', 'カゴの画面': 'cart', '予約画面': 'calendar', 'ログイン画面': 'login', '売上グラフ画面': 'chart', '売上集計画面': 'chart',
    '会場の地図画面': 'map', '商品登録画面': 'plus', 'レビュー投稿画面': 'star', 'スタッフ紹介画面': 'people',
    'チケットの情報': 'ticket', '残り枚数': 'stock', '閲覧履歴': 'list', '会場の座席表': 'seat', 'カゴの中身': 'cart', '商品の情報': 'box', '在庫数': 'stock',
    '広告の表示回数': 'chart', '時間の枠': 'calendar', '予約の一覧': 'list', '店の外観写真': 'house', 'スタッフの年齢': 'people',
    '人数 × 値段': 'calc', '人数 ÷ 値段': 'calc', '残り枚数 × 値段': 'calc', '値段を引いて、個数をかける': 'calc', '値段を足す': 'calc', '個数だけ数える': 'stock',
    '残り枚数の確認': 'check', '在庫の確認': 'check', '同じ枠の予約を探す': 'check', '会員ランクの判定': 'star', '前回の購入の削除': 'trash', '閲覧履歴を全部消す': 'trash',
    '送料の計算': 'truck', 'クーポンの発行': 'mail', '予約の数を平均する': 'chart', '枠の数を足す': 'calc', '予約者と枠を結ぶ': 'link', '全員に宣伝を送る': 'mail', '料金の値引き': 'star',
    '注文を保存': 'ledger', '予約を保存': 'ledger', '残りを減らす': 'minus', '在庫を減らす': 'minus', '枠を「埋まり」にする': 'minus',
    '画面の色を保存': 'palette', 'おすすめ商品を更新': 'star', 'アクセス数を保存': 'chart',
    '保存した内容をすべて取り消す': 'undo', '注文だけ残して、先へ進む': 'ledger', '予約だけ残して、先へ進む': 'ledger', '何もしない': 'idle'
  };
  var DEFAULT = { screen: 'screen', data: 'stock', proc: 'calc', inc: 'bolt', neutral: 'idle' };

  window.Icons = {
    bg: function (kind) { return BG[kind] || BG.neutral; },
    svg: function (name, kind) {
      var key = MAP[name] || name; if (!ART[key]) key = DEFAULT[kind] || 'idle';
      var tile = B(0, 0, -.55, 3, 3, .55, TILE[kind] || TILE.neutral);
      return '<svg class="ico" viewBox="0 0 120 76" shape-rendering="geometricPrecision" aria-hidden="true">' + tile + ART[key]() + '</svg>';
    }
  };
})();
