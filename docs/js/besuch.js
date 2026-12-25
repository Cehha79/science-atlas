// Besuch: welche Anlage man besuchen oder im Netz ansehen kann, mit Filter nach Land, Schule und Netz.
// Die Adresse merkt sich Filter und Anlage (besuch.html?land=DE&schule=an&anlage=w7x). Auswahlkarte und Kopf kommen aus js/band.js.
(() => {
  "use strict";
  const { t, waehle, FELDER } = window.Texte;
  const { jetzt, profilseite, text } = window.Sprache;
  const { el, auswahl } = window.Hilfen;
  const { adresse, karte, merken, seite } = window.Band;
  const B = window.Bestand, V = window.FORSCHUNG_BESUCH;
  const blatt = window.Blatt({ quellen: [], widersprueche: [], offen: [] }), { link, liste, zusatz, abschnitt } = blatt;
  const HEUTE = new Date().toISOString().slice(0, 10);
  const GRUPPEN = ["offen", "anfrage", "nebenan", "keins"];

  // ---------- Daten ----------
  const titel = feld => { const wort = window.FELDNAMEN[feld] || FELDER[`besuch.${feld}`]; return wort ? waehle(wort) : feld; };
  const eintraege = V.anlagen.map(x => {
    const a = B.anlage(x.id), eigenes = window.Blatt(a.daten), land = x.land || a.land;
    const gilt = feld => !(x.bis && x.bis[feld] < HEUTE);
    const [haupt, weitere, schule, netz] = ["haupt", "weitere", "schule", "netz"].map(k => (x[k] || []).filter(gilt));
    return { ...x, a, land, laender: land.map(B.land).join(", "), haupt, weitere, schule, netz, eigenes, angabe: feld => a.daten.besuch[feld], zeilen: [] };
  });
  const laender = [...new Set(eintraege.flatMap(x => x.land))].map(id => [id, B.land(id)]).sort((x, y) => x[1].localeCompare(y[1], jetzt));

  // ---------- Auswahl rechts ----------
  let gewaehlt = eintraege.find(x => x.id === adresse.get("anlage"));
  function teile(x, felder, ueberschrift) {
    return felder.length ? [ueberschrift && el("h2", null, ueberschrift), ...felder.map(feld => {
      const y = x.angabe(feld), dazu = zusatz(text(y.zaehlweise), x.eigenes.stand(y));
      return el("div", "wahlteil", el("h3", null, titel(feld)), el("p", null, x.eigenes.wert(y)), dazu ? el("p", "zusatz", dazu) : null, ...x.eigenes.belege([y]));
    })].filter(Boolean) : [];
  }
  function zeichnen() {
    const x = gewaehlt;
    for (const y of eintraege) for (const knoten of y.zeilen) {
      knoten.classList.toggle("gewaehlt", y === x);
      knoten.querySelector("dt a").setAttribute("aria-current", y === x);
    }
    if (!x) return karte.replaceChildren(el("h2", null, t("auswahl")), el("p", "zusatz", t("besuchWaehle")));
    // Eine Angabe erscheint in der Karte nur einmal, auch wenn sie in der Liste zugleich für Schulen oder im Netz gilt.
    const allgemein = [...x.haupt, ...x.weitere].filter(feld => !x.schule.includes(feld) && !x.netz.includes(feld));
    const netz = x.netz.filter(feld => !x.schule.includes(feld));
    karte.replaceChildren(el("h2", null, x.a.name), el("p", "zusatz", zusatz(x.laender, x.a.status)),
      ...(x.haupt.length ? [] : [el("p", "wahlteil", t("besuchNichts"))]),
      ...teile(x, allgemein), ...teile(x, x.schule, t("besuchSchule")), ...teile(x, netz, t("besuchNetzTitel")), link(t("zumProfil"), profilseite(x.id), "knopf"));
  }
  // Auf schmalen Bildschirmen klappt die Karte unter der gewählten Zeile auf, sonst steht sie rechts.
  const schmal = matchMedia("(max-width: 1100px)");
  let offen = null;
  function einordnen() {
    if (schmal.matches && offen) offen.after(karte);
    else document.getElementById("tafel").prepend(karte);
    karte.hidden = schmal.matches && !offen;
  }
  schmal.addEventListener("change", einordnen);
  function waehlen(x, knoten) {
    gewaehlt = x;
    offen = knoten;
    merken("anlage", x.id);
    zeichnen();
    einordnen();
    if (schmal.matches) knoten.scrollIntoView({ block: "start" });
  }

  // ---------- Listen ----------
  function zeile(x, felder) {
    const name = link(x.a.name, `?sprache=${jetzt}&anlage=${x.id}`), da = felder.map(x.angabe);
    const inhalt = el("span", "zeilen", ...(da.length ? da.map(y => el("span", null, x.eigenes.wert(y))) : [t("besuchNichts")]));
    const knoten = x.eigenes.zeile(name, inhalt, zusatz(x.laender, x.schule.length && t("besuchSchule"), x.netz.length && t("besuchNetzTitel")), da);
    name.addEventListener("click", e => { e.preventDefault(); waehlen(x, knoten); });
    x.zeilen.push(knoten);
    return { x, knoten };
  }
  const zeilen = [];
  function gruppe(id, wort, hinweis, eigene) {
    zeilen.push(...eigene.map(y => ({ ...y, id })));
    abschnitt(id, t(wort), hinweis && el("p", null, t(hinweis)), liste(eigene.map(y => y.knoten)));
  }
  for (const id of GRUPPEN) gruppe(id, `besuch-${id}`, id === "keins" ? "besuchKeinsHinweis" : "", eintraege.filter(x => x.gruppe === id).map(x => zeile(x, x.haupt)));
  gruppe("netz", "besuchZuHause", "", eintraege.filter(x => x.netz.length).map(x => zeile(x, x.netz)));
  abschnitt("grenze", t("besuchGrenzeTitel"), el("p", null, t("besuchGrenze")));

  seite("besuch", [], "", { blatt, titel: t("besuchTitel"), hinweis: t("besuchHinweis"), geprueftAm: V.geprueftAm });

  // ---------- Filter ----------
  const wunsch = { land: laender.some(([id]) => id === adresse.get("land")) ? adresse.get("land") : "", schule: adresse.get("schule") === "an", netz: adresse.get("netz") === "an" };
  const anzahl = el("p", "zusatz");
  anzahl.setAttribute("role", "status");
  function filtern() {
    const passt = x => (!wunsch.land || x.land.includes(wunsch.land)) && (!wunsch.schule || x.schule.length) && (!wunsch.netz || x.netz.length);
    for (const { x, knoten } of zeilen) knoten.hidden = !passt(x);
    for (const id of [...GRUPPEN, "netz"]) {
      const leer = zeilen.every(z => z.id !== id || z.knoten.hidden);
      document.getElementById(id).hidden = leer;
      document.querySelector(`.inhalt a[href="#${id}"]`).hidden = leer;
    }
    if (offen && offen.hidden) { offen = null; einordnen(); }
    const n = eintraege.filter(passt).length;
    anzahl.textContent = n === 1 ? t("eineAnlage") : n ? t("anlagenZahl", { n }) : t("keineAnlage");
  }
  function schalter(name, wort) {
    const feld = el("input");
    feld.type = "checkbox";
    feld.checked = wunsch[name];
    feld.addEventListener("change", () => { wunsch[name] = feld.checked; merken(name, feld.checked ? "an" : ""); filtern(); });
    return el("label", "schalter", feld, el("span", null, t(wort)));
  }
  document.querySelector(".profilkopf").append(el("div", "besuchsfilter",
    auswahl(t("land"), [["", t("alleLaender")], ...laender], wunsch.land, wert => { wunsch.land = wert; merken("land", wert); filtern(); }),
    schalter("schule", "besuchSchule"), schalter("netz", "besuchNetzTitel"), anzahl));
  filtern();
  offen = gewaehlt && gewaehlt.zeilen[0].hidden === false ? gewaehlt.zeilen[0] : null;
  zeichnen();
  einordnen();
})();
