'use strict';

/* ============================================================
   Station 3: Versprechen
   ============================================================ */
const V_PROM = {
  rain: { short: 'es regnet', negShort: 'es regnet nicht', pos: 'Es regnet in Strömen.', neg: 'Die Sonne scheint.' },
  umbrella: { short: 'Schirm dabei', pos: 'Du hast den Schirm dabei.', neg: 'Der Schirm steht zu Hause.' },
  tidy: { short: 'Zimmer aufgeräumt', pos: 'Das Zimmer ist blitzblank.', neg: 'Im Zimmer herrscht Chaos.' },
  ice: { short: 'Eis bekommen', pos: 'Es gibt ein Eis.', neg: 'Es gibt kein Eis.' },
  green: { short: 'Build grün', pos: 'Der Build ist grün.', neg: 'Der Build ist rot.' },
  deployed: { short: 'deployed', pos: 'Die neue Version ist live.', neg: 'Es wurde nichts deployed.' },
  over50: { short: 'ab 50 € bestellt', pos: 'Bestellwert: 72,40 €.', neg: 'Bestellwert: 38,90 €.' },
  freeship: { short: 'Versand gratis', pos: 'Versandkosten: 0,00 €.', neg: 'Versandkosten: 4,95 €.' },
  testfail: { short: 'Test schlägt fehl', pos: 'Ein Test schlägt fehl.', neg: 'Alle Tests laufen durch.' },
  mail: { short: 'Mail verschickt', pos: 'Das Team bekommt eine Mail.', neg: 'Es kommt keine Mail.' },
  light: { short: 'Licht an', pos: 'Das Licht ist an.', neg: 'Das Licht ist aus.' },
  person: { short: 'jemand im Raum', pos: 'Jemand ist im Raum.', neg: 'Der Raum ist leer.' },
  party: { short: 'auf der Party', pos: 'Du stehst am Grill.', neg: 'Du bleibst zu Hause.' },
  cache: { short: 'Cache leer', pos: 'Der Cache ist leer.', neg: 'Der Cache hat die Daten.' },
  db: { short: 'DB abgefragt', pos: 'Die Datenbank wird abgefragt.', neg: 'Die Datenbank bleibt still.' },
  train: { short: 'im Zug', pos: 'Du sitzt im Zug.', neg: 'Du stehst am Bahnsteig.' },
  ticket: { short: 'Ticket', pos: 'Du hast ein Ticket.', neg: 'Du hast kein Ticket.' },
  late: { short: 'zu spät', pos: 'Du kommst 20 Minuten zu spät.', neg: 'Du bist pünktlich.' },
  round: { short: 'Runde ausgegeben', pos: 'Du gibst eine Runde aus.', neg: 'Du gibst keine Runde aus.' }
};
const V_PROM_NAT = Object.fromEntries(Object.entries(V_PROM).map(([k, x]) => [k, { pos: x.short, neg: x.negShort || 'nicht ' + x.short }]));
const PROMISES = [
  { tier: 1, tags: ['WENNDANN'], who: 'Dein Versprechen', text: 'Wenn es regnet, nehme ich den Schirm mit.', ast: imp(at('rain'), at('umbrella')) },
  { tier: 1, tags: ['WENNDANN'], who: 'Versprechen deiner Eltern', text: 'Wenn du dein Zimmer aufräumst, bekommst du ein Eis.', ast: imp(at('tidy'), at('ice')) },
  { tier: 1, tags: ['WENNDANN'], who: 'Regel im Freundeskreis', text: 'Wer zu spät kommt, gibt eine Runde aus.', ast: imp(at('late'), at('round')) },
  { tier: 2, tags: ['WENNDANN'], who: 'Pipeline-Konfiguration', text: 'Wenn der Build grün ist, wird automatisch deployed.', ast: imp(at('green'), at('deployed')) },
  { tier: 2, tags: ['WENNDANN'], who: 'Versprechen des Online-Shops', text: 'Ab 50 € Bestellwert ist der Versand gratis.', ast: imp(at('over50'), at('freeship')) },
  { tier: 2, tags: ['WENNDANN'], who: 'Kommentar im Code', text: 'Wenn der Cache leer ist, wird die Datenbank abgefragt.', ast: imp(at('cache'), at('db')) },
  { tier: 2, tags: ['WENNDANN'], who: 'Monitoring', text: 'Schlägt ein Test fehl, bekommt das Team eine Mail.', ast: imp(at('testfail'), at('mail')) },
  { tier: 3, tags: ['NURWENN'], who: 'Versprechen deiner Eltern', text: 'Du bekommst nur dann ein Eis, wenn du dein Zimmer aufgeräumt hast.', ast: imp(at('ice'), at('tidy')) },
  { tier: 3, tags: ['NURWENN'], who: 'Pipeline-Konfiguration', text: 'Deployed wird nur, wenn der Build grün ist.', ast: imp(at('deployed'), at('green')) },
  { tier: 3, tags: ['KONTRA'], who: 'Regel der Bahn', text: 'Ohne Ticket kommst du nicht in den Zug.', ast: imp(at('train'), at('ticket')) },
  { tier: 4, tags: ['IFF'], who: 'Bewegungsmelder', text: 'Das Licht ist genau dann an, wenn jemand im Raum ist.', ast: iff(at('light'), at('person')) },
  { tier: 4, tags: ['ESSEIDENN'], who: 'Dein Versprechen', text: 'Ich komme zur Grillparty, es sei denn, es regnet.', ast: imp(not(at('rain')), at('party')),
    note: 'Im Alltag meinen viele damit auch „Wenn es regnet, komme ich nicht.“ Streng genommen verspricht der Satz das aber nicht. Wer trotz Regen kommt, bricht nichts.' }
];

const PROMISE = {
  title: 'Versprechen & Regeln',
  tag: 'Station 3',
  blurb: 'Wann ist ein Wenn-dann gebrochen? Klingt einfach, ist aber die häufigste Denkfalle der Logik.',
  sample: 'WENN Regen DANN Schirm',
  size: 10,
  roundInfo: () => 'Pro Runde 10 von ' + PROMISES.length + ' Aussagen',
  build() {
    return draw('promise', PROMISES, 10).sort(byTier).map(p => ({ p, env: sampleEnv(p.ast, Math.random() < 0.5) }));
  },
  render(it, el) {
    const p = it.p;
    el.innerHTML =
      '<div class="promise sign"><div class="eyebrow">' + esc(p.who) + '</div><blockquote>„' + esc(p.text) + '“</blockquote>' +
      hintBox(nat(p.ast, V_PROM_NAT)) + '</div>' +
      '<div><div class="eyebrow">Was passiert ist</div><div class="facts">' +
      varsOf(p.ast).map(k => '<div class="fact"><span class="dot"></span>' + esc(it.env[k] ? V_PROM[k].pos : V_PROM[k].neg) + '</div>').join('') + '</div></div>' +
      '<p class="q">Wurde die Aussage gebrochen?</p>' +
      '<div class="answers"><button class="ans" data-a="0">Nicht gebrochen <kbd>←</kbd></button><button class="ans" data-a="1">Gebrochen <kbd>→</kbd></button></div>';
    wireHint(it);
    wireBinary(val => {
      const broken = !ev(p.ast, it.env);
      markBinary(val, broken);
      revealHint();
      const keys = varsOf(p.ast);
      let html = '<p>Die Aussage ist hier ' + (broken ? '<b>gebrochen</b>.' : '<b>nicht gebrochen</b>.') + '</p>' +
        '<div class="sub">Logisch bedeutet der Satz</div><div class="struct">' + nat(p.ast, V_PROM_NAT) + '</div>' +
        '<div class="sub">Alle vier Fälle (markiert: dieser Fall)</div>' +
        truthTable(keys, k => esc(V_PROM_NAT[k].pos), [{ label: 'Aussage', ast: p.ast }], {
          highlight: it.env, fmt: v => v ? '<span class="w">eingehalten</span>' : '<span class="f">gebrochen</span>'
        });
      if (p.note) { html += '<p class="note">' + esc(p.note) + '</p>'; }
      resolve(val === broken, html, p.tags);
    });
  }
};

MODES.promise = PROMISE;
