// Schaubild Optische Teleskope: Sternlicht läuft durch unruhige Luft auf einen verformbaren Spiegel und weiter zur Kamera.
// Luftunruhe 0 bis 100 %, Ausgleich an oder aus. Es zeigt nur das Prinzip, keine Messwerte.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER["optische-teleskope"] = worte => {
  "use strict";
  const { svg } = window.Hilfen;
  const { jetzt } = window.Sprache;
  const { w, setze, wort, regler, schalter, himmel, zeigen } = window.Schaubild(worte);
  // Das Licht fällt in der Spalte LINKS bis LINKS + BREIT; der Spiegel steht schräg und lenkt es nach rechts.
  const LINKS = 60, BREIT = 140, START = 46, SPIEGEL = 225, LUFT = [76, 166], KAMERA = 338, FRONT = 27, REST = 0.08, FOTO = 96;

  const unruhe = regler("unruhe", { bis: 100, schritt: 5, sonst: 70, schreibe: wert => (wert / 100).toLocaleString(jetzt, { style: "percent" }) });
  const ausgleich = schalter("ausgleich", false);
  const foto = himmel("foto", FOTO, FOTO);

  // ---------- Bild ----------
  const pfad = klasse => svg("path", { class: klasse });
  const fronten = Array.from({ length: 18 }, () => pfad("g-front")), spiegel = pfad("g-spiegelform"), stempel = pfad("g-stempel");
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    svg("rect", { class: "g-luft", x: 20, y: LUFT[0], width: 220, height: LUFT[1] - LUFT[0], rx: 8 }), wort("luft", 252, 126, "start"),
    svg("circle", { class: "g-spiegel", cx: LINKS + BREIT / 2, cy: 22, r: 7 }), wort("stern", LINKS + BREIT / 2 + 18, 27, "start"),
    ...fronten, stempel, spiegel, svg("rect", { class: "g-geraet", x: KAMERA + 6, y: SPIEGEL, width: 56, height: BREIT, rx: 5 }),
    wort("kamera", KAMERA + 34, SPIEGEL + BREIT + 22), wort("spiegel", 20, 398, "start"));

  // ---------- Rechnung ----------
  let zeit = 0.6;
  const staerke = () => unruhe.wert() / 100;
  // Verspätung des Lichts an der Stelle s der Lichtfront, in Bildpunkten.
  const verspaetung = s => staerke() * (8 * Math.sin(s * 0.05 + zeit * 1.3) + 5 * Math.sin(s * 0.11 - zeit * 2.1));
  const strich = punkte => punkte.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const stellen = Array.from({ length: 36 }, (_, i) => i * BREIT / 35);

  function takt(dauer) {
    zeit += dauer / 1000;
    const an = ausgleich.an(), lang = KAMERA - LINKS + SPIEGEL - START;
    fronten.forEach((knoten, i) => {
      const weg = (zeit * 45) % FRONT + i * FRONT, vor = [], nach = [];
      for (const s of stellen) {
        const y = START + weg, anteil = Math.min(1, Math.max(0, (y - LUFT[0]) / (LUFT[1] - LUFT[0]))), d = verspaetung(s) * anteil;
        if (y - d < SPIEGEL + s) vor.push([LINKS + s, y - d]);
        else nach.push([Math.max(LINKS + s, LINKS + weg - (SPIEGEL - START) - d * (an ? REST : 1)), SPIEGEL + s]);
      }
      setze(knoten, { d: (vor.length > 1 ? strich(vor) : "") + (nach.length > 1 ? strich(nach) : ""), visibility: weg < lang ? "visible" : "hidden" });
    });
    // Der Spiegel rückt dem verspäteten Licht entgegen: Der Weg wird dort kürzer.
    const form = stellen.map(s => { const d = an ? verspaetung(s) / 2 : 0; return [LINKS + s + d, SPIEGEL + s - d]; });
    setze(spiegel, { d: strich(form) });
    setze(stempel, { d: form.filter((_, i) => i % 5 === 0).map(([x, y], i) => `M${x.toFixed(1)} ${y.toFixed(1)}L${(LINKS + i * 20 - 15).toFixed(1)} ${(SPIEGEL + i * 20 + 15).toFixed(1)}`).join("") });
    // Unruhige Luft zerlegt das Sternbild in wandernde Flecken.
    const a = staerke() * (an ? REST : 1), mitte = FOTO / 2;
    foto.zeichne(Array.from({ length: 9 }, (_, i) => ({
      x: mitte + a * 21 * Math.sin(i * 2.4 + zeit * (1.1 + i * 0.23)), y: mitte + a * 21 * Math.cos(i * 1.7 + zeit * (1.4 - i * 0.19)), s: 2.6 + a * 4
    })), 1 - 0.35 * a);
  }
  const satz = () => (unruhe.wert() === 0 ? (ausgleich.an() ? "ruhigAn" : "ruhig") : ausgleich.an() ? "ausgeglichen" : unruhe.wert() < 40 ? "schwach" : "stark");
  return zeigen({ bild, seite: [foto.knoten, unruhe.knoten, ausgleich.knoten], satz, einstellen: () => {}, takt });
};
