'use strict';

/* ---------- cheat sheet ---------- */
function renderSheet() {
  const A = { A: { pos: 'A', neg: 'nicht A' }, B: { pos: 'B', neg: 'nicht B' } };
  const t = (ast, keys) => truthTable(keys || ['A', 'B'], k => k, [{ label: 'Ergebnis', ast }]);
  const card = (title, op, text, ex, table, wide) =>
    '<div class="panel' + (wide ? ' wide' : '') + '"><h3>' + esc(title) + (op ? '<span class="op">' + op + '</span>' : '') + '</h3><p>' + text + '</p>' + (ex ? '<p class="ex">' + ex + '</p>' : '') + (table || '') + '</div>';
  $('#sheet').innerHTML =
    '<section class="hero" style="padding-bottom:8px"><h1>Spickzettel</h1><p>Alle Verknüpfungen auf einen Blick. W steht für wahr, F für falsch.</p></section>' +
    '<div class="sheet">' +
    card('UND', '&amp;&amp;', 'Streng: alle Teile müssen wahr sein.', 'Volljährig UND Ticket: Wer nur eins davon hat, bleibt draußen.', t(and(at('A'), at('B')))) +
    card('ODER', '||', 'Großzügig: ein wahrer Teil reicht, beide dürfen.', 'Ticket ODER Gästeliste: Wer beides hat, kommt natürlich auch rein.', t(or(at('A'), at('B')))) +
    card('NICHT', '!', 'Dreht den Wert um.', 'NICHT Turnschuhe: wahr, wenn jemand Lederschuhe trägt.', t(not(at('A')), ['A'])) +
    card('ENTWEDER–ODER', '^', 'Genau einer. Das ist das „oder“, das man im Alltag oft meint.', '„Kaffee oder Tee?“ heißt meistens: nicht beides.', t(xor(at('A'), at('B')))) +
    card('WENN A DANN B', '!A || B', 'Nur gebrochen, wenn A eintritt und B ausbleibt. Tritt A nicht ein, ist alles erlaubt.', 'Wenn es regnet, nehme ich den Schirm. Bei Sonne mit Schirm: kein Bruch.', t(imp(at('A'), at('B')))) +
    card('GENAU DANN, WENN', '==', 'Beide Seiten haben denselben Wert.', 'Licht an genau dann, wenn jemand im Raum ist.', t(iff(at('A'), at('B')))) +
    card('Umgangssprache übersetzen', '', '„A nur, wenn B“ = WENN A DANN B.<br>„Ohne B kein A“ = WENN A DANN B.<br>„A, es sei denn B“ = WENN NICHT B DANN A.<br>„Wer A ist, bleibt draußen“ = rein darf: NICHT A.', 'Die Richtung bei „nur wenn“ ist die häufigste Verwechslung.', '', true) +
    card('De Morgan', '', 'Zieht man ein NICHT in die Klammer, kippt UND zu ODER und umgekehrt.<br><code>!(a &amp;&amp; b) == !a || !b</code><br><code>!(a || b) == !a &amp;&amp; !b</code>', '„Wer Turnschuhe oder Jogginghose trägt, bleibt draußen“ heißt: rein darf, wer keine Turnschuhe UND keine Jogginghose trägt.', '', true) +
    card('Vorrang und Guards in C#', '', '<code>!</code> bindet am stärksten, dann <code>&amp;&amp;</code>, dann <code>||</code>. Also: <code>a || b &amp;&amp; c</code> = <code>a || (b &amp;&amp; c)</code>.<br>Ein Guard <code>if (X) return;</code> lässt den Rest nur laufen, wenn X falsch ist. Zwei Guards hintereinander: <code>!X &amp;&amp; !Y</code>.', '', '', true) +
    card('Regeln prüfen (Karten umdrehen)', '', 'Eine Regel WENN A DANN B kann nur ein Fall mit A und ohne B verletzen. Prüfe die Fälle mit A und die Fälle ohne B. Fälle mit B oder ohne A sind egal.', '', '', true) +
    card('Any und All', '', '<code>!list.Any(p)</code> = <code>list.All(!p)</code><br><code>!list.All(p)</code> = <code>list.Any(!p)</code>', 'All auf einer leeren Liste ist true, wie ein Wenn-dann ohne Anlass.', '') +
    card('bool? hat drei Werte', '', '<code>x != true</code> ist bei null wahr, <code>x == false</code> nicht. <code>!(x ?? false)</code> behandelt null wie false.', 'Typisch bei <code>user?.IsAdmin</code>.', '') +
    card('Kurzschluss', '', '<code>&amp;&amp;</code> und <code>||</code> hören auf, sobald das Ergebnis feststeht. Darum gehört der Null-Check nach links: <code>list != null &amp;&amp; list.Count &gt; 0</code>. Ein einzelnes <code>&amp;</code> wertet immer beide Seiten aus.', '', '', true) +
    card('Grenzfälle', '', 'Indizes laufen von 0 bis Length − 1. <code>a..b</code> schließt b aus, <code>^1</code> ist das letzte Element, <code>^0</code> zeigt hinter das Ende.<br>n Abstände haben n + 1 Pfosten. Von a bis b einschließlich sind es b − a + 1.<br>Substring, GetRange und Enumerable.Range erwarten als zweiten Parameter eine Anzahl.', '', '', true) +
    card('Maßstab & Koordinaten', '', 'Einpassen: <code>Math.Min(viewW / w, viewH / h)</code>, füllen: <code>Math.Max(…)</code>, Rand: <code>(viewW - w * scale) / 2</code>.<br>Welt → Bildschirm: <code>(world - left) * zoom</code>. Zurück: <code>screen / zoom + left</code>.<br>Bei Breiten und Mauswegen fällt <code>left</code> weg.<br>Einrasten: <code>Math.Round(x / grid) * grid</code>. Rasterzelle: <code>Math.Floor((double)x / size)</code>.', 'Zur Probe einen Punkt hin- und wieder zurückrechnen: Es muss derselbe herauskommen.', '', true) +
    '</div><div class="row" style="margin-top:18px"><button class="submit" id="sheetBack">Zurück zu den Stationen</button></div>';
  $('#sheetBack').onclick = goHome;
  showView('sheet');
}
