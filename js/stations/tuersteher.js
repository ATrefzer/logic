'use strict';

/* ============================================================
   Station 1: Türsteher
   ============================================================ */
const V_DOOR = {
  adult: { pos: 'ist volljährig', neg: 'ist minderjährig', chip: b => b ? rnd(18, 49) + ' Jahre' : rnd(15, 17) + ' Jahre' },
  ticket: { pos: 'hat ein Ticket', neg: 'hat kein Ticket', chip: b => b ? 'Ticket' : 'kein Ticket' },
  list: { pos: 'steht auf der Gästeliste', neg: 'steht nicht auf der Gästeliste', chip: b => b ? 'auf der Gästeliste' : 'nicht auf der Liste' },
  sneakers: { pos: 'trägt Turnschuhe', neg: 'trägt keine Turnschuhe', chip: b => b ? 'Turnschuhe' : 'Lederschuhe' },
  jogging: { pos: 'trägt Jogginghose', neg: 'trägt keine Jogginghose', chip: b => b ? 'Jogginghose' : 'Jeans' },
  escort: { pos: 'kommt mit Begleitung', neg: 'kommt allein', chip: b => b ? 'mit Begleitung' : 'allein' },
  vip: { pos: 'hat ein VIP-Band', neg: 'hat kein VIP-Band', chip: b => b ? 'VIP-Band' : 'kein VIP-Band' },
  member: { pos: 'ist Clubmitglied', neg: 'ist kein Clubmitglied', chip: b => b ? 'Mitgliedskarte' : 'keine Mitgliedskarte' },
  birthday: { pos: 'hat heute Geburtstag', neg: 'hat heute nicht Geburtstag', chip: b => b ? 'hat heute Geburtstag' : 'kein Geburtstag' }
};
const DOOR_RULES = [
  { tier: 1, tags: ['UND'], text: 'Rein darf, wer volljährig ist und ein Ticket hat.', ast: and(at('adult'), at('ticket')) },
  { tier: 1, tags: ['ODER'], text: 'Rein darf, wer ein Ticket hat oder auf der Gästeliste steht.', ast: or(at('ticket'), at('list')) },
  { tier: 1, tags: ['UND', 'NICHT'], text: 'Rein darf, wer ein Ticket hat und keine Turnschuhe trägt.', ast: and(at('ticket'), not(at('sneakers'))) },
  { tier: 2, tags: ['UND', 'ODER'], text: 'Rein darf, wer volljährig ist und dazu ein Ticket hat oder auf der Gästeliste steht.', ast: and(at('adult'), or(at('ticket'), at('list'))) },
  { tier: 2, tags: ['ODER', 'UND'], text: 'Rein darf, wer auf der Gästeliste steht. Oder wer volljährig ist und ein Ticket hat.', ast: or(at('list'), and(at('adult'), at('ticket'))) },
  { tier: 2, tags: ['ODER'], text: 'Clubmitglieder kommen immer rein. Alle anderen nur mit Ticket.', ast: or(at('member'), at('ticket')) },
  { tier: 3, tags: ['NICHT', 'DEMORGAN'], text: 'Wer Turnschuhe oder Jogginghose trägt, bleibt draußen. Alle anderen dürfen rein.', ast: not(or(at('sneakers'), at('jogging'))) },
  { tier: 3, tags: ['NICHT', 'DEMORGAN'], text: 'Wer minderjährig ist und allein kommt, bleibt draußen. Alle anderen dürfen rein.', ast: not(and(not(at('adult')), not(at('escort')))) },
  { tier: 3, tags: ['NICHT', 'DEMORGAN'], text: 'Draußen bleibt, wer kein Ticket hat und nicht auf der Gästeliste steht.', ast: not(and(not(at('ticket')), not(at('list')))) },
  { tier: 4, tags: ['WENNDANN'], text: 'Wer Turnschuhe trägt, muss auf der Gästeliste stehen. Sonst gibt es heute keine Regeln.', ast: imp(at('sneakers'), at('list')) },
  { tier: 4, tags: ['WENNDANN'], text: 'Wer allein kommt, braucht ein Ticket. Paare kommen umsonst rein.', ast: imp(not(at('escort')), at('ticket')) },
  { tier: 4, tags: ['XOR'], text: 'Entweder VIP-Band oder Begleitung. Das Band gilt nur für eine Person, also nicht beides. Ohne beides geht es auch nicht.', ast: xor(at('vip'), at('escort')) },
  { tier: 5, tags: ['UND', 'WENNDANN'], text: 'Rein darf, wer volljährig ist. Wer Turnschuhe trägt, muss außerdem auf der Gästeliste stehen.', ast: and(at('adult'), imp(at('sneakers'), at('list'))) },
  { tier: 5, tags: ['UND', 'NICHT'], text: 'Mit Ticket kommt jeder rein, es sei denn, er trägt Jogginghose und ist kein Mitglied.', ast: and(at('ticket'), not(and(at('jogging'), not(at('member'))))) },
  { tier: 5, tags: ['UND', 'WENNDANN'], text: 'Rein darf nur, wer volljährig ist. Ein Ticket braucht man nicht, wenn man Geburtstag hat.', ast: and(at('adult'), imp(not(at('birthday')), at('ticket'))) }
];
const NAMES = ['Mia', 'Jonas', 'Lea', 'Elias', 'Emma', 'Noah', 'Hannah', 'Paul', 'Lina', 'Ben', 'Clara', 'Finn', 'Ida', 'Luis', 'Ella', 'Theo', 'Frieda', 'Karl', 'Nora', 'Emil', 'Greta', 'Anton', 'Mila', 'Oskar'];

const DOOR = {
  title: 'Türsteher im Club Tautologie',
  tag: 'Station 1',
  blurb: 'An der Tür hängt jede Nacht eine neue Regel. Lies sie und entscheide, wer reindarf.',
  sample: 'volljährig UND (Ticket ODER Gästeliste)',
  size: 10,
  roundInfo: () => 'Pro Runde 10 Gäste an 5 von ' + DOOR_RULES.length + ' Regeln',
  build() {
    const names = shuffle(NAMES);
    const items = [];
    [1, 2, 3, 4, 5].forEach(t => {
      const r = draw('door' + t, DOOR_RULES.filter(x => x.tier === t), 1)[0];
      for (let j = 0; j < 2; j++) {
        const env = sampleEnv(r.ast, Math.random() < 0.5);
        const used = varsOf(r.ast);
        const extra = pick(Object.keys(V_DOOR).filter(k => !used.includes(k)));
        env[extra] = Math.random() < 0.5;
        const keys = shuffle(used.concat([extra]));
        const chips = keys.map(k => V_DOOR[k].chip(env[k]));
        items.push({ rule: r, env, chips, name: names[items.length], hue: rnd(0, 359), fresh: j === 0 });
      }
    });
    return items;
  },
  render(it, el) {
    el.innerHTML =
      '<div class="sign"><div class="eyebrow">Heute an der Tür' + (it.fresh && S.i > 0 ? '<span class="badge">Neue Regel</span>' : '') + '</div>' +
      '<p class="rule">' + esc(it.rule.text) + '</p>' + hintBox(nat(it.rule.ast, V_DOOR)) + '</div>' +
      '<div class="guest"><div class="avatar" style="--h:' + it.hue + '">' + esc(it.name[0]) + '</div>' +
      '<div><div class="gname">' + esc(it.name) + '</div><div class="chips">' + it.chips.map(c => '<span class="chip">' + esc(c) + '</span>').join('') + '</div></div></div>' +
      '<div class="answers"><button class="ans" data-a="0">Draußen bleiben <kbd>←</kbd></button><button class="ans" data-a="1">Reinlassen <kbd>→</kbd></button></div>';
    wireHint(it);
    wireBinary(val => {
      const truth = ev(it.rule.ast, it.env);
      markBinary(val, truth);
      revealHint();
      const html = '<p>' + esc(it.name) + (truth ? ' darf rein.' : ' bleibt draußen.') + '</p>' +
        '<div class="sub">Auswertung, von innen nach außen</div>' + stepList(it.rule.ast, n => nat(n, V_DOOR), it.env) +
        '<p class="concl">Ergebnis: ' + (truth ? 'Reinlassen' : 'Draußen bleiben') + '</p>';
      resolve(val === truth, html, it.rule.tags);
    });
  }
};

MODES.door = DOOR;
