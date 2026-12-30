'use strict';

/* ============================================================
   Station 6: Maßstab & Koordinaten (Einpassen, Welt/Bildschirm, Raster)
   ============================================================ */

/* Numbers in prose: German comma and a real minus sign. Code keeps the C# spelling. */
const num = v => String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−');
const calcSteps = lines => '<ol class="steps">' + lines.map(l => '<li><span class="expr mono">' + esc(l) + '</span></li>').join('') + '</ol>';
const pre = lines => '<pre class="code">' + lines.join('\n') + '</pre>';
const decl = (type, name, value, comment) => kw(type) + ' ' + name + ' = ' + value + ';' + (comment ? ' ' + cm('// ' + comment) : '');
const numOpts = (correct, wrongs) => textOpts(num(correct), wrongs.map(num));
const codeOpts = codes => shuffle(codes.map((c, i) => ({ html: '<code>' + esc(c) + '</code>', ok: i === 0 })));

/* Draws numbers until the correct answer and both typical mistakes differ. */
function distinct(make) {
  for (;;) {
    const v = make();
    if (new Set([v.good].concat(v.bad).map(num)).size === 1 + v.bad.length) { return v; }
  }
}

/* ---------- drawings ---------- */
const svg = (w, h, label, body) => '<svg class="fig" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + body + '</svg>';
const box = (cls, x, y, w, h) => '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>';
const label = (x, y, text, anchor, strong) => '<text' + (strong ? ' class="strong"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + esc(text) + '</text>';

/* The same content, once with the smaller and once with the larger factor, centred in the view */
function fitSvg(d) {
  const k = Math.min(170 / (d.w * d.max), 110 / (d.h * d.max));
  const hMax = d.h * d.max * k;
  const one = (cx, s, title, note) => {
    const r = (cls, w, h) => box(cls, cx - w * k / 2, 28 + (hMax - h * k) / 2, w * k, h * k);
    return label(cx, 16, title, 'middle', true) + r('view', d.W, d.H) + r('item', d.w * s, d.h * s) + label(cx, hMax + 48, note);
  };
  return svg(400, hMax + 56, 'Links der kleinere Faktor: alles sichtbar mit Rand. Rechts der größere Faktor: gefüllt, aber abgeschnitten.',
    one(100, d.min, 'Min = ' + num(d.min), 'alles sichtbar') + one(300, d.max, 'Max = ' + num(d.max), 'gefüllt'));
}

/* Two number lines on top of each other. pairs: [[upper value, lower value]], first and last span the lines */
function axesSvg(upper, lower, pairs) {
  const a = pairs[0], b = pairs[pairs.length - 1];
  const x = v => 40 + (v - a[0]) / (b[0] - a[0]) * 320;
  return svg(400, 136, upper + ' und ' + lower + ' im Vergleich',
    label(40, 14, upper, 'start') + label(40, 132, lower, 'start') +
    '<path class="axis" d="M40 48H360M40 92H360"/>' +
    pairs.map((p, i) => {
      const on = i > 0 && i < pairs.length - 1;
      return '<path class="' + (on ? 'link' : 'axis') + '" d="M' + x(p[0]) + ' 48V92"/>' +
        (on ? '<circle class="point" cx="' + x(p[0]) + '" cy="48" r="5"/><circle class="point" cx="' + x(p[0]) + '" cy="92" r="5"/>' : '') +
        label(x(p[0]), 38, num(p[0]), 'middle', on) + label(x(p[0]), 112, num(p[1]), 'middle', on);
    }).join(''));
}

/* ---------- puzzles ---------- */
function fitNumbers() {
  const [w, h] = pick([[400, 300], [200, 100], [300, 200], [160, 120], [200, 300]]);
  const [a, b] = shuffle([0.5, 1.5, 2, 2.5, 3]);
  return { w, h, W: w * a, H: h * b, a, b, min: Math.min(a, b), max: Math.max(a, b) };
}
function fitPuzzle(fill) {
  const d = fitNumbers();
  const good = fill ? d.max : d.min;
  return {
    q: esc(fill
      ? 'Ein Hintergrundbild mit ' + d.w + ' × ' + d.h + ' Pixeln soll ein Fenster mit ' + d.W + ' × ' + d.H + ' Pixeln lückenlos füllen, ohne verzerrt zu werden. Überstehendes darf abgeschnitten werden. Welcher Faktor ist der kleinste, der reicht?'
      : 'Ein Bild mit ' + d.w + ' × ' + d.h + ' Pixeln soll in ein Fenster mit ' + d.W + ' × ' + d.H + ' Pixeln. Es soll ganz zu sehen, möglichst groß und nicht verzerrt sein. Welcher Faktor passt?'),
    opts: numOpts(good, [fill ? d.min : d.max, (d.a + d.b) / 2]), tags: ['EINPASSEN'],
    explain: () => calcSteps(['Breite: ' + d.W + ' / ' + d.w + ' = ' + num(d.a), 'Höhe: ' + d.H + ' / ' + d.h + ' = ' + num(d.b)]) +
      '<p>' + (fill
        ? 'Der größere Faktor gewinnt. Mit ' + num(d.min) + ' bliebe in einer Richtung eine Lücke.'
        : 'Der kleinere Faktor gewinnt. Mit ' + num(d.max) + ' würde das Bild in einer Richtung überstehen.') + '</p>' + fitSvg(d)
  };
}

const SCALE_MC = [
  { tier: 1, make: () => fitPuzzle(false) },
  { tier: 1, make: () => fitPuzzle(true) },
  { tier: 1, make: () => {
    const s = rnd(3, 6);
    return {
      q: 'Du exportierst ein Bild mit Faktor ' + s + ' statt mit Faktor 1. Wie viel mal so viele Pixel hat die Datei?',
      opts: numOpts(s * s, [s, 2 * s]), tags: ['FLAECHE'],
      explain: () => '<p>Das Bild wird ' + s + '-mal so breit und ' + s + '-mal so hoch: ' + s + ' · ' + s + ' = ' + s * s + '. Genauso wächst der Speicher für das unkomprimierte Bild.</p>'
    };
  } },
  { tier: 1, make: () => {
    const [W, w] = pick([[500, 400], [900, 600], [700, 400], [1000, 400], [300, 400]]);
    const good = Math.floor(W / w);
    return {
      top: pre([decl('int', 'viewWidth', W), decl('int', 'imageWidth', w), decl('double', 'scale', 'viewWidth / imageWidth')]),
      q: 'Welchen Wert hat <code>scale</code>?',
      opts: textOpts(good, [W / w, good + 1]), tags: ['INTDIV'],
      explain: () => '<p>Beide Seiten sind <code>int</code>, also rechnet C# ganzzahlig: ' + W + ' / ' + w + ' ergibt ' + good + '. Erst dieses Ergebnis wird in <code>double</code> umgewandelt.' +
        (good === 0 ? ' Mit Faktor 0 ist das Bild komplett verschwunden.' : '') + ' Richtig wäre <code>(double)viewWidth / imageWidth</code> = ' + W / w + '.</p>'
    };
  } },
  { tier: 1, make: () => {
    const z = pick([2, 4, 5]), d = z * rnd(3, 12) * 2;
    return {
      top: pre([decl('double', 'zoom', z, 'Pixel pro Welteinheit')]),
      q: esc('Jemand zieht die Karte mit der Maus ' + d + ' Pixel nach rechts. Um wie viele Welteinheiten muss sie sich verschieben, damit sie an der Maus klebt?'),
      opts: numOpts(d / z, [d * z, d]), tags: ['STRECKE'],
      explain: () => calcSteps(['Pixel → Welt: ' + d + ' / ' + z + ' = ' + num(d / z)]) +
        '<p>Eine Welteinheit ist ' + z + ' Pixel breit, also sind es weniger Welteinheiten als Pixel. Ohne die Division läuft die Karte der Maus davon.</p>'
    };
  } },
  { tier: 1, make: () => {
    const f = pick([1.25, 1.5]), l = 100 * rnd(2, 6), p = l * f;
    return {
      q: esc('Windows steht auf ' + f * 100 + ' % Skalierung: Was im Programm 100 breit ist, belegt auf dem Monitor ' + f * 100 + ' Pixel. In einem Screenshot beginnt ein Button bei Pixel ' + num(p) + '. Welches x hat er im Programm?'),
      opts: numOpts(l, [p - p * (f - 1), p * f]), tags: ['DPI'],
      explain: () => calcSteps(['Programm → Monitor: ' + l + ' * ' + num(f) + ' = ' + num(p), 'Monitor → Programm: ' + num(p) + ' / ' + num(f) + ' = ' + l]) +
        '<p>' + num(f * 100 - 100) + ' % abzuziehen hebt ' + num(f * 100 - 100) + ' % Aufschlag nicht auf, weil sich die Prozente dann auf den größeren Wert beziehen. Die Maße im Programm heißen logische Einheiten, die Bildpunkte auf dem Monitor physische Pixel.</p>'
    };
  } },
  { tier: 2, make: () => {
    const d = distinct(() => {
      const w = pick([200, 300, 400]), s = pick([1.5, 2, 2.5]), W = w * s + 100 * rnd(1, 5);
      return { w, s, W, good: (W - w * s) / 2, bad: [(W - w) / 2, W - w * s] };
    });
    return {
      q: esc('Ein ' + d.w + ' Pixel breites Bild wird mit Faktor ' + num(d.s) + ' gezeichnet und waagerecht in einem ' + d.W + ' Pixel breiten Fenster zentriert. Bei welchem x beginnt es?'),
      opts: numOpts(d.good, d.bad), tags: ['RAND'],
      explain: () => calcSteps(['Breite im Fenster: ' + d.w + ' * ' + num(d.s) + ' = ' + num(d.w * d.s), 'frei bleiben: ' + d.W + ' − ' + num(d.w * d.s) + ' = ' + num(d.bad[1]), 'je Seite: ' + num(d.bad[1]) + ' / 2 = ' + num(d.good)]) +
        svg(400, 86, 'Bild im Fenster mit gleichem Rand links und rechts',
          box('view', 10, 26, 380, 50) + box('item', 10 + d.good / d.W * 380, 32, d.w * d.s / d.W * 380, 38) +
          label(10 + d.good / d.W * 380, 16, 'x = ' + num(d.good), 'middle', true))
    };
  } },
  { tier: 2, make: () => {
    const d = distinct(() => {
      const left = 10 * rnd(2, 12), z = pick([2, 4, 5]), k = 10 * rnd(1, 6), x = left + k;
      return { left, z, x, good: k * z, bad: [x * z - left, k / z] };
    });
    const span = Math.ceil((d.x - d.left) * 1.6 / 10) * 10;
    return {
      top: pre([decl('double', 'left', d.left, 'Welt-x am linken Fensterrand'), decl('double', 'zoom', d.z, 'Pixel pro Welteinheit')]),
      q: esc('Auf welchem Pixel im Fenster landet der Weltpunkt x = ' + d.x + '?'),
      opts: numOpts(d.good, d.bad), tags: ['WELT'],
      explain: () => calcSteps(['Abstand vom linken Rand: ' + d.x + ' − ' + d.left + ' = ' + (d.x - d.left), 'in Pixel: ' + (d.x - d.left) + ' * ' + d.z + ' = ' + d.good]) +
        '<p>Erst verschieben, dann skalieren. Probe: Der linke Rand selbst muss auf Pixel 0 landen.</p>' +
        axesSvg('Welt', 'Fenster (Pixel)', [[d.left, 0], [d.x, d.good], [d.left + span, span * d.z]])
    };
  } },
  { tier: 2, make: () => {
    const d = distinct(() => {
      const left = 10 * rnd(1, 4), z = pick([2, 3, 4]), w = 10 * rnd(5, 9), x = left + 10 * rnd(1, 5);
      return { left, z, w, x, good: w * z, bad: [(w - left) * z, w] };
    });
    return {
      top: pre([decl('double', 'left', d.left, 'Welt-x am linken Fensterrand'), decl('double', 'zoom', d.z, 'Pixel pro Welteinheit')]),
      q: esc('Ein Rechteck beginnt in der Welt bei x = ' + d.x + ' und ist ' + d.w + ' breit. Wie breit ist es im Fenster?'),
      opts: numOpts(d.good, d.bad), tags: ['STRECKE'],
      explain: () => calcSteps(['linke Kante: (' + d.x + ' − ' + d.left + ') * ' + d.z + ' = ' + (d.x - d.left) * d.z, 'rechte Kante: (' + (d.x + d.w) + ' − ' + d.left + ') * ' + d.z + ' = ' + (d.x + d.w - d.left) * d.z, 'Breite: ' + (d.x + d.w - d.left) * d.z + ' − ' + (d.x - d.left) * d.z + ' = ' + d.good]) +
        '<p>Die Verschiebung steckt in beiden Kanten und hebt sich auf. Kürzer: ' + d.w + ' * ' + d.z + ' = ' + d.good + '.</p>'
    };
  } },
  { tier: 2, make: () => {
    const d = distinct(() => {
      const z = pick([2, 4, 5]), H = 100 * rnd(3, 6), y = 10 * rnd(1, 5);
      return { z, H, y, good: H - y * z, bad: [y * z, H - y] };
    });
    const sy = d.good / d.H * 100;
    return {
      top: pre([decl('int', 'height', d.H, 'Fensterhöhe in Pixeln'), decl('double', 'zoom', d.z, 'Pixel pro Welteinheit')]),
      q: esc('In der Welt liegt y = 0 am unteren Fensterrand und y wächst nach oben. Im Fenster ist y = 0 oben. Auf welchem Pixel-y landet der Weltpunkt y = ' + d.y + '?'),
      opts: numOpts(d.good, d.bad), tags: ['YACHSE'],
      explain: () => calcSteps(['von unten: ' + d.y + ' * ' + d.z + ' = ' + d.y * d.z + ' Pixel', 'von oben: ' + d.H + ' − ' + d.y * d.z + ' = ' + d.good]) +
        svg(400, 124, 'Punkt im Fenster, links von oben gezählt, rechts von unten',
          box('view', 120, 12, 160, 100) + '<path class="link" d="M120 ' + (12 + sy) + 'H280"/><circle class="point" cx="200" cy="' + (12 + sy) + '" r="5"/>' +
          (sy > 14 ? label(112, 16, '0', 'end') : '') + (sy < 86 ? label(112, 116, num(d.H), 'end') + label(288, 116, '0', 'start') : '') + label(112, 16 + sy, num(d.good), 'end', true) +
          label(288, 16 + sy, num(d.y), 'start', true) +
          label(60, 66, 'Pixel ↓', 'middle') + label(345, 66, 'Welt ↑', 'middle'))
    };
  } },
  { tier: 2, make: () => {
    const d = distinct(() => {
      const min = 10 * rnd(1, 5), range = 10 * pick([4, 5, 8]), W = range * pick([5, 10]), v = min + range * pick([0.25, 0.5, 0.75]);
      return { min, max: min + range, W, v, good: (v - min) / range * W, bad: [v / (min + range) * W, v / range * W] };
    });
    return {
      top: pre([decl('double', 'min', d.min), decl('double', 'max', d.max), decl('double', 'width', d.W, 'Pixel')]),
      q: esc('Ein Diagramm zeigt den Bereich von min bis max auf der ganzen Breite. Bei welchem Pixel-x liegt der Wert ' + num(d.v) + '?'),
      opts: numOpts(d.good, d.bad), tags: ['NORM'],
      explain: () => calcSteps(['min abziehen: ' + num(d.v) + ' − ' + d.min + ' = ' + num(d.v - d.min), 'Anteil: ' + num(d.v - d.min) + ' / (' + d.max + ' − ' + d.min + ') = ' + num((d.v - d.min) / (d.max - d.min)), 'in Pixel: ' + num((d.v - d.min) / (d.max - d.min)) + ' * ' + d.W + ' = ' + num(d.good)]) +
        axesSvg('Wert', 'Pixel', [[d.min, 0], [d.v, d.good], [d.max, d.W]])
    };
  } },
  { tier: 2, make: () => {
    const [n, gap] = pick([[4, 60], [4, 120], [5, 60], [5, 90], [5, 120], [9, 45], [9, 90]]), W = gap * (n - 1);
    return {
      q: esc(n + ' Messpunkte sollen gleichmäßig über ' + W + ' Pixel verteilt werden. Der erste liegt ganz links, der letzte ganz rechts. Wie groß ist der Abstand zwischen zwei Punkten?'),
      opts: numOpts(gap, [W / n, W / (n + 1)]), tags: ['ZAUN'],
      explain: () => calcSteps(['Abstände: ' + n + ' − 1 = ' + (n - 1), 'je Abstand: ' + W + ' / ' + (n - 1) + ' = ' + gap]) +
        svg(400, 40, n + ' Punkte auf einer Linie', '<path class="axis" d="M20 20H380"/>' + Array.from({ length: n }, (_, i) => '<circle class="point" cx="' + (20 + i * 360 / (n - 1)) + '" cy="20" r="5"/>').join('')) +
        '<p>Mit ' + W + ' / ' + n + ' endet der letzte Punkt einen Abstand zu früh.</p>'
    };
  } },
  { tier: 3, make: () => {
    const left = 10 * rnd(2, 9), z = pick([2, 4, 5]), w = left + 10 * rnd(1, 9), s = (w - left) * z;
    return {
      top: pre([kw('double') + ' screen = (world - left) * zoom;']),
      q: 'Welche Zeile rechnet zurück, zum Beispiel für einen Mausklick?',
      opts: codeOpts(['world = screen / zoom + left', 'world = (screen + left) / zoom', 'world = screen / zoom - left']), tags: ['WELT'],
      explain: () => '<p>Rückwärts heißt: letzten Schritt zuerst aufheben. Also erst teilen, dann addieren. Probe mit left = ' + left + ', zoom = ' + z + ' und world = ' + w + ', das ergibt screen = ' + s + ':</p>' +
        calcSteps(['screen / zoom + left = ' + num(s / z + left) + ' (stimmt)', '(screen + left) / zoom = ' + num((s + left) / z), 'screen / zoom − left = ' + num(s / z - left)])
    };
  } },
  { tier: 3, make: () => {
    const size = pick([16, 32, 50]), q = rnd(0, 2), x = -(q * size + rnd(3, size - 3));
    return {
      top: pre([decl('int', 'size', size, 'Zelle 0 geht von 0 bis ' + (size - 1)), decl('int', 'x', x, 'links vom Ursprung'), decl('int', 'cell', 'x / size')]),
      q: 'Welchen Wert hat <code>cell</code>?',
      opts: numOpts(-q, [-q - 1, -q - 2]), tags: ['ZELLE'],
      explain: () => '<p>' + num(x) + ' / ' + size + ' ist etwa ' + num(x / size) + '. Die int-Division schneidet Richtung 0 ab und liefert ' + num(-q) + '. Tatsächlich liegt x in Zelle ' + num(-q - 1) + '.' +
        (q === 0 ? ' Damit landen links und rechts vom Ursprung zwei Zellen in derselben Zelle 0.' : '') + ' Richtig rechnet <code>(int)Math.Floor((double)x / size)</code>.</p>' +
        svg(400, 74, 'Zellen links und rechts vom Ursprung', [-3, -2, -1, 0].map((c, i) => box(c === -q - 1 ? 'item' : 'view', 40 + i * 80, 20, 80, 30) + label(80 + i * 80, 40, num(c), 'middle', true)).join('') +
          label(280, 68, 'x = 0') + '<circle class="point" cx="' + (280 + x / size * 80) + '" cy="20" r="5"/>' + label(280 + x / size * 80, 12, 'x = ' + num(x)))
    };
  } },
  { tier: 3, make: () => {
    const g = pick([10, 20, 25]), k = rnd(2, 6), x = k * g + Math.ceil(g / 2) + rnd(1, 3);
    return {
      top: pre([decl('double', 'grid', g), decl('double', 'x', x)]),
      q: 'Welcher Ausdruck rastet <code>x</code> auf die nächstgelegene Rasterlinie ein?',
      opts: codeOpts(['Math.Round(x / grid) * grid', 'Math.Floor(x / grid) * grid', 'Math.Round(x * grid) / grid']), tags: ['RASTER'],
      explain: () => calcSteps(['Math.Round(x / grid) * grid = ' + (k + 1) * g, 'Math.Floor(x / grid) * grid = ' + k * g, 'Math.Round(x * grid) / grid = ' + x]) +
        '<p>' + x + ' liegt zwischen ' + k * g + ' und ' + (k + 1) * g + ', näher an ' + (k + 1) * g + '. Floor nimmt immer die Linie davor. Der dritte Ausdruck rundet auf Bruchteile von 1 statt auf Vielfache von ' + g + '.</p>'
    };
  } },
  { tier: 3, make: () => {
    const w = 20 * rnd(2, 5), s = pick([2, 3]), x = w * (s - 1) / 2 + 10 * rnd(3, 9), good = x - w * (s - 1) / 2;
    const k = 340 / (x + w * s), r = (cls, a, b, y) => box(cls, 20 + a * k, y, b * k, 28);
    return {
      q: esc('Ein Rechteck beginnt bei x = ' + x + ' und ist ' + w + ' breit. Es wird mit Faktor ' + s + ' um seine eigene Mitte vergrößert. Bei welchem x beginnt es danach?'),
      opts: numOpts(good, [x * s, x]), tags: ['ZOOM'],
      explain: () => calcSteps(['Mitte: ' + x + ' + ' + w + ' / 2 = ' + (x + w / 2), 'neue Breite: ' + w + ' * ' + s + ' = ' + w * s, 'neuer Anfang: ' + (x + w / 2) + ' − ' + w * s + ' / 2 = ' + good]) +
        '<p>' + x + ' * ' + s + ' = ' + x * s + ' wäre die Vergrößerung um den Ursprung. Dabei wandert das Rechteck weg.</p>' +
        svg(400, 74, 'Rechteck vorher gestrichelt, nachher gefüllt, gleiche Mitte', '<path class="axis" d="M20 48H380"/>' + r('item', good, w * s, 20) + r('old', x, w, 20) +
          label(20 + good * k, 68, num(good), 'middle', true) + label(20 + x * k, 12, num(x)))
    };
  } },
  { tier: 3, make: () => {
    const d = distinct(() => {
      const z = pick([1, 2]), z2 = z * 2, w = 10 * rnd(5, 12), o = 10 * rnd(1, 9), m = w * z + o;
      return { z, z2, w, o, m, good: m - w * z2, bad: [o, o * 2] };
    });
    return {
      top: pre([kw('double') + ' screen = world * zoom + offset;', '', decl('double', 'zoom', d.z), decl('double', 'offset', d.o)]),
      q: esc('Die Maus steht auf Pixel ' + d.m + '. Das Mausrad ändert zoom von ' + d.z + ' auf ' + d.z2 + '. Welcher neue offset hält den Punkt unter der Maus fest?'),
      opts: numOpts(d.good, d.bad), tags: ['ZOOM'],
      explain: () => calcSteps(['Weltpunkt: (' + d.m + ' − ' + d.o + ') / ' + d.z + ' = ' + d.w, 'nach dem Zoom: ' + d.w + ' * ' + d.z2 + ' = ' + d.w * d.z2, 'fehlt bis zur Maus: ' + d.m + ' − ' + d.w * d.z2 + ' = ' + num(d.good)]) +
        '<p>Mit unverändertem offset springt der Punkt auf Pixel ' + (d.w * d.z2 + d.o) + ', die Karte rutscht unter der Maus weg.</p>'
    };
  } }
];

const SCALE = {
  title: 'Maßstab & Koordinaten',
  tag: 'Station 6 · Bonus',
  blurb: 'Einpassen, zentrieren, zoomen, einrasten. Mal oder geteilt, und was zuerst?',
  sample: 'screen = (world - left) * zoom',
  size: 10,
  roundInfo: () => 'Pro Runde 10 von ' + SCALE_MC.length + ' Aufgaben, die Zahlen sind jedes Mal neu',
  build: () => draw('scale', SCALE_MC, 10).sort(byTier).map(p => p.make()),
  render(it, el) { renderChoice(el, it); }
};

MODES.scale = SCALE;
