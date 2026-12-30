'use strict';

/* ---------- concept tips ---------- */
const TAGS = {
  UND: ['UND', 'UND ist streng: Alle Teile müssen wahr sein. Ein einziges Falsch macht das Ganze falsch.'],
  ODER: ['ODER', 'ODER ist großzügig: Ein wahrer Teil reicht. Es dürfen auch beide wahr sein. Das ist das „oder“ der Logik, nicht das „entweder oder“ aus dem Alltag.'],
  NICHT: ['NICHT', 'NICHT dreht den Wert um. Werte zuerst aus, was in der Klammer steht, und kehre erst dann um.'],
  DEMORGAN: ['De Morgan', 'Eine Verneinung über einer Klammer dreht auch den Verknüpfer um: NICHT (A ODER B) = NICHT A UND NICHT B. NICHT (A UND B) = NICHT A ODER NICHT B.'],
  WENNDANN: ['WENN–DANN', 'WENN A DANN B ist nur in einem einzigen Fall verletzt: A gilt und B nicht. Gilt A nicht, ist die Aussage automatisch erfüllt.'],
  XOR: ['ENTWEDER–ODER', 'Genau einer der beiden Teile muss wahr sein. Beide wahr oder beide falsch ergibt falsch.'],
  NURWENN: ['NUR WENN', '„A nur, wenn B“ heißt: WENN A DANN B. Die Richtung dreht sich gegenüber dem Satzbau. B allein garantiert A nicht.'],
  IFF: ['GENAU DANN, WENN', 'Beide Seiten müssen denselben Wert haben, also beide wahr oder beide falsch.'],
  ESSEIDENN: ['ES SEI DENN', '„A, es sei denn B“ heißt logisch: WENN NICHT B, DANN A. Tritt B ein, verspricht der Satz gar nichts.'],
  KONTRA: ['OHNE … KEIN', '„Ohne B kein A“ heißt: WENN A DANN B. Gleichwertig ist: WENN NICHT B, DANN NICHT A.'],
  VORRANG: ['Vorrang in C#', '&& bindet stärker als ||. Der Ausdruck a || b && c bedeutet a || (b && c). Im Zweifel Klammern setzen.'],
  GUARD: ['Guard Clause', 'Ein Guard (if … return;) beschreibt, wann abgebrochen wird. Der Code danach läuft nur, wenn die Guard-Bedingung falsch ist.'],
  WASON: ['Regeln prüfen', 'Verletzen kann eine Regel WENN A DANN B nur ein Fall mit A und ohne B. Umdrehen musst du also die Karte mit A und die Karte ohne B. Die Karte mit B ist egal.'],
  VERGLEICH: ['Vergleiche verneinen', 'Das Gegenteil von < ist >=, nicht >. Verneint man eine ganze Bereichsprüfung, kippt außerdem && zu ||.'],
  WEDER: ['Weder … noch', '„Weder A noch B“ heißt x != A && x != B. Mit || ist die Bedingung immer wahr, weil x nie gleichzeitig A und B sein kann.'],
  PATTERN: ['Patterns in C#', 'In Patterns bindet not stärker als or: is not \'a\' or \'b\' heißt (is not \'a\') or (is \'b\'). Gemeint ist fast immer is not (\'a\' or \'b\').'],
  NULLABLE: ['bool?', 'Ein bool? hat drei Werte: true, false und null. != true ist auch bei null wahr, == false dagegen nicht.'],
  KURZSCHLUSS: ['Kurzschluss', '&& und || werten von links nach rechts aus und hören auf, sobald das Ergebnis feststeht. Darum schützt list != null && list.Count > 0 vor dem Null-Zugriff, in umgekehrter Reihenfolge nicht. & und | werten immer beide Seiten aus.'],
  LINQ: ['Any und All', '!Any(p) ist dasselbe wie All(!p), und !All(p) dasselbe wie Any(!p). All auf einer leeren Sequenz ist immer true.'],
  ELSE: ['else if', 'Ein else if läuft nur, wenn alle Bedingungen davor falsch waren. Diese Verneinung steckt unsichtbar mit in der Bedingung.'],
  ABSORPTION: ['Absorption', 'a || (a && b) ist einfach a: Ist a wahr, ist alles wahr. Ist a falsch, ist auch die Klammer falsch.'],
  XOR3: ['XOR mit drei Werten', 'a ^ b ^ c ist wahr, wenn eine ungerade Anzahl wahr ist, also auch bei allen dreien. Für „genau einer“ reicht das nicht.'],
  SCHLEIFE: ['Schleifengrenzen', 'Ein Array mit n Elementen hat die Indizes 0 bis n − 1. Vorwärts: i = 0; i < n. Rückwärts: i = n − 1; i >= 0. Ein <= n oder ein Start bei n ist fast immer ein Fehler.'],
  RANGE: ['Ranges in C#', 'a..b schließt a ein und b aus. ^1 ist das letzte Element, ^0 zeigt hinter das Ende: arr[^0] wirft eine Exception, arr[..^0] liefert alles.'],
  ZAUN: ['Zaunpfahl', 'Zählst du Punkte oder Abstände? n Abstände haben n + 1 Pfosten. Von a bis b einschließlich sind es b − a + 1 Elemente.'],
  PARAM: ['Länge oder Ende?', 'Bei Substring(start, length), GetRange(index, count) und Enumerable.Range(start, count) ist der zweite Parameter eine Anzahl, kein Endindex.'],
  PAGE: ['Aufrunden', 'Seitenzahl = (total + pageSize − 1) / pageSize. total / pageSize + 1 stimmt nur, wenn die Division einen Rest hat.'],
  REMOVE: ['Index-Verschiebung', 'Entfernst du Element i, rutschen alle folgenden eine Position nach vorn. Das nächste Element landet auf i und wird übersprungen. Rückwärts iterieren oder RemoveAll verwenden.']
};
