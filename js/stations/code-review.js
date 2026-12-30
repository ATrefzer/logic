'use strict';

/* ============================================================
   Station 2: Code-Review
   ============================================================ */
const boolVar = name => ({ code: name, state: b => [[name, b ? 'true' : 'false']] });
const V_CODE = {
  login: boolVar('user.IsLoggedIn'),
  admin: boolVar('user.IsAdmin'),
  banned: boolVar('user.IsBanned'),
  owner: { code: 'post.AuthorId == user.Id', complex: true, state: b => [['post.AuthorId', '42'], ['user.Id', b ? '42' : '17']] },
  locked: boolVar('post.IsLocked'),
  items: { code: 'cart.Items.Count > 0', complex: true, state: b => [['cart.Items.Count', b ? String(rnd(1, 5)) : '0']] },
  paid: boolVar('order.IsPaid'),
  cancelled: boolVar('order.IsCancelled'),
  weekend: boolVar('today.IsWeekend'),
  holiday: boolVar('today.IsHoliday'),
  open: boolVar('store.IsOpen'),
  debug: boolVar('config.DebugMode'),
  prod: boolVar('env.IsProduction'),
  flag: boolVar('flags.NewCheckout'),
  beta: boolVar('user.IsBetaTester'),
  card: boolVar('useCard'),
  paypal: boolVar('usePayPal'),
  invoice: boolVar('useInvoice'),
  // Atoms over a concrete state (puzzles with a domain): calc(state) gives the truth value.
  ge0: { code: 'i >= 0', complex: true, calc: s => s.i >= 0 },
  ltN: { code: 'i < list.Count', complex: true, calc: s => s.i < s.n },
  lt0: { code: 'i < 0', complex: true, calc: s => s.i < 0 },
  geN: { code: 'i >= list.Count', complex: true, calc: s => s.i >= s.n },
  le0: { code: 'i <= 0', complex: true, calc: s => s.i <= 0 },
  gtN: { code: 'i > list.Count', complex: true, calc: s => s.i > s.n },
  neDraft: { code: 'status != Status.Draft', complex: true, calc: s => s.st !== 'Draft' },
  neArch: { code: 'status != Status.Archived', complex: true, calc: s => s.st !== 'Archived' },
  eqDraft: { code: 'status == Status.Draft', complex: true, calc: s => s.st === 'Draft' },
  eqArch: { code: 'status == Status.Archived', complex: true, calc: s => s.st === 'Archived' },
  neA: { code: "c != 'a'", complex: true, calc: s => s.c !== 'a' },
  neB: { code: "c != 'b'", complex: true, calc: s => s.c !== 'b' },
  eqB: { code: "c == 'b'", complex: true, calc: s => s.c === 'b' },
  neTrue: { code: 'user?.IsAdmin != true', complex: true, calc: s => s.a !== true },
  eqFalse: { code: 'user?.IsAdmin == false', complex: true, calc: s => s.a === false },
  coalesce: { code: 'user?.IsAdmin ?? false', complex: true, calc: s => s.a === true },
  notNull: { code: 'user != null', complex: true, calc: s => s.a !== null },
  adminPlain: { code: 'user.IsAdmin', calc: s => s.a === true },
  anyOpen: { code: 'orders.Any(o => o.IsOpen)', calc: s => s.o.some(x => x) },
  allOpen: { code: 'orders.All(o => o.IsOpen)', calc: s => s.o.every(x => x) },
  allClosed: { code: 'orders.All(o => !o.IsOpen)', calc: s => s.o.every(x => !x) },
  anyClosed: { code: 'orders.Any(o => !o.IsOpen)', calc: s => s.o.some(x => !x) }
};
const C = (n, min) => code(n, V_CODE, !!min);

const SNIPPETS = [
  { tier: 1, tags: ['UND'], kind: 'if', cond: and(at('login'), at('items')), body: 'ShowCheckoutButton();' },
  { tier: 1, tags: ['ODER'], kind: 'if', cond: or(at('admin'), at('owner')), body: 'ShowEditButton();' },
  { tier: 1, tags: ['NICHT', 'UND'], kind: 'if', cond: and(not(at('banned')), at('login')), body: 'EnableComments();' },
  { tier: 2, tags: ['UND', 'ODER', 'NICHT'], kind: 'if', cond: and(not(at('banned')), or(at('admin'), at('owner'))), body: 'DeletePost(post);' },
  { tier: 2, tags: ['GUARD', 'ODER'], kind: 'guard', guards: [or(not(at('paid')), at('cancelled'))], body: 'Ship(order);' },
  { tier: 2, tags: ['UND', 'ODER', 'NICHT'], kind: 'if', cond: and(at('flag'), or(at('beta'), not(at('prod')))), body: 'UseNewCheckout();' },
  { tier: 3, tags: ['VORRANG'], kind: 'if', min: true, cond: or(at('weekend'), and(at('holiday'), at('open'))), body: 'ShowOpeningBanner();' },
  { tier: 3, tags: ['NICHT', 'DEMORGAN'], kind: 'if', cond: not(and(at('prod'), not(at('debug')))), body: 'LogVerbose();' },
  { tier: 4, tags: ['GUARD', 'NICHT'], kind: 'guard', guards: [not(at('login')), and(at('banned'), not(at('admin')))], body: 'PostComment();' },
  { tier: 4, tags: ['GUARD', 'VORRANG'], kind: 'guard', min: true, guards: [or(not(at('login')), and(at('banned'), not(at('admin'))))], body: 'PostComment();' },
  { tier: 4, tags: ['NICHT', 'DEMORGAN'], kind: 'if', cond: not(or(at('locked'), and(not(at('admin')), not(at('owner'))))), body: 'ShowEditButton();' }
];
const effective = s => s.kind === 'if' ? s.cond : and.apply(null, s.guards.map(g => not(g)));
function snippetHtml(s) {
  if (s.kind === 'if') {
    return kw('if') + ' (' + C(s.cond, s.min) + ')\n{\n    ' + call(s.body) + '\n}';
  }
  return s.guards.map(g => kw('if') + ' (' + C(g, s.min) + ') ' + kw('return') + ';').join('\n') + '\n' + call(s.body);
}
function stateHtml(keys, env) {
  const pairs = [];
  const seen = new Set();
  keys.forEach(k => V_CODE[k].state(env[k]).forEach(([n, v]) => {
    if (seen.has(n)) { return; }
    seen.add(n);
    pairs.push([n, v]);
  }));
  return pairsHtml(pairs);
}

const EQUIV = [
  { tier: 1, tags: ['DEMORGAN', 'NICHT'], orig: not(and(at('login'), at('admin'))),
    opts: [and(not(at('login')), not(at('admin'))), or(not(at('login')), not(at('admin'))), not(or(at('login'), at('admin')))] },
  { tier: 1, tags: ['DEMORGAN', 'NICHT'], orig: not(or(at('weekend'), at('holiday'))),
    opts: [or(not(at('weekend')), not(at('holiday'))), and(not(at('weekend')), not(at('holiday'))), and(at('weekend'), not(at('holiday')))] },
  { tier: 2, tags: ['UND'], orig: and(at('login'), not(at('banned'))), q: 'Welche einzelne Bedingung ersetzt die beiden verschachtelten ifs?',
    display: () => kw('if') + ' (' + C(at('login')) + ')\n{\n    ' + kw('if') + ' (' + C(not(at('banned'))) + ')\n    {\n        ' + call('PostComment();') + '\n    }\n}',
    opts: [and(at('login'), not(at('banned'))), or(at('login'), not(at('banned'))), not(and(at('login'), at('banned')))] },
  { tier: 2, tags: ['ODER'], orig: or(at('admin'), at('owner')), q: 'Welcher Ausdruck liefert für canEdit immer denselben Wert?',
    display: () => kw('bool') + ' canEdit = ' + C(at('admin')) + ' ? ' + kw('true') + ' : ' + C(at('owner')) + ';',
    opts: [or(at('admin'), at('owner')), and(at('admin'), at('owner')), or(not(at('admin')), at('owner'))] },
  { tier: 2, tags: ['UND', 'ODER', 'VORRANG'], min: true, orig: and(at('login'), or(at('admin'), at('owner'))),
    opts: [or(and(at('login'), at('admin')), and(at('login'), at('owner'))), or(and(at('login'), at('admin')), at('owner')), and(or(at('login'), at('admin')), at('owner'))] },
  { tier: 3, tags: ['GUARD'], orig: and(at('paid'), not(at('cancelled'))), q: 'Unter welcher Bedingung wird Ship(order) erreicht?',
    display: () => kw('if') + ' (' + C(not(at('paid'))) + ') ' + kw('return') + ';\n' + kw('if') + ' (' + C(at('cancelled')) + ') ' + kw('return') + ';\n' + call('Ship(order);'),
    opts: [and(at('paid'), not(at('cancelled'))), or(at('paid'), not(at('cancelled'))), and(not(at('paid')), at('cancelled'))] },
  { tier: 3, tags: ['DEMORGAN', 'NICHT'], orig: not(or(not(at('prod')), at('debug'))),
    opts: [and(at('prod'), not(at('debug'))), or(at('prod'), not(at('debug'))), and(not(at('prod')), at('debug'))] },
  { tier: 4, tags: ['XOR'], orig: xor(at('admin'), at('beta')),
    display: () => C(at('admin')) + ' <span class="op">!=</span> ' + C(at('beta')),
    opts: [xor(at('admin'), at('beta')), not(and(at('admin'), at('beta'))), or(at('admin'), at('beta'))] },
  { tier: 4, tags: ['WENNDANN', 'DEMORGAN'], orig: or(not(at('banned')), at('admin')),
    opts: [not(and(at('banned'), not(at('admin')))), not(or(at('banned'), at('admin'))), and(not(at('banned')), at('admin'))] },
  { tier: 3, tags: ['VERGLEICH', 'DEMORGAN'], origLabel: '!valid', orig: not(and(at('ge0'), at('ltN'))),
    display: () => kw('bool') + ' valid = ' + C(and(at('ge0'), at('ltN'))) + ';',
    q: 'Welche Bedingung ist genau dann wahr, wenn valid falsch ist?',
    domain: [-1, 0, 1, 2, 3, 4].map(i => ({ i, n: 3 })), state: s => [['i', String(s.i)], ['list.Count', String(s.n)]],
    opts: [or(at('lt0'), at('geN')), and(at('lt0'), at('geN')), or(at('le0'), at('gtN'))] },
  { tier: 2, tags: ['WEDER', 'DEMORGAN'], origLabel: 'Ziel', orig: and(at('neDraft'), at('neArch')),
    display: () => cm('// Ziel: status ist weder Draft noch Archived') + '\n' + kw('if') + ' (' + cm('???') + ')\n{\n    ' + call('Publish(post);') + '\n}',
    q: 'Welche Bedingung erfüllt das Ziel?',
    domain: ['Draft', 'Published', 'Archived'].map(st => ({ st })), state: s => [['status', 'Status.' + s.st]],
    opts: [or(at('neDraft'), at('neArch')), and(at('neDraft'), at('neArch')), not(and(at('eqDraft'), at('eqArch')))] },
  { tier: 4, tags: ['PATTERN', 'VORRANG'], orig: or(at('neA'), at('eqB')),
    display: () => kw('if') + ' (c ' + kw('is not') + ' ' + str("'a'") + ' ' + kw('or') + ' ' + str("'b'") + ') ' + call('Reject();'),
    q: 'Was prüft diese Bedingung tatsächlich?',
    note: "Der Compiler liest (c is not 'a') or (c is 'b'), denn not bindet stärker als or. Weil 'b' ohnehin nicht 'a' ist, ändert das or 'b' nichts. Gemeint war vermutlich c is not ('a' or 'b').",
    domain: ['a', 'b', 'x'].map(c => ({ c })), state: s => [['c', "'" + s.c + "'"]],
    opts: [at('neA'), and(at('neA'), at('neB')), at('eqB')] },
  { tier: 4, tags: ['NULLABLE'], orig: at('neTrue'),
    display: () => kw('if') + ' (' + C(at('neTrue')) + ') ' + call('Deny();'),
    note: 'user?.IsAdmin ist vom Typ bool? und hat drei mögliche Werte: true, false und null (wenn user null ist).',
    domain: [{ a: null }, { a: true }, { a: false }], state: s => s.a === null ? [['user', 'null']] : [['user.IsAdmin', String(s.a)]],
    opts: [at('eqFalse'), not(at('coalesce')), and(at('notNull'), not(at('adminPlain')))] },
  { tier: 3, tags: ['LINQ', 'DEMORGAN'], orig: not(at('anyOpen')),
    domain: [[], [true], [false], [true, false], [true, true], [false, false]].map(o => ({ o })),
    state: s => [['orders', s.o.length ? '[' + s.o.map(x => x ? 'offen' : 'erledigt').join(', ') + ']' : '[ ] (leer)']],
    opts: [at('allClosed'), not(at('allOpen')), at('anyClosed')] },
  { tier: 2, tags: ['ELSE', 'UND', 'NICHT'], orig: and(at('admin'), not(at('locked'))),
    display: () => kw('if') + ' (' + C(and(at('admin'), at('locked'))) + ') ' + call('Unlock(post);') + '\n' + kw('else if') + ' (' + C(at('admin')) + ') ' + call('EditPost(post);'),
    q: 'Unter welcher Bedingung wird EditPost(post) aufgerufen?',
    opts: [and(at('admin'), not(at('locked'))), at('admin'), or(at('admin'), not(at('locked')))] },
  { tier: 3, tags: ['ELSE'], orig: and(not(at('admin')), at('owner')), ctx: o => and(not(at('admin')), o), ctxLabel: 'EditOwn() läuft',
    display: () => kw('if') + ' (' + C(at('admin')) + ') ' + call('EditAny();') + '\n' + kw('else if') + ' (' + C(and(not(at('admin')), at('owner'))) + ') ' + call('EditOwn();'),
    q: 'Welche kürzere Bedingung im else if verhält sich genauso?',
    opts: [at('owner'), and(at('admin'), at('owner')), or(not(at('admin')), at('owner'))] },
  { tier: 2, tags: ['ABSORPTION'], orig: or(at('admin'), and(at('admin'), at('owner'))),
    q: 'Welche einfachere Bedingung verhält sich in jedem Fall gleich?',
    opts: [at('admin'), at('owner'), and(at('admin'), at('owner'))] },
  { tier: 4, tags: ['XOR3', 'XOR'], origLabel: 'Ziel',
    orig: or(and(at('card'), not(at('paypal')), not(at('invoice'))), and(not(at('card')), at('paypal'), not(at('invoice'))), and(not(at('card')), not(at('paypal')), at('invoice'))),
    display: () => cm('// Ziel: genau eine Zahlungsart ist gewählt') + '\n' + kw('if') + ' (' + cm('???') + ') ' + call('Checkout();'),
    q: 'Welche Bedingung erfüllt das Ziel?',
    opts: [xor(xor(at('card'), at('paypal')), at('invoice')), or(at('card'), at('paypal'), at('invoice')),
      and(xor(xor(at('card'), at('paypal')), at('invoice')), not(and(at('card'), at('paypal'), at('invoice'))))] }
];

/* Code puzzles that are about behaviour rather than truth values */
const CODE_MC = [
  { tier: 2, mc: true, tags: ['KURZSCHLUSS'],
    display: () => cm('// vorher') + '\n' + kw('if') + ' (list ' + opS('!=') + ' ' + kw('null') + ' ' + opS('&amp;&amp;') + ' list.Count ' + opS('&gt;') + ' 0) ' + call('Process(list);') + '\n' +
      cm('// nach dem Refactoring') + '\n' + kw('if') + ' (list.Count ' + opS('&gt;') + ' 0 ' + opS('&amp;&amp;') + ' list ' + opS('!=') + ' ' + kw('null') + ') ' + call('Process(list);'),
    q: 'Verhält sich die neue Version immer gleich?',
    options: [
      { html: 'Ja, bei <code>&amp;&amp;</code> ist die Reihenfolge egal.', ok: false },
      { html: 'Nein, bei <code>list == null</code> wirft die neue Version eine NullReferenceException.', ok: true },
      { html: 'Nein, bei einer leeren Liste wird <code>Process</code> jetzt aufgerufen.', ok: false }],
    explain: 'In der Wahrheitstafel ist <code>&amp;&amp;</code> kommutativ. C# wertet aber von links nach rechts aus und hört auf, sobald das Ergebnis feststeht (Kurzschluss). Vorher hat <code>list != null</code> den Zugriff auf <code>list.Count</code> geschützt. Jetzt kommt <code>list.Count</code> zuerst und wird auch bei <code>null</code> ausgewertet.' },
  { tier: 3, mc: true, tags: ['KURZSCHLUSS'],
    display: () => kw('if') + ' (user ' + opS('!=') + ' ' + kw('null') + ' ' + opS('&amp;') + ' user.IsAdmin) ' + call('ShowAdminMenu();'),
    q: 'Was passiert, wenn user null ist?',
    options: [
      { html: 'Die Bedingung ist false, das Menü erscheint nicht.', ok: false },
      { html: 'Es fliegt eine NullReferenceException.', ok: true },
      { html: 'Das kompiliert nicht, <code>&amp;</code> geht nur mit Zahlen.', ok: false }],
    explain: 'Ein einzelnes <code>&amp;</code> ist bei <code>bool</code> ein logisches UND ohne Kurzschluss. Es wertet immer beide Seiten aus, also auch <code>user.IsAdmin</code>, obwohl <code>user</code> null ist. Mit <code>&amp;&amp;</code> wäre nach dem ersten false Schluss.' },
  { tier: 3, mc: true, tags: ['LINQ', 'WENNDANN'],
    display: () => kw('var') + ' orders = ' + kw('new') + ' List&lt;Order&gt;();\n' + kw('if') + ' (orders.All(o ' + opS('=&gt;') + ' o.IsPaid))\n{\n    ' + call('CloseAccount();') + '\n}',
    q: 'Wird CloseAccount() aufgerufen?',
    options: [
      { html: 'Ja.', ok: true },
      { html: 'Nein, es gibt ja keine bezahlte Bestellung.', ok: false },
      { html: 'Nein, <code>All</code> wirft bei einer leeren Liste eine InvalidOperationException.', ok: false }],
    explain: '<code>All</code> sucht ein Gegenbeispiel, also eine Bestellung, die nicht bezahlt ist. In einer leeren Liste gibt es keins, darum ist das Ergebnis <code>true</code>. Das ist dasselbe Prinzip wie in Station 3: „Jede Bestellung ist bezahlt“ heißt WENN Bestellung DANN bezahlt, und ohne Bestellung kann die Aussage nicht gebrochen werden. Soll eine leere Liste nicht zählen, gehört <code>orders.Any() &amp;&amp;</code> davor.' }
];

const CODE = {
  title: 'Code-Review',
  tag: 'Station 2',
  blurb: 'Läuft der Block oder nicht? Und welche Umformung ist wirklich gleichwertig? Alles in C#.',
  sample: 'if (!user.IsBanned && (user.IsAdmin || isOwner))',
  size: 10,
  roundInfo: () => 'Pro Runde 10 von ' + (SNIPPETS.length + EQUIV.length + CODE_MC.length) + ' Rätseln',
  build() {
    const runs = draw('codeRun', SNIPPETS, 5).sort(byTier).map(s => ({ type: 'run', s, env: sampleEnv(effective(s), Math.random() < 0.5) }));
    const eqs = draw('codeEq', EQUIV.concat(CODE_MC), 5).sort(byTier).map(p => ({ type: p.mc ? 'mc' : 'eq', p, opts: shuffle(p.mc ? p.options : p.opts) }));
    return [runs[0], runs[1], eqs[0], runs[2], eqs[1], runs[3], eqs[2], runs[4], eqs[3], eqs[4]];
  },
  render(it, el) {
    if (it.type === 'run') { return renderRun(it, el); }
    if (it.type === 'eq') { return renderEq(it, el); }
    return renderChoice(el, {
      top: '<pre class="code">' + it.p.display() + '</pre>', q: esc(it.p.q), opts: it.opts, tags: it.p.tags,
      explain: () => '<p>' + it.p.explain + '</p>'
    });
  }
};

function renderRun(it, el) {
  const s = it.s;
  const eff = effective(s);
  const fn = s.body.replace(/;$/, '');
  el.innerHTML =
    '<div class="codegrid"><div class="state"><div class="eyebrow">Zustand zur Laufzeit</div>' + stateHtml(varsOf(eff), it.env) + '</div>' +
    '<pre class="code">' + snippetHtml(s) + '</pre></div>' +
    '<p class="q">Wird <code>' + esc(fn) + '</code> ausgeführt?</p>' +
    '<div class="answers"><button class="ans" data-a="0">Nein <kbd>←</kbd></button><button class="ans" data-a="1">Ja <kbd>→</kbd></button></div>';
  wireBinary(val => {
    const truth = ev(eff, it.env);
    markBinary(val, truth);
    let html = '';
    if (s.kind === 'if') {
      if (s.min) { html += '<p class="note">So liest der Compiler die Bedingung: <code>' + C(s.cond, false) + '</code></p>'; }
      html += '<div class="sub">Auswertung der Bedingung</div>' + stepList(s.cond, n => C(n, false), it.env, true);
    } else {
      for (let i = 0; i < s.guards.length; i++) {
        const g = s.guards[i];
        const hit = ev(g, it.env);
        if (s.min) { html += '<p class="note">So liest der Compiler den Guard: <code>' + C(g, false) + '</code></p>'; }
        html += '<div class="sub">Guard' + (s.guards.length > 1 ? ' ' + (i + 1) : '') + ': ' + (hit ? 'greift, also return' : 'greift nicht') + '</div>' + stepList(g, n => C(n, false), it.env, true);
        if (hit) { break; }
      }
    }
    html += '<p class="concl">Ergebnis: <code>' + esc(fn) + '</code> ' + (truth ? 'wird ausgeführt.' : 'wird übersprungen.') + '</p>';
    resolve(val === truth, html, s.tags);
  });
}

/* Equivalence puzzles. Boolean puzzles compare over all variable combinations;
   puzzles with a `domain` compare over concrete states (atoms then carry calc(state)).
   `ctx` wraps a condition in its surrounding control flow (e.g. the negation an else if carries). */
function eqEval(p, ast, row) {
  if (!p.domain) { return ev(ast, row); }
  const e = {};
  varsOf(ast).forEach(k => { e[k] = V_CODE[k].calc(row); });
  return ev(ast, e);
}
const eqTarget = p => p.ctx ? p.ctx(p.orig) : p.orig;
const eqEff = (p, o) => p.ctx ? p.ctx(o) : o;
const eqRows = (p, asts) => p.domain || allEnvs(asts.reduce((ks, a) => varsOf(a, ks), []));
const eqSame = (p, a, b) => !eqRows(p, [a, b]).some(r => eqEval(p, a, r) !== eqEval(p, b, r));
function eqTable(p, cols) {
  const asts = cols.map(c => c.ast);
  const keys = p.domain ? [] : asts.reduce((ks, a) => varsOf(a, ks), []);
  const rows = p.domain || allEnvs(keys);
  const wf = v => v ? '<span class="w">W</span>' : '<span class="f">F</span>';
  let h = '<div class="ttwrap"><table class="tt"><thead><tr>' +
    (p.domain ? '<th>Zustand</th>' : keys.map(k => '<th>' + esc(V_CODE[k].code) + '</th>').join('')) +
    cols.map(c => '<th>' + c.label + '</th>').join('') + '</tr></thead><tbody>';
  rows.forEach(r => {
    const ref = eqEval(p, asts[0], r);
    h += '<tr>' + (p.domain ? '<td>' + esc(p.state(r).map(x => x[0] + ' = ' + x[1]).join(', ')) + '</td>' : keys.map(k => '<td>' + wf(r[k]) + '</td>').join(''));
    asts.forEach((a, i) => {
      const v = eqEval(p, a, r);
      h += '<td' + (i > 0 && v !== ref ? ' class="diff"' : '') + '>' + wf(v) + '</td>';
    });
    h += '</tr>';
  });
  return h + '</tbody></table></div>';
}
function renderEq(it, el) {
  const p = it.p;
  const target = eqTarget(p);
  const label = esc(p.origLabel || 'Original');
  renderChoice(el, {
    top: '<pre class="code">' + (p.display ? p.display() : C(p.orig, p.min)) + '</pre>',
    q: esc(p.q || 'Welche Bedingung verhält sich in jedem Fall genau gleich?'),
    opts: it.opts.map(o => ({ html: '<code>' + C(o, p.min) + '</code>', ok: eqSame(p, target, eqEff(p, o)) })),
    tags: p.tags,
    explain: i => {
      const chosen = eqEff(p, it.opts[i]);
      const rows = eqRows(p, [target, chosen]);
      const ce = rows.find(r => eqEval(p, target, r) !== eqEval(p, chosen, r));
      let html = '';
      if (ce) {
        html += '<p>Gegenbeispiel, bei dem sich deine Wahl anders verhält:</p><div class="state">' +
          (p.domain ? pairsHtml(p.state(ce)) : stateHtml(varsOf(chosen, varsOf(target)), ce)) + '</div>' +
          '<p>' + label + ': ' + lamp(eqEval(p, target, ce)) + ' &nbsp; Deine Wahl: ' + lamp(eqEval(p, chosen, ce)) + '</p>';
      } else {
        html += '<p>In allen ' + rows.length + (p.domain ? ' Fällen' : ' Kombinationen') + ' liefern beide denselben Wert.</p>';
      }
      if (p.note) { html += '<p class="note">' + esc(p.note) + '</p>'; }
      const cols = [{ label, ast: target }].concat(it.opts.map((o, j) => ({ label: 'Option ' + (j + 1), ast: eqEff(p, o) })));
      html += '<div class="sub">Wahrheitstafel' + (p.ctxLabel ? ' für „' + esc(p.ctxLabel) + '“' : '') + ' (rot umrandet: weicht ab)</div>' + eqTable(p, cols);
      return html;
    }
  });
}

MODES.code = CODE;
