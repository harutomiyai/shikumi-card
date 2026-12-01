#!/usr/bin/env python3
"""しくみカードの見た目の自己点検。
本人の指摘の傾向（vault: アプリ/好みと指示の傾向.md）を、数えられる規則にしたもの。
使い方: ~/.claude/venvs/office/bin/python tools/design-lint.py [--shots 出力フォルダ]
全画面（ホーム・質問・正解・不正解・トラブル・設計メモ・あそびかた）を1366x768で開き、違反を出す。
違反0になるまで直してから、本人に見せる。"""
import sys, os, json
from playwright.sync_api import sync_playwright

URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None

JS = r'''
() => {
  const out = [];
  const RADII = new Set(['0px', '4px', '6px']);
  const sel = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const c = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.');
    if (c) s += '.' + c;
    const t = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 14);
    return s + (t ? '「' + t + '」' : '');
  };
  const parseC = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const bgOf = el => { // 背景を上へたどって重ねる
    let layers = [];
    for (let e = el; e; e = e.parentElement) {
      const c = parseC(getComputedStyle(e).backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= .99) break; }
    }
    let base = { r: 255, g: 217, b: 138 }; // body 既定
    for (let i = layers.length - 1; i >= 0; i--) { const c = layers[i]; base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }; }
    return base;
  };
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
  const all = [...document.querySelectorAll('body *')].filter(el => !el.closest('svg') && el.tagName !== 'SCRIPT' && vis(el));
  const texts = [];
  for (const el of all) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const bw = ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(cs['border' + s + 'Width']) || 0);
    const hasBorder = bw.filter(w => w >= 2).length >= 2; // 2辺以上に太い枠＝囲み枠
    const sh = cs.boxShadow !== 'none' ? cs.boxShadow : '';
    const outer = sh.split(/,(?![^(]*\))/).filter(s => s.trim() && !/inset/.test(s));
    // R1: 枠と影の両方
    if (hasBorder && outer.length && el.tagName !== 'TEXTAREA') out.push(['R1 枠と影の両方（浮いて見える）', sel(el)]);
    // R8: ぼかし影
    if (outer.some(s => { const n = s.replace(/rgba?\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat); return n[2] > 0; })) out.push(['R8 ぼかした影（AIっぽい）', sel(el)]);
    // R2: 角丸がそろっていない
    const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => cs['border' + k + 'Radius']);
    const hasBg = (parseC(cs.backgroundColor) || { a: 0 }).a > 0 || hasBorder || outer.length;
    if (hasBg) for (const rr of rad) if (!RADII.has(rr) && !/%$/.test(rr) && parseFloat(rr) < 400 && !(parseFloat(rr) >= 10 && (el.tagName === 'BUTTON' || el.classList.contains('card') || el.classList.contains('app') || el.classList.contains('band')))) { out.push(['R2 角丸がそろっていない ' + rr, sel(el)]); break; }
    // R3: 押せる物が小さい
    if ((el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') && (r.height < 30 || r.width < 30)) out.push(['R3 押せる物が小さい ' + Math.round(r.width) + 'x' + Math.round(r.height), sel(el)]);
    // R6: 書体
    if (el.childNodes && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
      if (!/DotGothic16/.test(cs.fontFamily)) out.push(['R6 書体がドットではない', sel(el)]);
      // R4: 文字がはみ出す・切れる
      if (el.scrollWidth > el.clientWidth + 2 && cs.display !== 'inline') out.push(['R4 文字がはみ出す', sel(el)]);
      // R7: 文字のコントラスト
      const fg = parseC(cs.color); if (fg) {
        const bg = bgOf(el); const L1 = lum(fg), L2 = lum(bg); const cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
        const fs = parseFloat(cs.fontSize); if (!el.classList.contains('signtxt') && cr < (fs >= 18 ? 3 : 4.5)) out.push(['R7 文字が読みにくい 比' + cr.toFixed(1), sel(el)]);
      }
      texts.push({ el, r });
    }
    // 画面の外
    if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1) { if (!el.closest('.tut') && !el.closest('.scene') && !el.closest('.hand')) out.push(['R5 画面の外にはみ出す', sel(el)]); }
  }
  // R5: 文字どうしの重なり
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    if (a.el.closest('.scene') || b.el.closest('.scene')) continue;
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 4 && y > 4) out.push(['R5 文字が重なる', sel(a.el) + ' × ' + sel(b.el)]);
  }
  // R10: 中身が枠で切れている
  for (const el of document.querySelectorAll('.table, .rail, .cap, .bp, .bpc, .fb, .sheet, .hand .card, .app')) {
    if (!vis(el)) continue; const cs = getComputedStyle(el);
    if (el.scrollHeight > el.clientHeight + 3 && cs.overflowY !== 'visible') out.push(['R10 中身が枠で切れている', sel(el)]);
    const r = el.getBoundingClientRect();
    for (const c of el.querySelectorAll('*')) { if (!vis(c) || c.closest('svg')) continue; const q = c.getBoundingClientRect(); if (cs.overflow !== 'visible' && (q.bottom > r.bottom + 3 || q.right > r.right + 3) ) { out.push(['R10 中身が枠からはみ出す', sel(c) + ' in ' + sel(el)]); break; } }
  }
  // R9: 縦に1画面を超える（スクロール）
  if (document.documentElement.scrollHeight > innerHeight + 2) out.push(['R9 1画面に収まらない', document.documentElement.scrollHeight + 'px']);
  const seen = new Set(); return out.filter(v => { const k = v.join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
}
'''

def main():
    total = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1366, 'height': 768})
        pg.add_init_script("localStorage.setItem('shikumi-tut','1')")
        pg.goto(URL); pg.wait_for_timeout(800)
        apps = pg.evaluate('window.APPS'); app = apps[0]
        def check(name):
            nonlocal total
            pg.wait_for_timeout(700)
            v = pg.evaluate(JS)
            total += len(v)
            print(f'■ {name}: {len(v)}件')
            for rule, where in v[:40]: print(f'   {rule}  ←  {where}')
            if SHOTS:
                os.makedirs(SHOTS, exist_ok=True)
                pg.screenshot(path=f'{SHOTS}/{name}.png')
        check('01_ホーム')
        pg.click('[data-id=ticket]'); check('02_質問')
        pg.click('button.card >> nth=0'); check('03_カードを選んだ')
        pg.click('#decide'); check('04_不正解')
        st0 = app['steps'][0]
        pg.click('button.card[aria-pressed=true]')
        for i, st in enumerate(app['steps']):
            for c in st['cards']:
                if c.get('ok'): pg.click(f'button.card:has-text("{c["t"]}") >> nth=0')
            pg.click('#decide')
            if i == 2: check('05_正解')
            pg.click('[data-act=next]')
        check('06_トラブル発生')
        pg.click('[data-act=towrap]'); check('06b_セットにする')
        tx = [c['t'] for s in app['steps'] for c in s['cards'] if c.get('tx')]
        for t in tx: pg.click(f'button.chip:has-text("{t}")')
        pg.click('#decide'); check('07_囲んだ')
        pg.click('[data-act=tofail]')
        pg.click('button.card:has-text("保存した内容をすべて取り消す")'); pg.click('#decide'); check('08_直し方')
        pg.click('[data-act=tomemo]'); check('09_メモ')
        pg.click('#how'); pg.wait_for_timeout(300); check('10_あそびかた')
        b.close()
    print(f'\n合計 {total}件')
    sys.exit(1 if total else 0)

main()
