// Schaubild Neutrinos: Ein Neutrino stößt im Wassertank an, ein geladenes Teilchen fliegt weiter und sendet Tscherenkow-Licht aus.
// Tempo 60 bis 99 % der Lichtgeschwindigkeit im Vakuum, Richtung -20 bis 20 Grad. Kosinus des Winkels = 1 ÷ (Brechungsindex × Tempo).
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.neutrinos = worte => {
  "use strict";
  const { el, svg, zahl } = window.Hilfen;
  const { jetzt } = window.Sprache;
  const { w, setze, wort, regler, anzeige, zeigen } = window.Schaubild(worte);
  // Längen in Bildpunkten; Licht im Vakuum legt je Zeiteinheit einen Bildpunkt zurück.
  const N = 1.33, STOSS = { x: 220, y: 205 }, WAND = 370, HALB = 135, SPUR = 60, ANFLUG = 210, LAUF = 420, PAUSE = 260, JE_MS = 0.16, GRAD = Math.PI / 180;

  const tempo = regler("tempo", { von: 60, bis: 99, schritt: 1, sonst: 99, schreibe: wert => (wert / 100).toLocaleString(jetzt, { style: "percent" }) });
  const richtung = regler("richtung", { von: -20, bis: 20, schritt: 5, sonst: 0, schreibe: wert => zahl(Math.abs(wert)) + "°" + (wert ? " " + w(wert > 0 ? "oben" : "unten") : "") });
  const lichtwinkel = anzeige("lichtwinkel");
  const beta = () => tempo.wert() / 100;
  const theta = () => (beta() * N > 1 ? Math.acos(1 / (N * beta())) : 0);

  // ---------- Bild: Tank von der Seite, daneben die Sensorwand von vorn ----------
  const reihe = Array.from({ length: 27 }, (_, i) => (i - 13) * 10);
  const sensor = (cx, cy, ort) => ({ knoten: svg("circle", { class: "g-lichtsensor", cx, cy, r: 4 }), ort, ab: Infinity });
  const wand = reihe.flatMap(y => reihe.map(z => sensor(z, y, [WAND - STOSS.x, y, z])));
  const rand = [...reihe.map(y => sensor(WAND + 7, STOSS.y + y, [WAND - STOSS.x, y, 0])),
    ...[-1, 1].flatMap(seite => Array.from({ length: 27 }, (_, i) => 104 + i * 10).map(x => sensor(x, STOSS.y + seite * (HALB + 7), [x - STOSS.x, seite * HALB, 0])))];
  const kegel = svg("path", { class: "g-kegel" }), front = svg("path", { class: "g-strahl g-duenn" }), bahn = svg("path", { class: "g-spur" });
  const anflug = svg("path", { class: "g-anflug", d: `M10 ${STOSS.y}H${STOSS.x}` }), neutrino = svg("circle", { class: "g-teiler", cy: STOSS.y, r: 5 }), teilchen = svg("circle", { class: "g-raum", r: 6 });
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    svg("clipPath", { id: "g-tank" }, svg("rect", { x: 94, y: STOSS.y - HALB, width: WAND - 94, height: 2 * HALB })),
    svg("rect", { class: "g-wasser", x: 94, y: STOSS.y - HALB, width: WAND - 94, height: 2 * HALB }),
    svg("g", { "clip-path": "url(#g-tank)" }, kegel, front), ...rand.map(x => x.knoten), anflug, bahn, neutrino, teilchen,
    wort("neutrino", 10, STOSS.y - 14, "start"), wort("tank", 106, 94, "start"), wort("sensoren", 236, 376), wort("teilchen", 106, 326, "start"));
  const wandbild = svg("svg", { viewBox: "-140 -140 280 280", class: "g-wand", role: "img", "aria-label": w("wand") }, ...wand.map(x => x.knoten));

  // ---------- Rechnung ----------
  // Ein Sensor bekommt Licht von der Stelle s der Spur, von der aus er genau unter dem Lichtwinkel liegt; ab ist die Ankunftszeit nach dem Stoß.
  let zeit = ANFLUG + LAUF, d = [1, 0];
  function einstellen() {
    const v = theta(), a = richtung.wert() * GRAD;
    d = [Math.cos(a), -Math.sin(a)];
    for (const x of [...wand, ...rand]) {
      const laengs = x.ort[0] * d[0] + x.ort[1] * d[1], quer = Math.sqrt(Math.max(0, x.ort[0] ** 2 + x.ort[1] ** 2 + x.ort[2] ** 2 - laengs ** 2));
      const s = v ? laengs - quer / Math.tan(v) : -Infinity;
      x.ab = s >= -3 && s <= SPUR + 3 ? s / beta() + N * quer / Math.sin(v) : Infinity;
    }
    lichtwinkel.schreibe(v ? zahl(Math.round(v / GRAD)) + "°" : w("keinLicht"));
  }
  const punkt = (lang, dreh = 0, von = [0, 0]) => [von[0] + lang * (d[0] * Math.cos(dreh) - d[1] * Math.sin(dreh)), von[1] + lang * (d[1] * Math.cos(dreh) + d[0] * Math.sin(dreh))];
  const xy = ([x, y]) => `${(STOSS.x + x).toFixed(1)} ${(STOSS.y + y).toFixed(1)}`;
  function takt(dauer) {
    zeit = (zeit + dauer * JE_MS) % (ANFLUG + LAUF + PAUSE);
    const nach = Math.min(zeit - ANFLUG, LAUF), v = theta(), gestossen = nach >= 0;
    setze(neutrino, { cx: 10 + Math.min(zeit, ANFLUG), visibility: gestossen ? "hidden" : "visible" });
    const s = Math.max(0, Math.min(SPUR, nach * beta())), spitze = punkt(s);
    setze(teilchen, { cx: STOSS.x + spitze[0], cy: STOSS.y + spitze[1], visibility: gestossen ? "visible" : "hidden" });
    setze(bahn, { d: `M${xy([0, 0])}L${xy(spitze)}` });
    let flaechen = "", linien = "";
    if (gestossen && v) for (const seite of [-1, 1]) {
      const alt = punkt(nach / N, seite * v), neu = punkt(Math.max(0, nach - SPUR / beta()) / N, seite * v, spitze);
      flaechen += `M${xy([0, 0])}L${xy(alt)}L${xy(neu)}L${xy(spitze)}Z`;
      linien += `M${xy(alt)}L${xy(neu)}`;
    }
    setze(kegel, { d: flaechen });
    setze(front, { d: linien });
    for (const x of [...wand, ...rand]) x.knoten.classList.toggle("an", nach >= x.ab);
  }
  const satz = () => (!theta() ? "dunkel" : theta() < 25 * GRAD ? "klein" : "gross");
  return zeigen({ bild, seite: [el("figure", "g-verlauf", el("figcaption", null, w("wand")), wandbild), lichtwinkel.knoten, tempo.knoten, richtung.knoten], satz, einstellen, takt });
};
