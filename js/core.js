'use strict';

/* Shared building blocks. Stations add themselves to MODES; the home page shows them in script order. */
const MODES = {};
/* Name and text of a tip. An unknown tag must not break the feedback, so it only warns. */
function tag(t) {
  if (!TAGS[t]) { console.warn('Unknown tip tag: ' + t); }
  return TAGS[t] || [t, ''];
}

/* ---------- helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const byTier = (a, b) => a.tier - b.tier;

/* ---------- logic engine ---------- */
const at = k => ({ t: 'var', k });
const not = a => ({ t: 'not', a });
const and = (...a) => ({ t: 'and', a });
const or = (...a) => ({ t: 'or', a });
const imp = (a, b) => ({ t: 'imp', a, b });
const xor = (a, b) => ({ t: 'xor', a, b });
const iff = (a, b) => ({ t: 'iff', a, b });

function kids(n) {
  if (n.t === 'var') { return []; }
  if (n.t === 'not') { return [n.a]; }
  if (n.t === 'and' || n.t === 'or') { return n.a; }
  return [n.a, n.b];
}
function ev(n, e) {
  switch (n.t) {
    case 'var': return !!e[n.k];
    case 'not': return !ev(n.a, e);
    case 'and': return n.a.every(c => ev(c, e));
    case 'or': return n.a.some(c => ev(c, e));
    case 'imp': return !ev(n.a, e) || ev(n.b, e);
    case 'xor': return ev(n.a, e) !== ev(n.b, e);
    case 'iff': return ev(n.a, e) === ev(n.b, e);
  }
}
function varsOf(n, out) {
  out = out || [];
  if (n.t === 'var') { if (!out.includes(n.k)) { out.push(n.k); } }
  else { kids(n).forEach(c => varsOf(c, out)); }
  return out;
}
function steps(n, out) {
  out = out || [];
  kids(n).forEach(c => steps(c, out));
  const s = JSON.stringify(n);
  if (!out.some(o => JSON.stringify(o) === s)) { out.push(n); }
  return out;
}
function sampleEnv(ast, target) {
  const ks = varsOf(ast);
  let e = {};
  for (let i = 0; i < 400; i++) {
    e = {};
    ks.forEach(k => { e[k] = Math.random() < 0.5; });
    if (ev(ast, e) === target) { return e; }
  }
  return e;
}
function allEnvs(keys) {
  const out = [];
  const n = keys.length;
  for (let m = 0; m < (1 << n); m++) {
    const e = {};
    keys.forEach((k, i) => { e[k] = !((m >> (n - 1 - i)) & 1); });
    out.push(e);
  }
  return out;
}
function counterexample(a, b) {
  const ks = varsOf(b, varsOf(a));
  return allEnvs(ks).find(e => ev(a, e) !== ev(b, e)) || null;
}

/* natural-language structure */
const isCompound = n => n.t !== 'var' && !(n.t === 'not' && n.a.t === 'var');
function nat(n, V) {
  const op = s => '<span class="op">' + s + '</span>';
  const w = c => isCompound(c) ? '<span class="paren">(</span>' + nat(c, V) + '<span class="paren">)</span>' : nat(c, V);
  switch (n.t) {
    case 'var': return '<span class="atom">' + esc(V[n.k].pos) + '</span>';
    case 'not': return n.a.t === 'var' ? '<span class="atom">' + esc(V[n.a.k].neg) + '</span>' : op('NICHT') + ' ' + w(n.a);
    case 'and': return n.a.map(w).join(' ' + op('UND') + ' ');
    case 'or': return n.a.map(w).join(' ' + op('ODER') + ' ');
    case 'imp': return op('WENN') + ' ' + w(n.a) + ' ' + op('DANN') + ' ' + w(n.b);
    case 'xor': return op('ENTWEDER') + ' ' + w(n.a) + ' ' + op('ODER') + ' ' + w(n.b);
    case 'iff': return w(n.a) + ' ' + op('GENAU DANN, WENN') + ' ' + w(n.b);
  }
}

/* C# rendering */
const PREC = { var: 9, not: 8, iff: 6, xor: 5, and: 3, or: 2 };
const isBin = t => t === 'and' || t === 'or' || t === 'xor' || t === 'iff';
function code(n, V, min) {
  const op = s => '<span class="op">' + s + '</span>';
  const atom = k => '<span class="id">' + esc(V[k].code) + '</span>';
  const w = (c, p) => {
    const need = isBin(c.t) && (PREC[c.t] < PREC[p.t] || c.t === 'xor' || c.t === 'iff' || (!min && c.t !== p.t));
    return need ? '(' + code(c, V, min) + ')' : code(c, V, min);
  };
  switch (n.t) {
    case 'var': return atom(n.k);
    case 'not':
      if (n.a.t === 'var' && !V[n.a.k].complex) { return op('!') + atom(n.a.k); }
      if (n.a.t === 'not') { return op('!') + code(n.a, V, min); }
      return op('!') + '(' + code(n.a, V, min) + ')';
    case 'and': return n.a.map(c => w(c, n)).join(' ' + op('&amp;&amp;') + ' ');
    case 'or': return n.a.map(c => w(c, n)).join(' ' + op('||') + ' ');
    case 'xor': return w(n.a, n) + ' ' + op('^') + ' ' + w(n.b, n);
    case 'iff': return w(n.a, n) + ' ' + op('==') + ' ' + w(n.b, n);
    case 'imp': return code(or(not(n.a), n.b), V, min);
  }
}

const lamp = v => '<span class="lamp ' + (v ? 'on-true' : 'on-false') + '"><i></i>' + (v ? 'wahr' : 'falsch') + '</span>';
function stepList(ast, render, env, mono) {
  const list = steps(ast);
  return '<ol class="steps">' + list.map((n, i) =>
    '<li' + (i === list.length - 1 ? ' class="top"' : '') + '><span class="expr' + (mono ? ' mono' : '') + '">' + render(n) + '</span>' + lamp(ev(n, env)) + '</li>'
  ).join('') + '</ol>';
}
function truthTable(keys, label, cols, opts) {
  opts = opts || {};
  const fmt = opts.fmt || (v => v ? '<span class="w">W</span>' : '<span class="f">F</span>');
  const hl = opts.highlight;
  let h = '<div class="ttwrap"><table class="tt"><thead><tr>' + keys.map(k => '<th>' + label(k) + '</th>').join('') + cols.map(c => '<th>' + c.label + '</th>').join('') + '</tr></thead><tbody>';
  allEnvs(keys).forEach(e => {
    const isHl = hl && keys.every(k => !!hl[k] === e[k]);
    const ref = ev(cols[0].ast, e);
    h += '<tr' + (isHl ? ' class="hl"' : '') + '>' + keys.map(k => '<td>' + (e[k] ? '<span class="w">W</span>' : '<span class="f">F</span>') + '</td>').join('');
    cols.forEach((c, i) => {
      const v = ev(c.ast, e);
      const diff = opts.diff && i > 0 && v !== ref;
      h += '<td' + (diff ? ' class="diff"' : '') + '>' + fmt(v) + '</td>';
    });
    h += '</tr>';
  });
  return h + '</tbody></table></div>';
}

/* Rounds draw from a shuffled deck per pool, like a stack of cards: each round takes the next k,
   and only an exhausted deck is reshuffled. So nothing repeats until the whole pool has been seen.
   Decks hold pool indices and survive a reload; indices that no longer fit the pool are dropped. */
const DECK_KEY = 'wenn-und-aber-decks';
let DECKS = {};
try { DECKS = JSON.parse(localStorage.getItem(DECK_KEY)) || {}; } catch (e) { DECKS = {}; }
function draw(key, pool, k) {
  let deck = (DECKS[key] || []).filter((i, j, a) => Number.isInteger(i) && i >= 0 && i < pool.length && a.indexOf(i) === j);
  if (deck.length < k) {
    const rest = deck;
    deck = rest.concat(shuffle(pool.map((_, i) => i).filter(i => !rest.includes(i))));
  }
  DECKS[key] = deck.slice(k);
  try { localStorage.setItem(DECK_KEY, JSON.stringify(DECKS)); } catch (e) { /* storage unavailable */ }
  return deck.slice(0, k).map(i => pool[i]);
}

function tipHtml(tags) {
  const uniq = [...new Set(tags)];
  return '<div class="tip">' + uniq.map(t => '<div><b>' + esc(tag(t)[0]) + ':</b> ' + esc(tag(t)[1]) + '</div>').join('') + '</div>';
}

/* ---------- code colouring ---------- */
const kw = s => '<span class="kw">' + s + '</span>';
const call = s => '<span class="call">' + esc(s) + '</span>';
const cm = s => '<span class="cm">' + esc(s) + '</span>';
const str = s => '<span class="str">' + esc(s) + '</span>';
const opS = s => '<span class="op">' + s + '</span>';

/* ---------- puzzle parts ---------- */
function pairsHtml(pairs) {
  return '<table>' + pairs.map(([n, v]) => {
    const cls = v === 'true' ? 'v-true' : v === 'false' ? 'v-false' : '';
    return '<tr><td>' + esc(n) + '</td><td class="eq">=</td><td class="' + cls + '">' + esc(v) + '</td></tr>';
  }).join('') + '</table>';
}

/* Generic multiple choice: spec = { top, q (html), opts: [{ html, ok }], tags, explain(chosenIndex) -> html } */
function renderChoice(el, spec) {
  el.innerHTML = (spec.top || '') + '<p class="q">' + spec.q + '</p><div class="opts">' +
    spec.opts.map((o, i) => '<button class="opt" data-i="' + i + '"><span class="num">' + (i + 1) + '</span><span class="opt-body">' + o.html + '</span></button>').join('') + '</div>';
  const choose = i => {
    if (S.answered) { return; }
    const ci = spec.opts.findIndex(o => o.ok);
    $$('.opt', el).forEach((b, j) => {
      b.disabled = true;
      if (j === ci) { b.classList.add('is-right'); }
      else if (j === i) { b.classList.add('is-wrong'); }
    });
    resolve(i === ci, spec.explain(i), spec.tags);
  };
  $$('.opt', el).forEach(b => { b.onclick = () => choose(+b.dataset.i); });
  spec.opts.forEach((_, i) => { S.keys[String(i + 1)] = () => choose(i); });
}

const textOpts = (correct, wrongs) => shuffle([{ html: esc(correct), ok: true }].concat(
  [...new Set(wrongs.map(String))].filter(w => w !== String(correct)).slice(0, 3).map(w => ({ html: esc(w), ok: false }))));

/* Row of array cells. o.hits: visited indices in order, o.numbered: show visit order,
   o.sel: highlighted indices, o.ghost: an index outside the array, o.hat: show ^ indices too */
function cellsHtml(arr, o) {
  o = o || {};
  const n = arr.length;
  const hits = o.hits || [];
  const sel = o.sel || [];
  const ixHtml = i => '<div class="ix">' + i + '</div>' + (o.hat ? '<div class="ix hat">^' + (n - i) + '</div>' : '');
  const ghost = i => '<div class="cell ghost"><div class="val">✗</div>' + ixHtml(i) + '</div>';
  let h = '';
  if (o.ghost !== undefined && o.ghost < 0) { h += ghost(o.ghost); }
  arr.forEach((v, i) => {
    const ord = hits.indexOf(i);
    const on = ord >= 0 || sel.includes(i);
    h += '<div class="cell' + (on ? ' hit' : '') + '">' + (ord >= 0 && o.numbered ? '<span class="ord">' + (ord + 1) + '</span>' : '') +
      '<div class="val">' + esc(v) + '</div>' + ixHtml(i) + '</div>';
  });
  if (o.ghost !== undefined && o.ghost >= n) { h += ghost(o.ghost); }
  return '<div class="cells">' + h + '</div>';
}
