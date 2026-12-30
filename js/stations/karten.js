'use strict';

/* ============================================================
   Station 4: Karten umdrehen (Wason)
   ============================================================ */
const WASON = [
  { rule: 'Wer Bier trinkt, muss mindestens 18 Jahre alt sein.', hint: 'Jede Karte ist ein Gast. Eine Seite zeigt sein Getränk, die andere sein Alter.',
    P: { yes: 'Bier', no: 'Cola' }, Q: { yes: '25 Jahre', no: '16 Jahre' }, Palt: { yes: 'Bier', no: 'Apfelschorle' }, Qalt: { yes: '31 Jahre', no: '15 Jahre' },
    pDesc: 'Bier', nqDesc: 'ein Alter unter 18', pSide: 'Getränk', qSide: 'Alter' },
  { rule: 'Wenn auf einer Seite ein Vokal steht, steht auf der anderen Seite eine gerade Zahl.', hint: 'Jede Karte hat auf einer Seite einen Buchstaben und auf der anderen eine Zahl.',
    P: { yes: 'E', no: 'K' }, Q: { yes: '4', no: '7' }, Palt: { yes: 'A', no: 'M' }, Qalt: { yes: '8', no: '3' },
    pDesc: 'ein Vokal', nqDesc: 'eine ungerade Zahl', pSide: 'Buchstabe', qSide: 'Zahl', big: true },
  { rule: 'Jeder Endpunkt, der Daten ändert, verlangt einen Login.', hint: 'Jede Karte ist ein API-Endpunkt. Eine Seite zeigt die Route, die andere, ob ein Login verlangt wird.',
    P: { yes: 'POST /orders', no: 'GET /health' }, Q: { yes: 'Login: ja', no: 'Login: nein' }, Palt: { yes: 'DELETE /users/7', no: 'GET /products' }, Qalt: { yes: 'Login: ja', no: 'Login: nein' },
    pDesc: 'ein Endpunkt, der Daten ändert', nqDesc: '„Login: nein“', pSide: 'Route', qSide: 'Login', mono: true },
  { rule: 'Jeder gemergte Pull Request wurde von jemandem reviewt.', hint: 'Jede Karte ist ein Pull Request. Eine Seite zeigt den Status, die andere die Anzahl der Reviews.',
    P: { yes: 'gemergt', no: 'offen' }, Q: { yes: '1 Review', no: '0 Reviews' }, Palt: { yes: 'gemergt', no: 'geschlossen' }, Qalt: { yes: '2 Reviews', no: '0 Reviews' },
    pDesc: '„gemergt“', nqDesc: '„0 Reviews“', pSide: 'Status', qSide: 'Reviews' },
  { rule: 'Jede public-Methode hat einen XML-Kommentar.', hint: 'Jede Karte ist eine Methode. Eine Seite zeigt die Sichtbarkeit, die andere, ob sie kommentiert ist.',
    P: { yes: 'public', no: 'private' }, Q: { yes: '/// kommentiert', no: 'unkommentiert' }, Palt: { yes: 'public', no: 'internal' }, Qalt: { yes: '/// kommentiert', no: 'unkommentiert' },
    pDesc: '„public“', nqDesc: '„unkommentiert“', pSide: 'Sichtbarkeit', qSide: 'Kommentar', mono: true }
];
function wasonWhy(set, c) {
  if (c.domain === 'P' && c.val) { return 'Muss umgedreht werden. Hier gilt die Bedingung. Steht auf der Rückseite ' + set.nqDesc + ', ist die Regel verletzt.'; }
  if (c.domain === 'P') { return 'Egal. Die Regel sagt nichts darüber, was bei „' + c.face + '“ gelten muss.'; }
  if (c.val) { return 'Egal, und das ist die klassische Falle. Die Folge ist hier schon erfüllt. Was auf der Rückseite steht, kann die Regel nicht mehr verletzen.'; }
  return 'Muss umgedreht werden. Die Folge fehlt. Steht auf der Rückseite ' + set.pDesc + ', ist die Regel verletzt.';
}
const WASON_STATION = {
  title: 'Karten umdrehen',
  tag: 'Station 4',
  blurb: 'Prüfe eine Regel mit so wenigen Handgriffen wie möglich. Ein berühmtes Experiment, an dem die meisten scheitern.',
  sample: '[ E ]  [ K ]  [ 4 ]  [ 7 ]',
  size: WASON.length,
  roundInfo: () => 'Pro Runde alle ' + WASON.length + ' Regeln',
  build() {
    return draw('wason', WASON, WASON.length).map(set => {
      const cards = shuffle([
        { domain: 'P', val: true, face: set.P.yes, back: Math.random() < 0.5 ? set.Qalt.yes : set.Qalt.no, backVal: null },
        { domain: 'P', val: false, face: set.P.no, back: Math.random() < 0.5 ? set.Qalt.yes : set.Qalt.no },
        { domain: 'Q', val: true, face: set.Q.yes, back: Math.random() < 0.5 ? set.Palt.yes : set.Palt.no },
        { domain: 'Q', val: false, face: set.Q.no, back: Math.random() < 0.5 ? set.Palt.yes : set.Palt.no }
      ]);
      return { set, cards };
    });
  },
  render(it, el) {
    const set = it.set;
    el.innerHTML =
      '<div class="sign"><div class="eyebrow">Die Regel</div><p class="rule">' + esc(set.rule) + '</p></div>' +
      '<p class="note" style="margin:0">' + esc(set.hint) + ' Welche Karten musst du umdrehen, um sicher zu prüfen, ob die Regel eingehalten wird? Keine mehr als nötig.</p>' +
      '<div class="cards">' + it.cards.map((c, i) =>
        '<button class="card3' + (set.mono ? ' mono' : '') + '" data-i="' + i + '" aria-pressed="false" aria-label="Karte ' + (i + 1) + ': ' + esc(c.face) + '"><div class="inner">' +
        '<div class="face"><small>' + (i + 1) + ' · ' + esc(c.domain === 'P' ? set.pSide : set.qSide) + '</small>' + esc(c.face) + '</div>' +
        '<div class="back"><small>Rückseite</small>' + esc(c.back) + '<span class="mark"></span></div></div></button>').join('') + '</div>' +
      '<button class="submit" id="checkBtn">Diese Karten umdrehen <kbd>Enter</kbd></button>';
    const toggle = i => {
      if (S.answered) { return; }
      const b = $$('.card3', el)[i];
      const on = !b.classList.contains('sel');
      b.classList.toggle('sel', on);
      b.setAttribute('aria-pressed', String(on));
    };
    $$('.card3', el).forEach(b => { b.onclick = () => toggle(+b.dataset.i); });
    it.cards.forEach((_, i) => { S.keys[String(i + 1)] = () => toggle(i); });
    const submit = () => {
      if (S.answered) { return; }
      const btns = $$('.card3', el);
      let ok = true;
      const lines = [];
      it.cards.forEach((c, i) => {
        const need = (c.domain === 'P' && c.val) || (c.domain === 'Q' && !c.val);
        const sel = btns[i].classList.contains('sel');
        if (need !== sel) { ok = false; }
        btns[i].classList.add('flipped');
        btns[i].classList.add(need ? 'need' : 'skip');
        if (need && !sel) { btns[i].classList.add('miss'); }
        const mark = $('.mark', btns[i]);
        mark.textContent = need ? 'musste geprüft werden' : 'war egal';
        mark.className = 'mark ' + (need ? 'w' : '');
        lines.push('<li><b>' + esc(c.face) + '</b> ' + (sel ? '(von dir gewählt) ' : '') + '– ' + esc(wasonWhy(set, c)) + '</li>');
      });
      $('#checkBtn').disabled = true;
      // Was the rule actually broken this time?
      const pCard = it.cards.find(c => c.domain === 'P' && c.val);
      const nqCard = it.cards.find(c => c.domain === 'Q' && !c.val);
      const viol = [];
      if (pCard.back === set.Qalt.no) { viol.push('„' + pCard.face + '“ hat auf der Rückseite „' + pCard.back + '“'); }
      if (nqCard.back === set.Palt.yes) { viol.push('„' + nqCard.face + '“ hat auf der Rückseite „' + nqCard.back + '“'); }
      const html = '<p>Richtig wären genau zwei Karten: „' + esc(pCard.face) + '“ und „' + esc(nqCard.face) + '“.</p>' +
        '<div class="sub">Karte für Karte</div><ul class="cardlist">' + lines.join('') + '</ul>' +
        '<p class="note">Diesmal ' + (viol.length ? 'war die Regel tatsächlich verletzt: ' + esc(viol.join(' und ')) + '.' : 'wurde die Regel eingehalten. Wissen konntest du das aber erst nach dem Umdrehen.') + '</p>';
      resolve(ok, html, ['WASON']);
    };
    $('#checkBtn').onclick = submit;
    S.keys.Enter = submit;
  }
};

MODES.wason = WASON_STATION;
