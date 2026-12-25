// Schaubild Radioteleskope: zwei Antennen empfangen dieselben Wellen, daneben das Bild zweier eng benachbarter Himmelsobjekte.
// Abstand 1 bis 30 km, Wellenlänge 1 bis 21 cm. Kleinster trennbarer Winkel = Wellenlänge ÷ Abstand.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.radioteleskope = worte => {
  "use strict";
  const { svg, zahl } = window.Hilfen;
  const { w, setze, wort, regler, anzeige, kurve, himmel, zeigen } = window.Schaubild(worte);
  // Beide Objekte stehen 4 Bogensekunden auseinander; das Himmelsbild zeigt 16 mal 9 Bogensekunden.
  const LUECKE = 4, BREITE = 160, JE_SEKUNDE = 10, BOGENSEKUNDEN = 206265, MITTE = 210, OBEN = 66, UNTEN = 244;

  const abstand = regler("abstand", { von: 1, bis: 30, schritt: 1, sonst: 5, schreibe: wert => zahl(wert) + "\u00a0km" });
  const wellenlaenge = regler("wellenlaenge", { von: 1, bis: 21, schritt: 1, sonst: 21, schreibe: wert => zahl(wert) + "\u00a0cm" });
  const schaerfe = anzeige("schaerfe"), foto = himmel("foto", BREITE, 90), verlauf = kurve("verlauf", "g-arme", 96, 84);
  const winkel = () => wellenlaenge.wert() / 100 / (abstand.wert() * 1000) * BOGENSEKUNDEN;

  // ---------- Bild ----------
  const wellen = Array.from({ length: 24 }, () => svg("line", { class: "g-front", x1: 24, x2: 396 }));
  const antenne = () => svg("g", { class: "g-antenne" }, svg("path", { d: "M0 6V36M0 6V-14M-28 -12Q0 26 28 -12Z" }), svg("circle", { cx: 0, cy: -16, r: 4 }));
  const links = antenne(), rechts = antenne(), kabelL = svg("path", { class: "g-kabel" }), kabelR = svg("path", { class: "g-kabel" });
  const boteL = svg("circle", { class: "g-raum", r: 4 }), boteR = svg("circle", { class: "g-raum", r: 4 });
  const mass = svg("path", { class: "g-mass" }), laenge = svg("text", { x: MITTE, y: 301, "text-anchor": "middle" });
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    svg("circle", { class: "g-spiegel", cx: MITTE - 8, cy: 28, r: 5 }), svg("circle", { class: "g-spiegel", cx: MITTE + 8, cy: 28, r: 5 }), wort("objekte", MITTE + 26, 33, "start"),
    wort("wellen", 24, 54, "start"), ...wellen, svg("line", { class: "g-achse", x1: 10, y1: 316, x2: 410, y2: 316 }),
    kabelL, kabelR, boteL, boteR, links, rechts, mass, laenge, wort("antennen", MITTE, 264),
    svg("rect", { class: "g-geraet", x: MITTE - 62, y: 356, width: 124, height: 38, rx: 5 }), wort("rechner", MITTE, 380));

  // ---------- Bewegung ----------
  let weg = 0;
  const halb = () => 40 + (abstand.wert() - 1) / 29 * 128;
  function takt(dauer) {
    weg += dauer * 0.045;
    const schritt = 9 + (wellenlaenge.wert() - 1) * 1.2;
    wellen.forEach((linie, i) => {
      const y = OBEN + weg % schritt + i * schritt;
      setze(linie, { y1: y, y2: y, visibility: y <= UNTEN ? "visible" : "hidden" });
    });
    // Das Signal läuft von der Antenne nach unten, dann waagerecht zum Rechner.
    const lang = 22 + halb(), s = weg % (lang + 14);
    [[boteL, -1], [boteR, 1]].forEach(([bote, seite]) => setze(bote, { cx: MITTE + seite * Math.max(0, halb() - Math.max(0, s - 22)), cy: 320 + Math.min(s, 22) + Math.max(0, s - lang) }));
  }
  function einstellen() {
    const h = halb(), theta = winkel(), s = Math.max(theta / 2.355 * JE_SEKUNDE, 1.6), mitte = BREITE / 2, dx = LUECKE / 2 * JE_SEKUNDE;
    setze(links, { transform: `translate(${MITTE - h} 280)` });
    setze(rechts, { transform: `translate(${MITTE + h} 280)` });
    setze(kabelL, { d: `M${MITTE - h} 316V342H${MITTE}V356` });
    setze(kabelR, { d: `M${MITTE + h} 316V342H${MITTE}V356` });
    setze(mass, { d: `M${MITTE - h + 5} 308H${MITTE + h - 5}` });
    laenge.textContent = zahl(abstand.wert()) + "\u00a0km";
    schaerfe.schreibe(`${zahl(theta < 1 ? theta.toFixed(2) : theta.toFixed(1))}\u00a0${w("bogensekunden")}`);
    foto.zeichne([{ x: mitte - dx, y: 45, s }, { x: mitte + dx, y: 45, s }]);
    const g = (x, ort) => Math.exp(-((x - ort) ** 2) / (2 * s * s)), hell = x => g(x, mitte - dx) + g(x, mitte + dx), spitze = Math.max(...Array.from({ length: BREITE }, (_, x) => hell(x)));
    verlauf.zeichne(ort => hell(ort * BREITE) / spitze);
  }
  const satz = () => (winkel() > LUECKE ? "fleck" : winkel() > LUECKE / 2 ? "knapp" : "getrennt");
  return zeigen({ bild, seite: [foto.knoten, verlauf.knoten, schaerfe.knoten, abstand.knoten, wellenlaenge.knoten], satz, einstellen, takt });
};
