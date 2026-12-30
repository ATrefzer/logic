'use strict';

/* ---------- global wiring ---------- */
$('#homeBtn').onclick = goHome;
$('#sheetBtn').onclick = renderSheet;
document.addEventListener('keydown', e => {
  if ($('#game').hidden || e.ctrlKey || e.metaKey || e.altKey) { return; }
  if (e.key === 'Enter' && e.target.tagName === 'BUTTON' && !(e.target.classList.contains('card3') && !S.answered)) { return; }
  if (S.answered) {
    if (e.key === 'Enter') { e.preventDefault(); next(); }
    return;
  }
  const f = S.keys[e.key];
  if (f) { e.preventDefault(); f(); }
});

goHome();
