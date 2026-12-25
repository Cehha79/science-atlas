// Zusammenspiel: Ein Ereignis läuft Station für Station ab. Auf der Karte leuchten die Anlagen am Boden auf, darüber stehen Satelliten und Meldungen.
// Die Adresse merkt sich die Station (zusammenspiel.html?station=swope). Auswahlkarte und Kopf kommen aus js/band.js, die Grundkarte aus js/karte.js.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { profilseite, ereignisseite, text } = window.Sprache;
  const { el, svg, zahl, datum, stufen } = window.Hilfen;
  const { adresse, karte, merken, seite } = window.Band;
  const { GANZ, abbilden, grundkarte, auseinander } = window.Karte;
  const B = window.Bestand, E = window.FORSCHUNG_EREIGNIS, ORTE = window.FORSCHUNG_ORTE;
  const blatt = window.Blatt(E), { link, belege, wert, zeile, liste, zusatz, teil, abschnitt, offenes, quellenliste } = blatt;
  // Millisekunden, die eine Station beim Abspielen stehen bleibt
  const DAUER = 4000;
  const PHASEN = [["spielPhase1", "virgo"], ["spielPhase2", "meldung-fermi"], ["spielPhase3", "swope"], ["spielPhase4", "alma"]];
  const ERGEBNIS = { gemessen: "spielGemessen", "nichts-gefunden": "spielNichts", meldung: "spielMeldung" };

  // ---------- Daten ----------
  // Die Zeit seit der Ankunft der Welle in einer Einheit, die zur Größe passt.
  function dauer(s) {
    if (s.fensterSekunden) return `± ${zahl(s.fensterSekunden[1])}\u00a0${t("sekunden")}`;
    if (s.zeitGenauigkeit === "tag") return t("rundTage", { n: Math.round((Date.parse(s.zeitUtc.slice(0, 10)) - Date.parse(E.zeitUtc.slice(0, 10))) / 864e5) });
    const x = s.sekundenNach, minuten = Math.round(x / 60), stunden = Math.round(x / 3600);
    if (x > 0 && x < 1) return `${zahl(Math.round(x * 1000))}\u00a0ms`;
    if (x < 60) return `${zahl(x)}\u00a0${t("sekunden")}`;
    if (minuten < 60) return `${minuten}\u00a0${t("minuten")}`;
    if (stunden < 48) return `${Math.floor(minuten / 60)}\u00a0${t("stunden")} ${minuten % 60}\u00a0${t("minuten")}`;
    return t("tageStunden", { n: Math.floor(stunden / 24), h: stunden % 24 });
  }
  function uhrzeit(s) {
    const [tag, uhr] = s.zeitUtc.split("T");
    return s.zeitGenauigkeit === "tag" ? datum(tag) : `${datum(tag)}, ${uhr.replace(/:00$/, "")} UTC`;
  }
  let phase = -1;
  const stationen = E.stationen.map((s, nr) => {
    if (PHASEN[phase + 1] && PHASEN[phase + 1][1] === s.id) phase++;
    const punkt = s.punkt ? [s.punkt.breite, s.punkt.laenge, "belegt"] : s.standort && ORTE[s.standort];
    const [x, y] = punkt ? abbilden(punkt[0], punkt[1]) : [];
    return { ...s, nr, phase, name: text(s.name), dauer: dauer(s), herkunft: punkt && punkt[2], x, y, knoten: [] };
  });
  const amBoden = stationen.filter(s => s.ort === "boden" && s.herkunft);
  const wann = s => `${s.dauer} ${t(s.fensterSekunden ? "umVerschmelzung" : "seitVerschmelzung")}`;

  // ---------- Karte, Satelliten und Meldungen ----------
  const bild = grundkarte(t("spielKarte")), ring = svg("circle", { class: "z-ring" }), schild = svg("g", { class: "k-schild" });
  const waehlbar = (s, knoten) => { knoten.setAttribute("aria-label", `${s.name}, ${t(ERGEBNIS[s.ergebnis])}`); s.knoten.push(knoten); return knoten; };
  for (const s of amBoden) {
    s.strich = svg("line", { class: "k-strich" });
    s.griff = svg("circle", { class: "k-griff" });
    s.kreis = svg("circle", { class: "k-punkt" });
    const gruppe = waehlbar(s, svg("g", { class: `z-ort ${s.ergebnis}`, tabindex: "0", role: "button" }, s.strich, s.griff, s.kreis, svg("title", {}, s.name)));
    gruppe.addEventListener("click", () => waehlen(s.nr));
    gruppe.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); waehlen(s.nr); } });
    bild.append(gruppe);
  }
  bild.append(ring, schild);
  function reihe(titel, eigene) {
    return el("div", "z-reihe", el("h3", null, titel), ...eigene.map(s => {
      const knopf = waehlbar(s, el("button", s.ergebnis, el("i", `z-zeichen ${s.ergebnis}`), s.name));
      knopf.type = "button";
      knopf.addEventListener("click", () => waehlen(s.nr));
      return knopf;
    }));
  }
  const ohnePunkt = stationen.filter(s => s.ort === "boden" && !s.herkunft);
  const reihen = [reihe(t("imAll"), stationen.filter(s => s.ort === "weltraum")), reihe(t("meldungen"), stationen.filter(s => s.ort === "meldung"))];
  if (ohnePunkt.length) reihen.push(reihe(t("ohneKartenpunkt"), ohnePunkt));

  // Punkte und Schrift behalten ihre Größe auf dem Bildschirm, gleich wie breit die Karte ist.
  let jetzt = Math.max(0, stationen.findIndex(s => s.id === adresse.get("station")));
  function ordnen() {
    if (!bild.clientWidth) return;
    const einheit = Math.max(GANZ.b / bild.clientWidth, GANZ.h / bild.clientHeight), e = einheit * (bild.clientWidth < 600 ? 0.62 : 1);
    auseinander(amBoden, () => 15, e);
    for (const s of amBoden) {
      const setze = (knoten, werte) => { for (const [k, v] of Object.entries(werte)) knoten.setAttribute(k, v); };
      setze(s.kreis, { cx: s.px, cy: s.py, r: (s.nr === jetzt ? 7 : s.nr < jetzt ? 5.5 : 3.5) * e });
      setze(s.griff, { cx: s.px, cy: s.py, r: 11 * e });
      setze(s.strich, { x1: s.x, y1: s.y, x2: s.px, y2: s.py });
    }
    const s = stationen[jetzt], da = amBoden.includes(s);
    ring.style.display = da ? "" : "none";
    schild.replaceChildren();
    if (!da) return;
    ring.setAttribute("cx", s.px); ring.setAttribute("cy", s.py); ring.setAttribute("r", 12 * e);
    const links = s.px > GANZ.x + GANZ.b * 0.75;
    schild.append(svg("text", { x: s.px + (links ? -16 : 16) * e, y: s.py + 5 * e, "font-size": 14 * einheit, "stroke-width": 4 * einheit, "text-anchor": links ? "end" : "start" }, s.name));
  }
  new ResizeObserver(ordnen).observe(bild);

  // ---------- Stand, Bedienung und Auswahl rechts ----------
  const knopf = (wort, klasse, tun) => { const k = el("button", `knopf ${klasse}`, wort); k.type = "button"; k.addEventListener("click", tun); return k; };
  const uhr = el("p", "z-uhr"), uhrWort = el("p", "zusatz"), name = el("h3"), satz = el("p");
  const zurueck = knopf(t("schrittZurueck"), "", () => waehlen(jetzt - 1)), vor = knopf(t("schrittVor"), "", () => waehlen(jetzt + 1));
  const lauf = knopf(t("abspielen"), "z-lauf", () => (uhrwerk ? halt() : start()));
  const regler = el("input"), stelle = el("output");
  Object.assign(regler, { type: "range", min: 0, max: stationen.length - 1, step: 1 });
  regler.addEventListener("input", () => waehlen(Number(regler.value)));
  const phasen = PHASEN.map(([wort, id]) => {
    const k = el("button", null, t(wort));
    k.type = "button";
    k.addEventListener("click", () => waehlen(stationen.findIndex(s => s.id === id)));
    return k;
  });

  const wahlteil = (titel, inhalt, dazu) => el("div", "wahlteil", el("h3", null, titel), el("p", null, inhalt), dazu ? el("p", "zusatz", dazu) : null);
  const stellen = s => [s, s.zeit].filter(Boolean);
  function zeichnen() {
    const s = stationen[jetzt], a = s.anlage && B.anlage(s.anlage);
    for (const x of stationen) for (const knoten of x.knoten) {
      knoten.classList.toggle("noch", x.nr > jetzt);
      knoten.classList.toggle("jetzt", x.nr === jetzt);
      knoten.setAttribute("aria-pressed", x.nr === jetzt);
    }
    phasen.forEach((k, i) => k.setAttribute("aria-pressed", i === s.phase));
    uhr.textContent = s.dauer;
    uhrWort.textContent = t(s.fensterSekunden ? "umVerschmelzung" : "seitVerschmelzung");
    name.textContent = s.name;
    satz.textContent = text(s.text);
    regler.value = jetzt;
    stelle.textContent = t("schrittVon", { n: jetzt + 1, alle: stationen.length });
    regler.setAttribute("aria-valuetext", `${stelle.textContent}: ${s.name}`);
    zurueck.disabled = jetzt === 0;
    vor.disabled = jetzt === stationen.length - 1;
    karte.replaceChildren(...[el("h2", null, s.name), wahlteil(t("zeitpunkt"), uhrzeit(s), wann(s)),
      s.ergebnis === "meldung" ? null : wahlteil(t("messart"), t(`mess-${s.messung}`)),
      wahlteil(t("spielErgebnis"), t(ERGEBNIS[s.ergebnis])), el("div", "wahlteil", ...belege(stellen(s))),
      s.punkt ? el("div", "wahlteil", el("h3", null, t("ortsangabe")), ...belege([s.punkt])) : null,
      s.herkunft && s.herkunft !== "belegt" ? el("p", "zusatz", t("ortUngefaehr")) : null,
      a ? link(t("zumProfil"), profilseite(a.id), "knopf") : null].filter(Boolean));
    ordnen();
  }
  function zeige(nr) {
    jetzt = nr;
    merken("station", stationen[nr].id);
    zeichnen();
  }
  // Wer selbst wählt, hält das Abspielen an.
  function waehlen(nr) { halt(); zeige(nr); }

  // Beim Abspielen liest das Vorleseprogramm nicht jede Station vor.
  let uhrwerk = 0;
  function halt() {
    clearInterval(uhrwerk);
    uhrwerk = 0;
    lauf.textContent = t("abspielen");
    karte.setAttribute("aria-live", "polite");
  }
  function start() {
    karte.setAttribute("aria-live", "off");
    if (jetzt === stationen.length - 1) zeige(0);
    lauf.textContent = t("anhalten");
    uhrwerk = setInterval(() => { zeige(jetzt + 1); if (jetzt === stationen.length - 1) halt(); }, DAUER);
  }
  const wenigerBewegung = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Abschnitte ----------
  const phasenwahl = el("div", "stufen phasen", ...phasen);
  phasenwahl.setAttribute("role", "group");
  phasenwahl.setAttribute("aria-label", t("ablauf"));
  const zeichen = (klasse, wort) => el("span", null, el("i", `z-zeichen ${klasse}`), t(wort));
  const spielfeld = el("div", "z-feld",
    el("div", "z-bedienung", zurueck, wenigerBewegung ? null : lauf, vor, el("label", "regler", el("span", null, stelle), regler)),
    el("div", "z-stand", el("div", null, uhr, uhrWort), el("div", null, name, satz)), ...reihen, bild);
  abschnitt("band", t("spielStationen"), phasenwahl, spielfeld,
    el("p", "fuss", zeichen("gemessen", "spielGemessen"), zeichen("nichts-gefunden", "spielNichts"), zeichen("meldung", "spielMeldung"), zeichen("noch", "spielNoch")),
    el("p", "zusatz", t("spielGrenze")));
  abschnitt("erklaerung", t("erklaerungThema"), stufen(E));
  // Ein Verweis in der Liste wählt die Station und führt zurück zur Karte.
  function zurStation(s) {
    const knoten = link(s.name, ereignisseite(s.id));
    knoten.addEventListener("click", e => { e.preventDefault(); waehlen(s.nr); document.getElementById("band").scrollIntoView(); });
    return knoten;
  }
  abschnitt("ablauf", t("ablauf"), PHASEN.flatMap(([wort], i) => teil(t(wort), stationen.filter(s => s.phase === i).map(s =>
    zeile(zurStation(s), text(s.text), zusatz(wann(s), uhrzeit(s), t(ERGEBNIS[s.ergebnis])), stellen(s))))));
  const SICHER = { bestaetigt: "bestaetigt", vorlaeufig: "vorlaeufigesErgebnis", umstritten: "umstritten" };
  abschnitt("ergebnisse", t("spielErgebnisse"), liste(E.ergebnisse.map(x => zeile(t(SICHER[x.sicherheit]), text(x.text), x.datum ? datum(x.datum) : "", x))));
  const groesse = weg => { const feld = weg.split(".")[1], y = E.groessen[feld]; return zeile(t(`groesse-${feld}`), wert(y), "", y); };
  abschnitt("rechnungen", t("nachgerechnet"), E.rechenbeispiele.flatMap(r => teil(t(`rechnung-${r.id}`), [
    zeile(t("formel"), text(r.formel), "", null), ...r.eingaben.map(groesse),
    zeile(t("rechnung"), el("strong", null, text(r.rechnung)), text(r.ergebnis), null),
    ...(r.eingaben.includes(r.vergleich) ? [] : [groesse(r.vergleich)])])));
  abschnitt("offen", t("offenes"), offenes());
  abschnitt("quellen", t("quellen"), quellenliste());

  seite("zusammenspiel", [], "", { blatt, titel: text(E.name), hinweis: text(E.kurz), kennzeichnung: text(E.kennzeichnung), geprueftAm: E.geprueftAm });
  // In der Vorführansicht blättern die Pfeiltasten durch die Stationen, die Leertaste spielt ab.
  document.querySelector(".profilkopf").append(window.Vorfuehren({ name: t("zusammenspiel"), gruppe: "werkzeug", folien: [{ titel: text(E.name), klasse: "v-spiel", leihe: [phasenwahl, spielfeld] }],
    tasten: { vor: () => waehlen(Math.min(jetzt + 1, stationen.length - 1)), zurueck: () => waehlen(Math.max(jetzt - 1, 0)), leer: () => !wenigerBewegung && lauf.click() } }));
  zeichnen();
})();
