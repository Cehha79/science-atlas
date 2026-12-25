// Schaubild Teilchenbeschleuniger: ein Ring von oben. Nur wenn Magnetfeld und Energie zusammenpassen, bleibt das Teilchenpaket im Rohr.
// Energie 1 bis 7 TeV, Magnetfeld 0,5 bis 9 Tesla. Biegeradius in Metern = Energie in GeV ÷ (0,3 × Magnetfeld); im LHC sind es rund 2800 m.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.beschleuniger = worte => {
  "use strict";
  const { svg, zahl } = window.Hilfen;
  const { w, setze, wort, regler, anzeige, kurve, zeigen } = window.Schaubild(worte);
  const SOLL = 2800, FELD_MAX = 9, MITTE = { x: 210, y: 205 }, RING = 140, ROHR = 15, MAGNETE = 8, TEMPO = 0.0028, PAUSE = 900;

  const energie = regler("energie", { von: 1, bis: 7, schritt: 0.5, sonst: 3.5, schreibe: wert => zahl(wert) + "\u00a0TeV" });
  const feld = regler("feld", { von: 0.5, bis: FELD_MAX, schritt: 0.1, sonst: 4.2, schreibe: wert => zahl(wert) + "\u00a0T" });
  const radius = anzeige("radius"), diagramm = kurve("diagramm", "g-licht", 94, 84);
  // Verhältnis des Biegeradius zum Radius des Rings
  const anteil = () => energie.wert() * 1000 / (0.3 * feld.wert()) / SOLL;

  // ---------- Bild ----------
  const stelle = (winkel, r) => `${(MITTE.x + r * Math.cos(winkel)).toFixed(1)} ${(MITTE.y + r * Math.sin(winkel)).toFixed(1)}`;
  const magnete = Array.from({ length: MAGNETE }, (_, i) => {
    const a = (i + 0.16) * 2 * Math.PI / MAGNETE, b = (i + 0.84) * 2 * Math.PI / MAGNETE;
    return svg("path", { class: "g-magnet", d: `M${stelle(a, RING)}A${RING} ${RING} 0 0 1 ${stelle(b, RING)}` });
  });
  const spur = svg("path", { class: "g-bahn" }), paket = svg("circle", { class: "g-spiegel", r: 7 }), blitz = svg("circle", { class: "g-schein", r: 22 });
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    ...magnete, svg("circle", { class: "g-rohr", cx: MITTE.x, cy: MITTE.y, r: RING, "stroke-width": 2 * ROHR }), spur,
    svg("rect", { class: "g-geraet g-resonator", x: MITTE.x - 24, y: MITTE.y - RING - 21, width: 48, height: 42, rx: 5 }), blitz, paket,
    wort("resonator", MITTE.x, 30), wort("magnete", MITTE.x, MITTE.y - 6), wort("rohr", MITTE.x, MITTE.y + 20));

  // ---------- Bewegung ----------
  // Das Paket startet unten im Rohr. Seine Bahn ist ein Kreis mit eigenem Radius, der den Ring am Start berührt.
  let winkel = 0, ruhe = 0;
  const ort = v => { const r = RING * anteil(); return [MITTE.x + r * Math.sin(v), MITTE.y + RING - r + r * Math.cos(v)]; };
  const abweichung = ([x, y]) => Math.hypot(x - MITTE.x, y - MITTE.y) - RING;
  function takt(dauer) {
    const passend = passt();
    if (ruhe > 0) {
      ruhe -= dauer;
      if (ruhe <= 0) winkel = 0;
    } else {
      winkel += dauer * TEMPO / anteil();
      if (!passend && Math.abs(abweichung(ort(winkel))) >= ROHR) ruhe = PAUSE;
    }
    const jetzt = ort(winkel), rest = Math.max(0, winkel - 1.1 / anteil());
    setze(paket, { cx: jetzt[0], cy: jetzt[1] });
    setze(blitz, { cx: jetzt[0], cy: jetzt[1], visibility: ruhe > 0 ? "visible" : "hidden" });
    setze(spur, { d: Array.from({ length: 25 }, (_, i) => ort(rest + (winkel - rest) * i / 24)).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") });
  }
  const passt = () => Math.abs(anteil() - 1) < 0.05;
  function einstellen() {
    winkel = passt() ? 1.2 : 0;
    ruhe = 0;
    magnete.forEach(m => { m.style.strokeOpacity = (0.25 + 0.75 * feld.wert() / FELD_MAX).toFixed(2); });
    radius.schreibe(`${zahl(Math.round(SOLL * anteil() / 10) * 10)}\u00a0m`);
    diagramm.zeichne(x => x * 7000 / (0.3 * SOLL) / FELD_MAX);
    diagramm.stelle(energie.wert() / 7, feld.wert() / FELD_MAX);
  }
  const satz = () => (passt() ? "passt" : anteil() > 1 ? "schwach" : "stark");
  return zeigen({ bild, seite: [diagramm.knoten, radius.knoten, energie.knoten, feld.knoten], satz, einstellen, takt });
};
