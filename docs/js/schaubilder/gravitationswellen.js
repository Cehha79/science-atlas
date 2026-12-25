// Schaubild Gravitationswellen: ein Interferometer von oben, dazu der Verlauf von Längenunterschied und Licht.
// Die Welle kommt senkrecht von oben. Stärke 0 bis 100 %, Drehung 0 bis 90 Grad.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.gravitationswellen = worte => {
  "use strict";
  const { el, svg, zahl } = window.Hilfen;
  const { jetzt } = window.Sprache;
  const { w, setze, wort, regler, kurve, zeigen } = window.Schaubild(worte);
  const DAUER = 3200, MITTE = { x: 190, y: 235 }, ARM = 165, RING = 118, HUB = 24, PERIODEN = 2;

  const staerke = regler("staerke", { bis: 100, schritt: 5, sonst: 70, schreibe: wert => (wert / 100).toLocaleString(jetzt, { style: "percent" }) });
  const drehung = regler("drehung", { bis: 90, schritt: 5, sonst: 0, schreibe: wert => zahl(wert) + "°" });
  const arme = kurve("kurveArme", "g-arme", 52, 42), licht = kurve("kurveLicht", "g-licht", 94, 82);

  // ---------- Bild ----------
  const linie = klasse => svg("line", { class: klasse });
  const punkte = Array.from({ length: 28 }, () => svg("circle", { class: "g-raum", r: 3 }));
  const strahl = linie("g-strahl"), armX = linie("g-strahl"), armY = linie("g-strahl"), ausgang = linie("g-strahl");
  const spiegelX = svg("rect", { class: "g-spiegel", width: 9, height: 46, rx: 2 }), spiegelY = svg("rect", { class: "g-spiegel", width: 46, height: 9, rx: 2 });
  const schein = svg("circle", { class: "g-schein", cx: MITTE.x, cy: 372, r: 30 }), sensor = svg("circle", { class: "g-sensor", cx: MITTE.x, cy: 372, r: 15 });
  setze(strahl, { x1: 58, y1: MITTE.y, x2: MITTE.x, y2: MITTE.y });
  setze(ausgang, { x1: MITTE.x, y1: MITTE.y, x2: MITTE.x, y2: 372 });
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    ...punkte, strahl, armX, armY, ausgang,
    svg("rect", { class: "g-teiler", x: MITTE.x - 4, y: MITTE.y - 24, width: 8, height: 48, rx: 2, transform: `rotate(45 ${MITTE.x} ${MITTE.y})` }),
    svg("rect", { class: "g-geraet", x: 8, y: MITTE.y - 15, width: 52, height: 30, rx: 5 }), spiegelX, spiegelY, schein, sensor,
    wort("laser", 34, MITTE.y + 34), wort("teiler", MITTE.x - 14, MITTE.y + 42, "end"), wort("spiegel", MITTE.x + 36, 74, "start"), wort("spiegel", MITTE.x + ARM, MITTE.y + 48), wort("sensor", MITTE.x + 36, 377, "start"));

  // ---------- Rechnung ----------
  // Welle zur Zeit p (in Perioden); Unterschied der Arme mit dem Kosinus des doppelten Winkels; Licht am dunklen Ausgang als Sinus zum Quadrat.
  const winkel = () => drehung.wert() * Math.PI / 180;
  const welle = p => staerke.wert() / 100 * Math.sin(2 * Math.PI * p);
  const unterschied = p => welle(p) * Math.cos(2 * winkel());
  const helligkeit = p => Math.sin(Math.PI / 2 * unterschied(p)) ** 2;

  // Ruhebild bei einem Viertel der Periode: Dort ist der Ausschlag am größten.
  let p = 0.25;
  function takt(dauer) {
    p = (p + dauer / DAUER) % PERIODEN;
    const h = welle(p), u = unterschied(p), hell = helligkeit(p), a = winkel();
    punkte.forEach((knoten, i) => {
      const v = i / punkte.length * 2 * Math.PI, r = 1 + 0.2 * h * Math.cos(2 * (v - a));
      setze(knoten, { cx: MITTE.x + RING * r * Math.cos(v), cy: MITTE.y - RING * r * Math.sin(v) });
    });
    const endeX = MITTE.x + ARM + HUB * u, endeY = MITTE.y - ARM + HUB * u;
    setze(armX, { x1: MITTE.x, y1: MITTE.y, x2: endeX, y2: MITTE.y });
    setze(armY, { x1: MITTE.x, y1: MITTE.y, x2: MITTE.x, y2: endeY });
    setze(spiegelX, { x: endeX, y: MITTE.y - 23 });
    setze(spiegelY, { x: MITTE.x - 23, y: endeY - 9 });
    ausgang.style.opacity = schein.style.opacity = sensor.style.fillOpacity = hell.toFixed(3);
    arme.stelle(p / PERIODEN, u);
    licht.stelle(p / PERIODEN, hell);
  }
  function satz() {
    const s = staerke.wert() / 100, spitze = s * Math.abs(Math.cos(2 * winkel()));
    return s === 0 ? "ruhe" : spitze < 0.001 ? "blind" : spitze < 0.4 ? "schwach" : "stark";
  }
  function einstellen() {
    arme.zeichne(ort => unterschied(ort * PERIODEN));
    licht.zeichne(ort => helligkeit(ort * PERIODEN));
  }
  return zeigen({ bild, seite: [arme.knoten, licht.knoten, el("p", "g-zeit", w("zeit") + " →"), staerke.knoten, drehung.knoten], satz, einstellen, takt });
};
