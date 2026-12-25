// Startseite: Themen links, Landkarte und Größenvergleich in der Mitte, Liste oder Profil rechts.
// Die Auswahl steht in der Adresse, zum Beispiel #lhc&land=CH&status=in-betrieb&stadt=berlin. So lässt sie sich als Link weitergeben.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { jetzt, profilseite, themenseite, text } = window.Sprache;
  const { el, symbol, symbolknopf, verweis, auswahl, zahl, datum, stufen } = window.Hilfen;
  const B = window.Bestand;
  const hier = id => document.getElementById(id);
  const VORGABE = { id: "", land: "", status: "", bild: "karte", stadt: "stuttgart", mass: "lhc" };
  let stand = { ...VORGABE }, wort = "";

  document.title = t("seitentitel");
  hier("frage").textContent = t("wieGross");
  hier("tafel").setAttribute("aria-label", t("auswahl"));

  // ---------- Adresse ----------
  function lesen() {
    const [id, ...rest] = location.hash.slice(1).split("&");
    const werte = Object.fromEntries(new URLSearchParams(rest.join("&")));
    const gueltig = (wert, liste, sonst) => (liste.includes(wert) ? wert : sonst);
    const a = B.anlage(id);
    return {
      id: a || B.themen.some(x => x.id === id) ? id : "",
      land: gueltig(werte.land, laender.map(l => l[0]), ""),
      status: gueltig(werte.status, B.STATUS, ""),
      bild: gueltig(werte.bild, ["karte", "schnitt"], VORGABE.bild),
      stadt: gueltig(werte.stadt, window.Vergleich.staedte.map(s => s[0]), VORGABE.stadt),
      mass: gueltig(werte.mass, window.Vergleich.vergleichbar.map(x => x.id), a && a.form ? a.id : VORGABE.mass)
    };
  }
  function gehe(neu) {
    const ziel = { ...stand, ...neu }, a = B.anlage(ziel.id);
    // Ein neu gewähltes Profil bringt sein eigenes Maß in den Größenvergleich mit.
    if (neu.id !== undefined && a && a.form) ziel.mass = a.id;
    const vorgabeMass = a && a.form ? a.id : VORGABE.mass;
    const teile = Object.entries(ziel).filter(([k, v]) => k !== "id" && v !== (k === "mass" ? vorgabeMass : VORGABE[k])).map(([k, v]) => `${k}=${v}`);
    const raute = "#" + [ziel.id, ...teile].join("&");
    if (raute === (location.hash || "#")) zeigen();
    else location.hash = raute;
  }

  // ---------- Seitenleiste ----------
  // Landkarte und Querschnitt zeigen dieselben Anlagen; ein zweiter Klick hebt die Auswahl auf.
  const leiste = window.Leiste(hier("leiste"), {
    ansicht: id => () => gehe(stand.bild === id ? { id: "" } : { bild: id }),
    thema: id => () => gehe({ id })
  });

  // ---------- Suche und Filter ----------
  const laender = [...new Set(B.anlagen.flatMap(a => a.land))].map(k => [k, B.land(k)]).sort((a, b) => a[1].localeCompare(b[1], jetzt));
  const vorhanden = B.STATUS.filter(s => B.anlagen.some(a => a.statusId === s)).map(s => [s, t(s)]);
  const suche = el("input");
  suche.type = "search";
  suche.placeholder = t("suchen");
  suche.setAttribute("aria-label", t("suchen"));
  suche.addEventListener("input", () => {
    wort = suche.value.trim().toLocaleLowerCase(jetzt);
    if (B.anlage(stand.id)) gehe({ id: "" });
    else zeigen();
  });
  const landwahl = auswahl(t("land"), [["", t("alleLaender")], ...laender], "", land => gehe({ land, id: themaId() }));
  const statuswahl = auswahl(t("status"), [["", t("jederStatus")], ...vorhanden], "", status => gehe({ status, id: themaId() }));
  const leeren = symbolknopf("zu", t("zuruecksetzen"), () => { suche.value = wort = ""; gehe({ id: "", land: "", status: "" }); });
  hier("werkzeuge").append(suche, landwahl, statuswahl, leeren);

  const thema = () => { const a = B.anlage(stand.id); return a ? a.thema : B.themen.find(x => x.id === stand.id) || null; };
  const themaId = () => (thema() ? thema().id : "");
  const passt = a => (!thema() || a.thema === thema()) && (!stand.land || a.land.includes(stand.land)) && (!stand.status || a.statusId === stand.status)
    && (!wort || `${a.name} ${a.voll} ${a.laender.join(" ")} ${a.orte.map(o => o.name).join(" ")}`.toLocaleLowerCase(jetzt).includes(wort));

  // ---------- Mitte ----------
  const karte = window.Karte(hier("karte"), { beiWahl: id => gehe({ id }) });
  const schnitt = window.Schnitt(hier("schnitt"), { beiWahl: id => gehe({ id }) });
  const vergleich = window.Vergleich.bauen(hier("vergleich"));
  const anlagenwahl = auswahl(t("anlage"), window.Vergleich.vergleichbar.map(a => [a.id, a.name]), stand.mass, mass => gehe({ mass }));
  const stadtwahl = auswahl(t("stadt"), window.Vergleich.staedte, stand.stadt, stadt => gehe({ stadt }));
  hier("wahl").append(anlagenwahl, stadtwahl);

  const hinweis = el("span");
  const legende = (klasse, farbe, wort1) => { const punkt1 = el("i", "marke " + klasse); punkt1.style.setProperty("--farbe", farbe); return el("span", null, punkt1, wort1); };
  hier("fuss").append(legende("", "var(--himmel)", t("himmel")), legende("", "var(--materie)", t("materie")), legende("offen", "", t("legendeGeplant")), legende("", "var(--stumm)", t("stillgelegt")), hinweis);

  const extrem = art => B.anlagen.filter(a => a.lage && a.lage.art === art).sort((a, b) => b.lage.meter - a.lage.meter)[0];
  const hoechste = extrem("hoehe"), tiefste = extrem("tiefe");
  for (const [titel, wert, zusatz] of [
    [t("anlagen"), B.anlagen.length, t("inThemen")], [t("davonInBetrieb"), B.anlagen.filter(a => a.statusId === "in-betrieb").length, t("nachProfil")],
    [t("amHoechsten"), zahl(hoechste.lage.meter) + "\u00a0m", hoechste.name], [t("amTiefsten"), zahl(tiefste.lage.meter) + "\u00a0m", tiefste.name]
  ]) hier("kennzahlen").append(el("div", null, el("dt", null, titel), el("dd", null, String(wert)), el("dd", "wer", zusatz)));

  // ---------- Tafel ----------
  const tafel = hier("tafel");
  function liste() {
    const treffer = B.anlagen.filter(passt), x = thema();
    const anzahl = treffer.length === 0 ? t("keineAnlage") : treffer.length === 1 ? t("eineAnlage") : t("anlagenZahl", { n: treffer.length });
    tafel.append(el("h2", null, x ? x.titel : anzahl), el("p", "unter", treffer.length === 0 ? t("keineHilfe") : x ? text(x.daten.kurz) : t("waehle")));
    // Der Verweis erscheint, sobald das Thema eine Seite in der gewählten Sprache hat.
    if (x && window.UNTERRICHT[x.id] && window.UNTERRICHT[x.id].lernziel[jetzt]) tafel.append(knopf(t("themaErklaert"), themenseite(x.id)));
    if (x) tafel.append(el("h3", null, anzahl));
    for (const a of treffer) {
      const knoten = el("button", "zeile", a.name, el("span", null, a.status));
      knoten.type = "button";
      knoten.addEventListener("click", () => gehe({ id: a.id }));
      tafel.append(knoten);
    }
  }
  function kennzahlen(a) {
    const feld = el("dl", "fakten");
    for (const f of B.fakten(a)) feld.append(el("div", null, el("dt", null, f.titel), el("dd", "wert", f.text), f.zusatz ? el("dd", "zusatz", f.zusatz) : null,
      el("dd", "herkunft", verweis(text(f.quelle.name), f.quelle.url), f.stand ? `, ${t("stand")} ${f.stand}` : "")));
    return feld.childElementCount ? [el("h3", null, t("kennzahlen")), feld] : [];
  }
  function ereignisse(a) {
    const feld = el("ol", "ereignisse");
    [...a.daten.ereignisse].sort((x, y) => String(y.datum).localeCompare(String(x.datum))).slice(0, 5).forEach(e => {
      const quelle = a.daten.quellen.find(q => q.id === e.quelle);
      feld.append(el("li", null, el("strong", null, datum(e.datum)), el("p", null, text(e.text)), el("p", "herkunft", verweis(text(quelle.name), quelle.url))));
    });
    return [el("h3", null, t("zuletzt")), feld];
  }
  function knopf(wort, adresse) {
    const link = el("a", "knopf", wort, symbol("vor"));
    link.href = adresse;
    return link;
  }
  function profil(a) {
    tafel.append(
      el("div", "tafelkopf", el("h2", null, a.name), symbolknopf("zu", t("schliessen"), () => gehe({ id: a.thema.id }))),
      a.voll === a.name ? "" : el("p", "voll", a.voll),
      el("p", "unter", `${a.status} · ${B.laenderText(a)}`), stufen(a.daten), knopf(t("alleAngaben"), profilseite(a.id)), ...kennzahlen(a), ...ereignisse(a),
      el("p", "pruefdatum", `${t("geprueft")} ${datum(a.daten.geprueftAm)}`)
    );
  }

  // ---------- Anzeigen ----------
  let gezeigt = null;
  function zeigen() {
    stand = lesen();
    const a = B.anlage(stand.id);
    landwahl.value = stand.land;
    statuswahl.value = stand.status;
    anlagenwahl.value = stand.mass;
    stadtwahl.value = stand.stadt;
    leeren.disabled = !(wort || stand.land || stand.status || stand.id);
    const mitSchnitt = stand.bild === "schnitt";
    hier("titel").textContent = t(mitSchnitt ? "schnittTitel" : "ueberschrift");
    hier("karte").hidden = mitSchnitt;
    hier("schnitt").hidden = !mitSchnitt;
    hinweis.textContent = t(mitSchnitt ? "schnittHilfe" : "vorlaeufig");
    const oben = [stand.id, stand.land, stand.status, wort].join("|");
    if (oben !== gezeigt) {
      tafel.replaceChildren();
      a ? profil(a) : liste();
      tafel.scrollTop = 0;
      karte.zeige(passt, a ? a.id : null);
      schnitt.zeige(passt, a ? a.id : null);
      if (a) karte.hin(a.id);
      gezeigt = oben;
    }
    leiste.markieren(stand.bild, themaId());
    vergleich(stand.stadt, stand.mass);
    const m = B.anlage(stand.mass);
    hier("satz").textContent = `${m.name}: ${B.masstext(m)}. ${a && !a.form ? t("keineForm", { name: a.name }) : t("aussuchen")}`;
  }
  window.addEventListener("hashchange", zeigen);
  zeigen();
})();
