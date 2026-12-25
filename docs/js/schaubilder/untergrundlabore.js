// Schaubild Untergrundlabore: Myonen regnen auf den Fels, darunter liegt ein Labor mit Detektor.
// Der Regler springt zwischen belegten Tiefen; geschätzte Zwischenwerte gibt es nicht. Tiefe in Metern Wasseräquivalent, Myonen je Quadratmeter und Tag.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.untergrundlabore = worte => {
  "use strict";
  const { el, svg, zahl } = window.Hilfen;
  const { w, setze, wort, regler, schalter, anzeige, zeigen } = window.Schaubild(worte);
  const STUFEN = [[0, 14400000], [2300, 86], [3700, 8.6], [5300, 0.86], [6000, 0.27]];
  const BODEN = 92, LABOR = { x: 210, breit: 120, hoch: 58 }, SCHILD = 25;

  const meter = i => (STUFEN[i][0] ? `${zahl(STUFEN[i][0])}\u00a0m` : w("oberflaeche"));
  const tiefe = regler("tiefe", { bis: STUFEN.length - 1, schritt: 1, sonst: 1, schreibe: meter });
  const abschirmung = schalter("abschirmung", false), rate = anzeige("rate");
  // Oberkante des Labors: oben steht es auf dem Boden, sonst liegt es im Fels.
  const oben = i => (STUFEN[i][0] ? BODEN + 14 + STUFEN[i][0] / 6000 * 215 : BODEN - LABOR.hoch);

  // ---------- Bild ----------
  const raum = svg("rect", { class: "g-labor", x: LABOR.x - LABOR.breit / 2, width: LABOR.breit, height: LABOR.hoch, rx: 6 });
  const schild = svg("circle", { class: "g-schild", cx: LABOR.x, r: SCHILD }), detektor = svg("circle", { class: "g-detektor", cx: LABOR.x, r: 11 });
  const myonen = Array.from({ length: 34 }, (_, i) => ({ knoten: svg("line", { class: "g-myon" }), x: 14 + (i * 73) % 394, versatz: (i * 0.618) % 1 }));
  const strahlen = Array.from({ length: 10 }, (_, i) => ({ knoten: svg("line", { class: "g-strahl g-duenn" }), winkel: i * 2.4, versatz: (i * 0.37) % 1 }));
  const laborwort = wort("labor", LABOR.x + LABOR.breit / 2 + 10, 0, "start");
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    svg("rect", { class: "g-fels", x: 0, y: BODEN, width: 420, height: 410 - BODEN }), svg("line", { class: "g-achse", x1: 0, y1: BODEN, x2: 420, y2: BODEN }),
    raum, ...myonen.map(m => m.knoten), ...strahlen.map(s => s.knoten), schild, detektor, wort("myonen", 12, 22, "start"), wort("fels", 12, 398, "start"), laborwort);

  // Balken im Zehnermaßstab: Jeder Teilstrich steht für das Zehnfache.
  const lang = wert => 8 + 196 * (Math.log10(wert) + 1) / 8.2;
  const zeilen = STUFEN.map(([, wert], i) => svg("g", { class: "g-balken" },
    svg("text", { x: 84, y: 21 + i * 24, "text-anchor": "end" }, meter(i)), svg("rect", { x: 94, y: 9 + i * 24, width: lang(wert), height: 15, rx: 2 })));
  const balken = svg("svg", { viewBox: "0 0 320 126", class: "g-kurve g-lineal", role: "img", "aria-label": w("balken") },
    ...Array.from({ length: 8 }, (_, i) => svg("line", { class: "g-teilstrich", x1: 94 + lang(10 ** i), y1: 4, x2: 94 + lang(10 ** i), y2: 124 })), ...zeilen);

  // ---------- Bewegung ----------
  let zeit = 1400, treffer = 0;
  // Wie weit ein Myon kommt, legt seine Nummer fest; die meisten bleiben früh stecken. Nur jedes achte in der Mitte fliegt bis unten.
  const reichweite = (i, runde) => ((i * 5 + runde * 3) % 34 === 0 ? 420 : BODEN + 16 + ((i * 29 + runde * 17) % 34) ** 2 * 0.17);
  function takt(dauer) {
    zeit += dauer;
    treffer = Math.max(0, treffer - dauer);
    const y0 = oben(tiefe.wert()), mitte = y0 + LABOR.hoch / 2;
    myonen.forEach((m, i) => {
      const lauf = zeit / 1500 + m.versatz, runde = Math.floor(lauf), y = 30 + (lauf - runde) * 440, ende = reichweite(i, runde);
      setze(m.knoten, { x1: m.x, x2: m.x, y1: Math.min(y - 24, ende), y2: Math.min(y, ende), visibility: y - 24 < ende ? "visible" : "hidden" });
      if (Math.abs(m.x - LABOR.x) < 12 && y > mitte - 12 && y < mitte + 12 && y < ende) treffer = 220;
    });
    // Strahlung aus dem Gestein kommt von den Wänden; die Abschirmung hält sie vor dem Detektor auf.
    strahlen.forEach(s => {
      const lauf = zeit / 1100 + s.versatz, runde = Math.floor(lauf), p = lauf - runde, v = s.winkel + runde * 1.7;
      const ende = abschirmung.an() ? SCHILD : 11, rand = Math.min(LABOR.breit / 2 / Math.max(0.01, Math.abs(Math.cos(v))), LABOR.hoch / 2 / Math.max(0.01, Math.abs(Math.sin(v)))), r = rand - p * (rand + 12), schwanz = Math.min(rand, r + 9);
      setze(s.knoten, { x1: LABOR.x + schwanz * Math.cos(v), y1: mitte + schwanz * Math.sin(v), x2: LABOR.x + Math.max(r, ende) * Math.cos(v), y2: mitte + Math.max(r, ende) * Math.sin(v), visibility: schwanz > ende ? "visible" : "hidden" });
      if (!abschirmung.an() && r < 13 && r > 5) treffer = 160;
    });
    detektor.classList.toggle("an", treffer > 0);
  }
  function einstellen() {
    const i = tiefe.wert(), y = oben(i);
    setze(raum, { y });
    setze(schild, { cy: y + LABOR.hoch / 2, visibility: abschirmung.an() ? "visible" : "hidden" });
    setze(detektor, { cy: y + LABOR.hoch / 2 });
    setze(laborwort, { y: y + LABOR.hoch / 2 + 5 });
    zeilen.forEach((z, j) => z.classList.toggle("an", i === j));
    rate.schreibe(zahl(STUFEN[i][1]));
  }
  const satz = () => (tiefe.wert() === 0 ? (abschirmung.an() ? "obenMit" : "oben") : abschirmung.an() ? "tiefMit" : "tief");
  return zeigen({ bild, seite: [el("figure", "g-verlauf", el("figcaption", null, w("balken")), balken), rate.knoten, tiefe.knoten, abschirmung.knoten], satz, einstellen, takt });
};
