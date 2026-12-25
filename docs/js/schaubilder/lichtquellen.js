// Schaubild Licht- und Neutronenquellen: Elektronen laufen im Slalom durch eine Magnetreihe (Undulator) und senden Licht aus.
// Energie 1 bis 8 GeV, Magnetstärke K 0,5 bis 3. Wellenlänge = Periode ÷ (2 γ²) × (1 + K² ÷ 2), Periode fest 3 cm.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.lichtquellen = worte => {
  "use strict";
  const { el, svg, zahl } = window.Hilfen;
  const { w, setze, wort, regler, anzeige, zeigen } = window.Schaubild(worte);
  const PERIODE = 0.03, RUHE_MEV = 0.511, HC = 1.24, ATOME = 0.15, ANFANG = 36, BREIT = 28, ZAHL = 8, ENDE = ANFANG + BREIT * ZAHL, HOEHE = 190;

  const energie = regler("energie", { von: 1, bis: 8, schritt: 0.5, sonst: 3, schreibe: wert => zahl(wert) + "\u00a0GeV" });
  const staerke = regler("staerke", { von: 0.5, bis: 3, schritt: 0.1, sonst: 1, schreibe: wert => "K\u00a0=\u00a0" + zahl(wert) });
  const welle = anzeige("welle"), photon = anzeige("photon");
  // Wellenlänge in Nanometern
  const laenge = () => PERIODE / (2 * (energie.wert() * 1000 / RUHE_MEV) ** 2) * (1 + staerke.wert() ** 2 / 2) * 1e9;
  const kurz = wert => zahl(Number(wert.toPrecision(2)));

  // ---------- Bild ----------
  const magnete = Array.from({ length: 2 * ZAHL }, (_, i) => {
    const spalte = i % ZAHL, unten = i >= ZAHL, nord = (spalte + (unten ? 1 : 0)) % 2 === 0, x = ANFANG + spalte * BREIT, y = unten ? HOEHE + 40 : HOEHE - 78;
    return svg("g", {}, svg("rect", { class: nord ? "g-nord" : "g-sued", x: x + 1, y, width: BREIT - 2, height: 38, rx: 3 }), svg("text", { x: x + BREIT / 2, y: y + 25, "text-anchor": "middle", class: "g-pol" }, nord ? "N" : "S"));
  });
  const bahn = svg("path", { class: "g-slalom" }), licht = svg("path", { class: "g-lichtwelle" });
  const elektronen = Array.from({ length: 5 }, () => svg("circle", { class: "g-raum", r: 5 }));
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    ...magnete, bahn, licht, ...elektronen, svg("rect", { class: "g-spiegel", x: 392, y: HOEHE - 22, width: 10, height: 44, rx: 3 }),
    wort("magnete", ANFANG + BREIT * ZAHL / 2, HOEHE - 92), wort("licht", 326, HOEHE - 30), wort("probe", 410, HOEHE + 44, "end"), wort("elektronen", 350, 304, "end"));

  // Lineal mit Zehnerschritten von 0,05 bis 30 Nanometern
  const platz = nm => 14 + 292 * Math.log(nm / 0.05) / Math.log(600);
  const zeiger = svg("path", { class: "g-zeiger" });
  const lineal = svg("svg", { viewBox: "0 0 320 84", class: "g-kurve g-lineal", role: "img", "aria-label": w("lineal") },
    svg("line", { class: "g-achse", x1: 14, y1: 40, x2: 306, y2: 40 }),
    ...[0.1, 1, 10].flatMap(nm => [svg("line", { class: "g-achse", x1: platz(nm), y1: 34, x2: platz(nm), y2: 46 }), svg("text", { x: platz(nm), y: 20, "text-anchor": "middle" }, zahl(nm) + "\u00a0nm")]),
    svg("line", { class: "g-marke", x1: platz(ATOME), y1: 32, x2: platz(ATOME), y2: 62 }), svg("text", { x: platz(ATOME) - 4, y: 78 }, w("atome")), zeiger);

  // ---------- Bewegung ----------
  let zeit = 0;
  const ausschlag = x => (x < ANFANG || x > ENDE ? 0 : 8 * staerke.wert() * Math.sin((x - ANFANG) / BREIT * Math.PI) * Math.min(1, (x - ANFANG) / BREIT, (ENDE - x) / BREIT));
  // Hinter der Magnetreihe biegt ein weiterer Magnet die Elektronen nach unten weg.
  const ortBei = weg => { const x = 6 + weg; return x <= ENDE + 8 ? [x, HOEHE + ausschlag(x)] : [ENDE + 8 + 90 * Math.sin((x - ENDE - 8) / 90), HOEHE + 90 * (1 - Math.cos((x - ENDE - 8) / 90))]; };
  const WEG = ENDE + 2 + 90 * 1.5;
  const strich = punkte => punkte.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  function takt(dauer) {
    zeit += dauer;
    elektronen.forEach((e, i) => { const [cx, cy] = ortBei((zeit * 0.09 + i * WEG / 5) % WEG); setze(e, { cx, cy }); });
    // Die gezeichnete Welle folgt dem Zehnerlogarithmus der Wellenlänge, sonst wären kurze Wellen nicht zu sehen.
    const schritt = 7 + 11 * (Math.log10(laenge()) + 1.17);
    setze(licht, { d: strich(Array.from({ length: 241 }, (_, i) => { const x = ENDE + 8 + i * 0.52; return [x, HOEHE + 14 * Math.sin((x - zeit * 0.06) / schritt * 2 * Math.PI)]; })) });
  }
  function einstellen() {
    const nm = laenge(), x = platz(nm);
    setze(bahn, { d: strich(Array.from({ length: 200 }, (_, i) => ortBei(i * WEG / 199))) });
    magnete.forEach(m => { m.style.opacity = (0.4 + 0.6 * staerke.wert() / 3).toFixed(2); });
    setze(zeiger, { d: `M${x.toFixed(1)} 38l-7 -12h14z` });
    welle.schreibe(kurz(nm) + "\u00a0nm");
    photon.schreibe(kurz(HC / nm) + "\u00a0keV");
  }
  const satz = () => (laenge() <= ATOME ? "fein" : laenge() <= 1 ? "mittel" : "grob");
  return zeigen({ bild, seite: [el("figure", "g-verlauf", el("figcaption", null, w("lineal")), lineal), welle.knoten, photon.knoten, energie.knoten, staerke.knoten], satz, einstellen, takt });
};
