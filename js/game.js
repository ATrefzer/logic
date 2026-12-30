'use strict';

/* ============================================================
   Game controller
   ============================================================ */
const S = { mode: null, items: [], i: 0, score: 0, streak: 0, results: [], answered: false, keys: {} };
const BEST_KEY = 'wenn-und-aber-best';
function loadBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } }
function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { /* storage unavailable */ } }

function showView(id) {
  ['home', 'game', 'end', 'sheet'].forEach(v => { $('#' + v).hidden = v !== id; });
  window.scrollTo(0, 0);
}

function hintBox(structHtml) {
  return '<div class="hintbox"><button class="ghost" id="hintBtn">Struktur zeigen (halbe Punkte) <kbd>H</kbd></button><div class="struct" id="struct" hidden>' + structHtml + '</div></div>';
}
function wireHint(it) {
  const b = $('#hintBtn');
  if (!b) { return; }
  const f = () => { if (S.answered) { return; } it.hint = true; revealHint(); };
  b.onclick = f;
  S.keys.h = f;
  S.keys.H = f;
}
function revealHint() {
  const s = $('#struct');
  const b = $('#hintBtn');
  if (s) { s.hidden = false; }
  if (b) { b.hidden = true; }
}
function wireBinary(fn) {
  const go = v => { if (!S.answered) { fn(v); } };
  $$('.ans', $('#stage')).forEach(b => { b.onclick = () => go(b.dataset.a === '1'); });
  S.keys.ArrowLeft = () => go(false);
  S.keys.ArrowRight = () => go(true);
}
function markBinary(chosen, truth) {
  $$('.ans', $('#stage')).forEach(b => {
    const v = b.dataset.a === '1';
    b.disabled = true;
    if (v === truth) { b.classList.add('is-right'); }
    else if (v === chosen) { b.classList.add('is-wrong'); }
  });
}

function startMode(m) {
  S.mode = m;
  S.items = MODES[m].build();
  S.i = 0; S.score = 0; S.streak = 0; S.results = [];
  $('#gTitle').textContent = MODES[m].title;
  showView('game');
  renderItem();
}
function renderPips() {
  $('#pips').innerHTML = S.items.map((_, i) => {
    const r = S.results[i];
    return '<span class="pip ' + (r ? (r.ok ? 'ok' : 'bad') : (i === S.i ? 'cur' : '')) + '"></span>';
  }).join('');
}
function renderItem() {
  S.answered = false;
  S.keys = {};
  $('#fb').hidden = true;
  $('#gScore').textContent = S.score;
  $('#gStreak').textContent = S.streak;
  renderPips();
  MODES[S.mode].render(S.items[S.i], $('#stage'));
}
function resolve(ok, html, tags) {
  if (S.answered) { return; }
  S.answered = true;
  const it = S.items[S.i];
  const pts = ok ? (it.hint ? 5 : 10) : 0;
  S.score += pts;
  S.streak = ok ? S.streak + 1 : 0;
  S.results.push({ ok, tags });
  $('#gScore').textContent = S.score;
  $('#gStreak').textContent = S.streak;
  renderPips();
  const last = S.i === S.items.length - 1;
  const fb = $('#fb');
  fb.className = 'fb ' + (ok ? 'ok' : 'bad');
  fb.innerHTML =
    '<div class="fb-head"><h3>' + (ok ? (it.hint ? 'Richtig, mit Hinweis (+5)' : 'Richtig (+10)') : 'Daneben') + '</h3>' +
    '<button class="next" id="nextBtn">' + (last ? 'Auswertung' : 'Weiter') + ' <kbd>Enter</kbd></button></div>' +
    html + (ok ? '' : tipHtml(tags));
  fb.hidden = false;
  $('#nextBtn').onclick = next;
  $('#nextBtn').focus({ preventScroll: true });
  fb.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
}
function next() {
  S.i++;
  if (S.i >= S.items.length) { endRound(); } else { renderItem(); window.scrollTo({ top: 0 }); }
}
function endRound() {
  const max = S.items.length * 10;
  const right = S.results.filter(r => r.ok).length;
  const best = loadBest();
  const isBest = !(S.mode in best) || S.score > best[S.mode];
  if (isBest) { best[S.mode] = S.score; saveBest(best); }
  const miss = {};
  S.results.filter(r => !r.ok).forEach(r => [...new Set(r.tags)].forEach(t => { miss[t] = (miss[t] || 0) + 1; }));
  const missTags = Object.keys(miss).sort((a, b) => miss[b] - miss[a]);
  const pct = S.score / max;
  const verdict = pct >= 0.9 ? 'Da sitzt jede Verknüpfung.' : pct >= 0.7 ? 'Solide. Ein, zwei Stolpersteine sind noch drin.' : pct >= 0.5 ? 'Auf gutem Weg. Schau dir die Stolpersteine unten an.' : 'Das ist Übungssache. Der Spickzettel hilft beim nächsten Durchgang.';
  $('#end').innerHTML =
    '<div class="panel end" style="margin-top:16px"><div class="eyebrow">' + esc(MODES[S.mode].title) + ' · Auswertung</div>' +
    '<div class="bigscore">' + S.score + '<span> / ' + max + ' Punkte</span></div>' +
    '<p style="margin:0">' + right + ' von ' + S.items.length + ' richtig. ' + esc(verdict) + (isBest && S.score > 0 ? ' Neuer Bestwert.' : '') + '</p>' +
    (missTags.length ? '<div><div class="sub">Deine Stolpersteine</div><div class="tip" style="background:var(--panel-2)">' +
      missTags.map(t => '<div><b>' + esc(TAGS[t][0]) + ' (' + miss[t] + '×):</b> ' + esc(TAGS[t][1]) + '</div>').join('') + '</div></div>' : '') +
    '<div class="row"><button class="submit" id="againBtn">Neue Runde</button><button class="ghost" id="backBtn">Andere Station</button></div></div>';
  showView('end');
  $('#againBtn').onclick = () => startMode(S.mode);
  $('#backBtn').onclick = goHome;
  $('#againBtn').focus({ preventScroll: true });
}

function goHome() {
  const best = loadBest();
  const max = { door: 100, code: 100, promise: 100, wason: 50, grenz: 100 };
  $('#stations').innerHTML = Object.keys(MODES).map(k => {
    const m = MODES[k];
    return '<button class="station' + (k === 'grenz' ? ' wide' : '') + '" data-m="' + k + '"><div class="eyebrow">' + m.tag + '</div><h2>' + esc(m.title) + '</h2><p>' + esc(m.blurb) + '</p>' +
      '<div class="sample">' + esc(m.sample) + '</div>' +
      '<div class="meta"><span>' + esc(m.roundInfo()) + '</span><span>Bestwert <b>' + (k in best ? best[k] : '–') + '</b> / ' + max[k] + '</span></div></button>';
  }).join('');
  $$('.station').forEach(b => { b.onclick = () => startMode(b.dataset.m); });
  showView('home');
}
