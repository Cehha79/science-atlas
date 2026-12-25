// Themenseite: Erklärung, Schaubild, Anlagen, Fragen und Versuche zu einem Thema, zum Beispiel thema.html?id=gravitationswellen&sprache=de#fragen.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { startseite, profilseite, text } = window.Sprache;
  const { el, symbol, verweis, datum, stufen } = window.Hilfen;
  const B = window.Bestand;
  const hier = id => document.getElementById(id);
  const buehne = hier("thema"), tafel = hier("tafel");
  const x = B.themen.find(y => y.id === new URLSearchParams(location.search).get("id")), lernen = x && window.UNTERRICHT[x.id];
  const leiste = window.Leiste(hier("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) });
  leiste.markieren("", x ? x.id : "");
  tafel.setAttribute("aria-label", t("aufDieserSeite"));

  if (!lernen) {
    document.title = t("seitentitel");
    const zurueck = el("a", null, t("zurStartseite"));
    zurueck.href = startseite(x ? x.id : "");
    buehne.append(el("h1", null, t("themaFehlt")), el("p", null, zurueck));
    tafel.hidden = true;
    return;
  }

  const daten = x.daten, technik = daten.funktionsweise;
  const { link, wert, zeile, liste, zusatz, stand, aufzaehlung, teil, abschnitt, offenes, quellenliste, zusammensetzen } = window.Blatt(daten);
  // Eine Angabe aus einem Profil braucht dessen Blatt, weil dort ihre Quellen stehen.
  const eigenes = { zeile, wert };
  const zeileAus = (blatt, titel, y) => blatt.zeile(titel, blatt.wert(y), zusatz(text(y.zaehlweise), stand(y)), y);
  const angabe = (titel, y) => zeileAus(eigenes, text(titel), y);
  // Verweis einer Rechnung: "formeln.aufloesung" im Thema oder { profil, feld } in einem Profil.
  function bezug(weg) {
    const anlage = weg.profil && B.anlage(weg.profil), profil = anlage && anlage.daten, pfad = (weg.feld || weg).split(".");
    return { feld: pfad.at(-1), y: pfad.reduce((o, k) => o[k], profil || daten), blatt: profil ? window.Blatt(profil) : eigenes, anlage: anlage && anlage.name };
  }
  const beleg = feld => { const y = technik[feld] || daten.formeln[feld] || bezug(feld).y; return daten.quellen.find(q => q.id === y.quelle); };

  // ---------- Ziel und Erklärung ----------
  abschnitt("ziel", t("lernziel"), el("p", "leitsatz", text(lernen.lernziel)),
    liste(["alter", "faecher", "dauer"].map(id => zeile(t(id), text(lernen.einordnung[id])))), el("p", "hinweis", t("eigeneEinschaetzung")));
  abschnitt("erklaerung", t("erklaerungThema"), stufen(daten));

  // ---------- Schaubild und Rechnungen ----------
  const schaubild = window.SCHAUBILDER[x.id](lernen.schaubild);
  abschnitt("schaubild", t("soFunktioniert"), schaubild,
    lernen.schritte.flatMap(s => teil(text(s.titel), s.felder.map(([feld, titel]) => angabe(titel, technik[feld])))));
  abschnitt("rechnungen", t("nachgerechnet"), daten.rechenbeispiele.flatMap(r => {
    // Eine Eingabe ohne Titel in groessen belegt die Formel; sie steht dort als Beleg.
    const eingaben = [...r.eingaben, ...(r.eingabenProfil || [])].map(bezug), benannt = eingaben.filter(e => lernen.groessen[e.feld]);
    // Stehen mehrere Anlagen in einer Rechnung, nennt der Titel die Anlage.
    const mehrere = new Set((r.eingabenProfil || []).map(e => e.profil)).size > 1, titel = (e, wort) => (mehrere && e.anlage ? `${wort}, ${e.anlage}` : wort);
    const zeilen = benannt.map(e => zeileAus(e.blatt, titel(e, text(lernen.groessen[e.feld])), e.y));
    if (r.konstante) zeilen.push(angabe(lernen.groessen.konstante, r.konstante));
    const formelbelege = [r.formelBeleg, ...eingaben.filter(e => !benannt.includes(e)).map(e => e.y)].filter(Boolean);
    const vergleiche = [r.vergleich, ...(r.vergleichProfil || [])].filter(Boolean).map(bezug).filter(v => !eingaben.some(e => e.y === v.y));
    return teil(text(lernen.rechnungen[r.id]), [zeile(t("formel"), text(r.formel), "", formelbelege), ...zeilen, zeile(t("rechnung"), el("strong", null, text(r.rechnung)), text(r.ergebnis)),
      ...vergleiche.map(e => zeileAus(e.blatt, titel(e, t("zumVergleich")), e.y))]);
  }));

  // ---------- Anlagen ----------
  abschnitt("anlagen", t("anlagenThema"), el("div", "karten", ...B.anlagen.filter(a => a.thema === x).map(a => {
    const knoten = link("", profilseite(a.id), "anlagenkarte");
    knoten.append(el("h3", null, a.name), el("p", "zusatz", zusatz(a.status, B.laenderText(a))), el("p", null, text(a.daten.kurz)));
    return knoten;
  })));

  // ---------- Messläufe, Zählung und Entdeckungen ----------
  const zeitraum = ([von, bis]) => `${datum(von)} ${t("bis")} ${datum(bis)}`;
  const messlauf = m => {
    const weitere = ["dauer", "teilnehmer", "hinweis", "zeitplan"].map(k => m[k]).filter(Boolean);
    const wann = m.ende ? zeitraum([m.beginn.wert, m.ende.wert]) : m.beginn ? `${t("geplantAb")} ${datum(m.beginn.wert)}` : t("keinTermin");
    const teile = (m.abschnitte || []).map(y => `${y.id}: ${zeitraum(y.zeitraum.wert)}`);
    if (m.pause) teile.push(`${text(m.pause.zaehlweise)}: ${zeitraum(m.pause.wert)}`);
    const belege = [m.beginn, m.ende, ...(m.abschnitte || []).map(y => y.zeitraum), m.pause, ...weitere].filter(Boolean);
    return zeile(m.id, wann, el("span", "zeilen", ...[...teile, ...weitere.map(y => text(y.wert))].map(y => el("span", null, y))), belege);
  };
  abschnitt("ergebnisse", t(daten.messlaeufe ? "messlaeufeEntdeckungen" : "entdeckungen"),
    daten.messlaeufe ? teil(t("messlaeufe"), daten.messlaeufe.map(messlauf)) : [],
    daten.signale ? teil(t("signalzahl"), Object.entries(lernen.signale).map(([id, titel]) => angabe(titel, daten.signale[id]))) : [],
    teil(t("entdeckungen"), daten.entdeckungen.map(e => zeile(datum(e.datum), text(e.text), "", e))));

  // ---------- Fragen und Versuche ----------
  abschnitt("fragen", t("fragen"), el("ol", "fragen", ...lernen.fragen.map(f => el("li", null,
    el("p", "zusatz", zusatz(t(f.stufe), f.schaubild && t("mitSchaubild"))), el("p", "frage", text(f.frage)),
    el("details", "loesung", el("summary", null, t("loesung")), el("p", null, text(f.loesung)),
      ...[...new Set((f.felder || []).map(beleg))].map(q => el("p", "zusatz", `${t("beleg")}: `, verweis(text(q.name), q.url))))))));
  abschnitt("versuche", t("versuche"), el("p", null, text(lernen.versuchHinweis)), daten.versuche.flatMap(v => {
    const s = v.sicherheitshinweis;
    return [el("h3", null, verweis(text(v.titel), v.seite)), liste([
      zeile(t("herausgeber"), text(v.herausgeber)), zeile(t("material"), text(v.material)),
      v.altersstufe && zeile(t("alter"), text(v.altersstufe)),
      zeile(t("sicherheit"), s ? text(s.uebersetzung) : t("keinSicherheitshinweis"), s ? t("eigeneUebersetzungKurz") : "", s && { quelle: s.quelle, beleg: s.original })
    ].filter(Boolean))];
  }));

  // ---------- Offenes, Quellen, Zitat ----------
  abschnitt("offen", t("offenes"), offenes());
  const geprueft = datum(window["FORSCHUNG_" + x.schluessel].geprueftAm);
  abschnitt("quellen", t("quellen"), el("h3", null, t("zitieren")), el("p", null, t("zitat", { name: x.titel, datum: geprueft })), quellenliste());

  // ---------- Zusammensetzen ----------
  document.title = t("profilTitel", { name: x.titel });
  document.querySelector('meta[name="description"]').content = text(daten.kurz);
  const zurKarte = link(t("zeigeAufKarte"), startseite(x.id), "knopf");
  zurKarte.prepend(symbol("karte"));

  // ---------- Vorführansicht ----------
  // Nur eine Seite im Netz nennt ihre Adresse; auf dem eigenen Rechner stünde dort ein Ordner.
  const imNetz = location.protocol.startsWith("http") ? [el("p", null, `${location.host}${location.pathname}?id=${x.id}`)] : [];
  const vorfuehren = window.Vorfuehren({ name: x.titel, gruppe: x.gruppe, folien: [
    { titel: x.titel, klasse: "v-titel", inhalt: [el("p", null, text(lernen.lernziel)), el("p", "zusatz", t("vorfuehrTasten"))] },
    { titel: t("erklaerungThema"), klasse: "v-text", inhalt: [el("p", null, text(daten.kurz))] },
    { titel: t("soFunktioniert"), leihe: [schaubild] },
    { titel: t("anlagenThema"), inhalt: [el("ul", "v-anlagen", ...B.anlagen.filter(a => a.thema === x).map(a => el("li", null, el("strong", null, a.name), el("span", null, zusatz(B.laenderText(a), a.status)))))] },
    ...lernen.fragen.map((f, i) => ({ titel: t("frageVon", { n: i + 1, alle: lernen.fragen.length }), klasse: "v-text", inhalt: [el("p", null, text(f.frage)), el("p", "zusatz", zusatz(t(f.stufe), f.schaubild && t("mitSchaubild")))], loesung: el("p", "v-loesung", text(f.loesung)) })),
    { titel: t("vorfuehrStand"), klasse: "v-text", inhalt: [el("p", null, `${t("geprueft")} ${geprueft}`), el("p", null, t("vorfuehrQuellen", { n: daten.quellen.length })), ...imNetz] }
  ] });
  zusammensetzen(buehne, tafel, el("header", "profilkopf", el("h1", null, x.titel), el("p", "unter", zusatz(t(x.gruppe), `${t("geprueft")} ${geprueft}`)), zurKarte, vorfuehren));
})();
