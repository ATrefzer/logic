'use strict';

/* ============================================================
   Station 5: Grenzfälle (Arrays, Indizes, Zaunpfähle)
   ============================================================ */
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
const sortedPick = k => shuffle(PRIMES).slice(0, k).sort((a, b) => a - b);
const fmtList = a => a.length ? '{ ' + a.join(', ') + ' }' : '{ } (leer)';
/* Loops: simulated, distractors come from the same loop with start or bound shifted by one */
const CMP = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b };
const LOOPS = [
  { startCode: '0', start: n => 0, op: '<=', rhsCode: 'arr.Length', rhs: n => n, step: 1, body: 'item' },
  { startCode: '1', start: n => 1, op: '<', rhsCode: 'arr.Length', rhs: n => n, step: 1, body: 'item' },
  { startCode: 'arr.Length', start: n => n, op: '>=', rhsCode: '0', rhs: n => 0, step: -1, body: 'item' },
  { startCode: 'arr.Length - 1', start: n => n - 1, op: '>', rhsCode: '0', rhs: n => 0, step: -1, body: 'item' },
  { startCode: 'arr.Length - 1', start: n => n - 1, op: '>=', rhsCode: '0', rhs: n => 0, step: -1, body: 'item' },
  { startCode: '0', start: n => 0, op: '<', rhsCode: 'arr.Length', rhs: n => n, step: 1, body: 'pair' },
  { startCode: '0', start: n => 0, op: '<', rhsCode: 'arr.Length - 1', rhs: n => n - 1, step: 1, body: 'pair' }
];
function simLoop(L, arr, dS, dR) {
  const n = arr.length;
  const rhs = L.rhs(n) + dR;
  const out = [], log = [], hits = [];
  let err = null;
  for (let i = L.start(n) + dS, g = 0; g < 30; i += L.step, g++) {
    const c = CMP[L.op](i, rhs);
    const entry = { i, cond: i + ' ' + L.op + ' ' + rhs, c };
    log.push(entry);
    if (!c) { break; }
    const bad = (L.body === 'pair' ? [i, i + 1] : [i]).find(k => k < 0 || k >= n);
    if (bad !== undefined) { err = bad; entry.err = bad; break; }
    const v = L.body === 'pair' ? arr[i + 1] - arr[i] : arr[i];
    out.push(v);
    hits.push(i);
    entry.v = v;
  }
  return { out, err, log, hits };
}
function loopText(r) {
  if (!r.out.length) { return r.err !== null ? 'sofort eine IndexOutOfRangeException' : 'keine Ausgabe'; }
  return r.out.join(' ') + (r.err !== null ? ', dann IndexOutOfRangeException' : '');
}
function makeLoop(L) {
  const arr = sortedPick(4);
  const res = simLoop(L, arr, 0, 0);
  const correct = loopText(res);
  const wrongs = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(d => loopText(simLoop(L, arr, d[0], d[1]))));
  const body = L.body === 'pair' ? 'Console.Write(arr[i + 1] - arr[i] + " ");' : 'Console.Write(arr[i] + " ");';
  const head = kw('for') + ' (' + kw('int') + ' i = ' + esc(L.startCode) + '; i ' + opS(esc(L.op)) + ' ' + esc(L.rhsCode) + '; i' + opS(L.step > 0 ? '++' : '--') + ')';
  return {
    top: cellsHtml(arr) + '<pre class="code">' + kw('int') + '[] arr = { ' + arr.join(', ') + ' };\n' + head + '\n{\n    ' + call(body) + '\n}</pre>',
    q: 'Was gibt die Schleife aus?',
    opts: textOpts(correct, wrongs),
    tags: ['SCHLEIFE'],
    explain: () => {
      const n = arr.length;
      const lines = res.log.map(e => {
        let act;
        if (!e.c) { act = 'Bedingung falsch, die Schleife endet.'; }
        else if (e.err !== undefined) { act = 'arr[' + e.err + '] gibt es nicht: IndexOutOfRangeException.'; }
        else { act = 'Ausgabe ' + (L.body === 'pair' ? 'arr[' + (e.i + 1) + '] - arr[' + e.i + '] = ' + e.v : 'arr[' + e.i + '] = ' + e.v); }
        return '<li><span class="expr mono">i = ' + e.i + ': ' + esc(e.cond) + ' → ' + esc(act) + '</span>' + lamp(e.c) + '</li>';
      });
      return '<p>arr.Length ist ' + n + ', gültige Indizes sind 0 bis ' + (n - 1) + '.</p>' +
        cellsHtml(arr, { hits: res.hits, numbered: true, ghost: res.err !== null ? res.err : undefined }) +
        '<div class="sub">Schritt für Schritt (Lampe: Schleifenbedingung)</div><ol class="steps">' + lines.join('') + '</ol>' +
        '<p class="concl">Ausgabe: ' + esc(correct) + '</p>';
    }
  };
}

/* C# indices and ranges */
const RANGES = [
  { expr: 'arr[^1]', kind: 'index', at: { v: 1, hat: true } },
  { expr: 'arr[^0]', kind: 'index', at: { v: 0, hat: true } },
  { expr: 'arr[1..3]', kind: 'range', from: { v: 1 }, to: { v: 3 } },
  { expr: 'arr[^2..]', kind: 'range', from: { v: 2, hat: true }, to: null },
  { expr: 'arr[..2]', kind: 'range', from: null, to: { v: 2 } },
  { expr: 'arr[2..^1]', kind: 'range', from: { v: 2 }, to: { v: 1, hat: true } }
];
const rangeOut = (arr, a, b) => a >= 0 && a <= b && b <= arr.length ? fmtList(arr.slice(a, b)) : 'ArgumentOutOfRangeException';
const indexOut = (arr, k) => k >= 0 && k < arr.length ? String(arr[k]) : 'IndexOutOfRangeException';
function makeRange(R) {
  const arr = sortedPick(5);
  const n = arr.length;
  const pos = (x, def) => x == null ? def : (x.hat ? n - x.v : x.v);
  const hatTxt = x => '^' + x.v + ' bedeutet arr.Length − ' + x.v + ' = ' + (n - x.v) + '.';
  let correct, wrongs, why, cellOpts;
  if (R.kind === 'index') {
    const k = pos(R.at);
    correct = indexOut(arr, k);
    wrongs = [k - 1, k + 1, R.at.v].map(j => indexOut(arr, j));
    why = (R.at.hat ? hatTxt(R.at) + ' ' : '') +
      (k < n ? 'arr[' + k + '] ist ' + arr[k] + '.' : 'Index ' + k + ' liegt hinter dem letzten Element. ^0 zeigt auf das Ende selbst, nicht auf ein Element.');
    cellOpts = k < n ? { sel: [k], hat: true } : { ghost: k, hat: true };
  } else {
    const a = pos(R.from, 0);
    const b = pos(R.to, n);
    correct = rangeOut(arr, a, b);
    wrongs = [[a, b + 1], [a + 1, b + 1], [a - 1, b], [a, b - 1]].map(d => rangeOut(arr, d[0], d[1]));
    const sel = [];
    for (let j = a; j < b; j++) { sel.push(j); }
    why = (R.from == null ? 'Ohne Start beginnt der Bereich bei 0. ' : R.from.hat ? 'Start: ' + hatTxt(R.from) + ' ' : '') +
      (R.to == null ? 'Ohne Ende läuft der Bereich bis arr.Length = ' + n + '. ' : R.to.hat ? 'Ende: ' + hatTxt(R.to) + ' ' : '') +
      'Der Bereich ' + a + '..' + b + ' beginnt bei Index ' + a + ' und hört vor Index ' + b + ' auf: ' + (sel.length ? 'Indizes ' + sel.join(', ') : 'nichts') + '.';
    cellOpts = { sel, hat: true };
  }
  return {
    top: cellsHtml(arr) + '<pre class="code">' + kw('int') + '[] arr = { ' + arr.join(', ') + ' };\n' + kw('var') + ' x = ' + esc(R.expr) + ';</pre>',
    q: 'Was ist <code>x</code>?',
    opts: textOpts(correct, shuffle(wrongs)),
    tags: ['RANGE'],
    explain: () => '<p>' + esc(why) + '</p>' + cellsHtml(arr, cellOpts) + '<p class="concl">x = ' + esc(correct) + '</p>'
  };
}

/* Counting, parameters and index shifts. Each generator returns a choice spec. */
const GRENZ_MC = [
  () => {
    const [L, s] = pick([[10, 2], [12, 3], [12, 2], [20, 4], [20, 5], [15, 3], [24, 4], [18, 3]]);
    const k = L / s;
    return {
      q: esc('Ein Gartenzaun ist ' + L + ' m lang. Alle ' + s + ' m steht ein Pfosten, auch an beiden Enden. Wie viele Pfosten brauchst du?'),
      opts: textOpts(k + 1, [k, k - 1]), tags: ['ZAUN'],
      explain: () => '<p>' + L + ' m : ' + s + ' m = ' + k + ' Abstände. Pfosten gibt es immer einen mehr als Abstände: ' + (k + 1) + '.</p><div class="fence">┃' + '━━━┃'.repeat(k) + '</div>'
    };
  },
  () => {
    const a = rnd(2, 20), k = rnd(2, 6), d = a + k;
    return {
      q: esc('Anreise am ' + a + '. Mai, Abreise am ' + d + '. Mai. Wie viele Nächte bezahlst du im Hotel?'),
      opts: textOpts(k, [k + 1, k - 1]), tags: ['ZAUN'],
      explain: () => '<p>Gezählt werden die Nächte zwischen den Tagen: ' + d + ' − ' + a + ' = ' + k + '. Mit An- und Abreisetag bist du ' + (k + 1) + ' Tage vor Ort. Nächte sind die Abstände, Tage die Pfosten.</p>'
    };
  },
  () => {
    const p = rnd(10, 40), q = p + rnd(5, 12);
    return {
      q: esc('Du sollst Seite ' + p + ' bis einschließlich Seite ' + q + ' lesen. Wie viele Seiten sind das?'),
      opts: textOpts(q - p + 1, [q - p, q - p + 2]), tags: ['ZAUN'],
      explain: () => '<p>' + q + ' − ' + p + ' = ' + (q - p) + ' zählt nur die Schritte von Seite zu Seite. Die erste Seite kommt dazu: ' + (q - p + 1) + '.</p>'
    };
  },
  () => {
    const a = rnd(2, 5), b = a + rnd(3, 6);
    return {
      top: '<pre class="code">' + cm('// Elemente von Index ' + a + ' bis einschließlich ' + b) + '\n' + kw('var') + ' part = list.GetRange(' + a + ', ' + cm('???') + ');</pre>',
      q: 'Was gehört an die Stelle von <code>???</code>?',
      opts: textOpts(b - a + 1, [b - a, b]), tags: ['PARAM', 'ZAUN'],
      explain: () => '<p>Der zweite Parameter von <code>GetRange(index, count)</code> ist die Anzahl, kein Endindex. Von Index ' + a + ' bis einschließlich ' + b + ' sind es ' + b + ' − ' + a + ' + 1 = ' + (b - a + 1) + ' Elemente.</p>'
    };
  },
  () => {
    const d = pick([{ s: 'CodeAnalyst', start: 4, len: 7 }, { s: 'user@example.com', start: 5, len: 7 }, { s: '2026-11-19', start: 5, len: 5 }]);
    const lit = t => '"' + t + '"';
    const variants = [d.s.substr(d.start, d.len), d.s.slice(d.start, d.len), d.s.substr(d.start - 1, d.len)];
    const sel = [];
    for (let j = d.start; j < d.start + d.len; j++) { sel.push(j); }
    return {
      top: '<pre class="code">' + kw('string') + ' s = ' + str(lit(d.s)) + ';\n' + kw('var') + ' part = s.Substring(' + d.start + ', ' + d.len + ');</pre>',
      q: 'Was steht in <code>part</code>?',
      opts: shuffle(variants.map((t, i) => ({ html: '<code>' + esc(lit(t)) + '</code>', ok: i === 0 }))), tags: ['PARAM'],
      explain: () => '<p><code>Substring(startIndex, length)</code> nimmt ab Index ' + d.start + ' genau ' + d.len + ' Zeichen. Der zweite Parameter ist eine Länge, kein Endindex.</p>' + cellsHtml(d.s.split(''), { sel })
    };
  },
  () => {
    const s = rnd(2, 4), c = s + rnd(1, 3);
    const seq = (a, b) => { const r = []; for (let j = a; j <= b; j++) { r.push(j); } return r.join(', '); };
    return {
      top: '<pre class="code">' + kw('var') + ' nums = Enumerable.Range(' + s + ', ' + c + ');</pre>',
      q: 'Welche Zahlen enthält <code>nums</code>?',
      opts: textOpts(seq(s, s + c - 1), [seq(s, c), seq(s, c - 1)]), tags: ['PARAM'],
      explain: () => '<p><code>Enumerable.Range(start, count)</code> liefert ' + c + ' Zahlen ab ' + s + ', also bis ' + (s + c - 1) + '. Der zweite Parameter ist auch hier eine Anzahl.</p>'
    };
  },
  () => {
    const ps = pick([10, 20, 25]), m = rnd(2, 5), good = ps * m;
    return {
      top: '<pre class="code">' + kw('int') + ' pageSize = ' + ps + ';\n' + kw('int') + ' pages = total / pageSize ' + opS('+') + ' 1;</pre>',
      q: 'Bei welchem Wert von <code>total</code> zeigt die Navigation eine leere Seite zu viel an?',
      opts: textOpts(good, [good - rnd(1, ps - 1), good + rnd(1, ps - 1)]), tags: ['PAGE'],
      explain: () => '<p>Bei total = ' + good + ' ergibt die Ganzzahl-Division genau ' + m + ', plus 1 sind ' + (m + 1) + ' Seiten. Nötig sind nur ' + m + '. Bei den anderen Werten bleibt ein Rest, dann ist das + 1 richtig. Für alle Fälle passt <code>(total + pageSize - 1) / pageSize</code>.</p>'
    };
  },
  () => {
    let list = [], res = [], log = [];
    for (let g = 0; g < 200; g++) {
      list = Array.from({ length: rnd(5, 6) }, () => rnd(1, 19));
      res = list.slice();
      log = [];
      for (let i = 0; i < res.length; i++) {
        const v = res[i];
        if (v % 2 === 0) { res.splice(i, 1); log.push({ i, v, removed: true, skipped: res[i] }); }
        else { log.push({ i, v, removed: false }); }
      }
      if (res.some(x => x % 2 === 0)) { break; }
    }
    const intended = list.filter(x => x % 2 !== 0);
    const pre = '<pre class="code">' + cm('// alle geraden Zahlen entfernen') + '\n' + kw('var') + ' list = ' + kw('new') + ' List&lt;' + kw('int') + '&gt; { ' + list.join(', ') + ' };\n' +
      kw('for') + ' (' + kw('int') + ' i = 0; i ' + opS('&lt;') + ' list.Count; i' + opS('++') + ')\n{\n    ' + kw('if') + ' (list[i] ' + opS('%') + ' 2 ' + opS('==') + ' 0)\n    {\n        ' + call('list.RemoveAt(i);') + '\n    }\n}</pre>';
    return {
      top: pre,
      q: 'Was steht danach in <code>list</code>?',
      opts: textOpts(fmtList(res), [fmtList(intended), 'ArgumentOutOfRangeException']), tags: ['REMOVE'],
      explain: () => '<div class="sub">Schritt für Schritt</div><ol class="steps">' + log.map(e => '<li><span class="expr mono">' + esc(
        'i = ' + e.i + ': list[' + e.i + '] = ' + e.v + (e.removed
          ? ' ist gerade → RemoveAt(' + e.i + ').' + (e.skipped !== undefined ? ' Die ' + e.skipped + ' rutscht auf Index ' + e.i + ' und wird übersprungen.' : '')
          : ' ist ungerade, bleibt.')) + '</span></li>').join('') + '</ol>' +
        '<p class="concl">Ergebnis: ' + esc(fmtList(res)) + '</p>'
    };
  }
];

const GRENZ = {
  title: 'Grenzfälle',
  tag: 'Station 5 · Bonus',
  blurb: 'Arrays, Indizes und Zaunpfähle. Einer zu viel, einer zu wenig oder genau richtig?',
  sample: 'for (int i = 0; i <= arr.Length; i++)',
  size: 10,
  roundInfo: () => 'Pro Runde 10 von ' + (LOOPS.length + RANGES.length + GRENZ_MC.length) + ' Aufgaben, die Zahlen sind jedes Mal neu',
  build() {
    const loops = draw('grenzLoop', LOOPS, 4).map(makeLoop);
    const ranges = draw('grenzRange', RANGES, 2).map(makeRange);
    const mcs = draw('grenzMc', GRENZ_MC, 4).map(g => g());
    return [loops[0], mcs[0], ranges[0], loops[1], mcs[1], loops[2], ranges[1], mcs[2], loops[3], mcs[3]];
  },
  render(it, el) { renderChoice(el, it); }
};

MODES.grenz = GRENZ;
