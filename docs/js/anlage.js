// Profilseite: alle Angaben zu einer Anlage. Die Adresse nennt sie, zum Beispiel anlage.html?id=ligo&sprache=de#kosten.
(() => {
  "use strict";
  const { t, waehle, FELDER } = window.Texte;
  const { startseite, profilseite, text } = window.Sprache;
  const { el, symbol, zahl, datum, stufen } = window.Hilfen;
  const B = window.Bestand;
  const hier = id => document.getElementById(id);
  const buehne = hier("profil"), tafel = hier("tafel");
  const a = B.anlage(new URLSearchParams(location.search).get("id"));
  const leiste = window.Leiste(hier("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) });
  leiste.markieren("", a ? a.thema.id : "", a && a.name);
  tafel.setAttribute("aria-label", t("aufDieserSeite"));

  if (!a) {
    document.title = t("seitentitel");
    const zurueck = el("a", null, t("zurStartseite"));
    zurueck.href = startseite();
    buehne.append(el("h1", null, t("nichtGefunden")), el("p", null, zurueck));
    tafel.hidden = true;
    return;
  }

  // ---------- Bausteine ----------
  // Nachweise der Kartenpunkte, die nicht im Profil stehen; ihre Quellen kommen zur Quellenliste der Seite dazu.
  const punkte = a.orte.map(o => ({ name: o.name, breite: o.breite, laenge: o.laenge, herkunft: window.FORSCHUNG_ORTE[o.id][2], nachweis: window.FORSCHUNG_ORTE[o.id][3] }));
  const nachgewiesen = punkte.filter(p => p.nachweis);
  const daten = { ...a.daten, quellen: [...a.daten.quellen, ...window.FORSCHUNG_ORTSQUELLEN.filter(q => nachgewiesen.some(p => p.nachweis.quelle === q.id))] };
  const { link, wert, zeile, liste, zusatz, stand, teil, abschnitt, offenes, quellenliste, zusammensetzen } = window.Blatt(daten);
  function gruppe(name) {
    return Object.entries(daten[name] || {}).map(([feld, x]) => {
      const titel = window.FELDNAMEN[feld] || FELDER[`${name}.${feld}`];
      return zeile(titel ? waehle(titel) : feld, wert(x), zusatz(text(x.zaehlweise), stand(x)), x);
    });
  }

  function betrag(k) {
    const [stufe, teiler] = k.wert >= 1e9 ? ["milliarde", 1e9] : k.wert >= 1e6 ? ["million", 1e6] : ["betrag", 1];
    return t(stufe, { n: zahl(Number((k.wert / teiler).toPrecision(12))), w: k.waehrung }).replaceAll(" ", "\u00a0");
  }
  const nachZeit = feld => (x, y) => String(x[feld] || "").localeCompare(String(y[feld] || ""));

  // ---------- Abschnitte ----------
  abschnitt("erklaerung", t("erklaerung"), stufen(daten),
    liste([zeile(t("zweck"), text(daten.zweck.text), "", daten.zweck), ...daten.aufnahme.map(x => zeile(t("imAtlasWeil"), text(x.text), stand(x), x)),
      ...(daten.weitereBelege || []).map(x => zeile(t("ausserdem"), text(x.aussage), "", x))]));
  abschnitt("heute", t("heute"), teil("", gruppe("stand")));
  const [nord, sued, ost, west] = t("himmelsrichtungen").split(" ");
  const grad = (wert, plus, minus) => `${zahl(Math.abs(wert))}° ${wert < 0 ? minus : plus}`;
  const kartenpunkte = teil(t(nachgewiesen.length > 1 ? "kartenpunkte" : "kartenpunkt"), nachgewiesen.map(p =>
    zeile(p.name, `${grad(p.breite, nord, sued)} · ${grad(p.laenge, ost, west)}`, text(p.nachweis.bezug), p.nachweis)));
  const vorlaeufig = punkte.some(p => p.herkunft !== "belegt");
  abschnitt("lage", t("lageGroesse"), teil("", [...gruppe("lage"), ...gruppe("abmessungen")]), kartenpunkte, vorlaeufig && el("p", "hinweis", t("punktVorlaeufig")));
  abschnitt("technik", t("technik"), teil("", [...gruppe("technik"), ...gruppe("messbereich")]), teil(t("ergebnisse"), gruppe("ergebnisse")));
  const teile = [...(daten.teile || []), ...(daten.experimente || [])];
  abschnitt("teile", t("teile"), teil("", teile.map(x => zeile(text(x.name), text(x.zweck), zusatz(text(x.ort), x.status && t(x.status)), x))));
  abschnitt("kosten", t("kosten"), ["baukosten", "jahreshaushalt", "beitrag"].flatMap(art =>
    teil(t(art), daten.kosten.filter(k => k.art === art).sort(nachZeit("stand")).map(k => zeile(betrag(k), text(k.zaehlweise), stand(k), k)))));
  const sicher = { vorlaeufig: "vorlaeufigesErgebnis", umstritten: "umstritten" };
  abschnitt("geschichte", t("geschichte"), teil("", [...daten.ereignisse].sort(nachZeit("datum")).map(e =>
    zeile(datum(e.datum), text(e.text), zusatz(t(e.art), sicher[e.sicherheit] && t(sicher[e.sicherheit])), e))));
  // Termine desselben Vorhabens stehen zusammen, der älteste Plan zuerst.
  const vorhaben = [...new Set(daten.planung.map(p => p.meilenstein))];
  abschnitt("planung", t("wieGeht"), teil("", vorhaben.flatMap(m => daten.planung.filter(p => p.meilenstein === m).sort(nachZeit("standDerAngabe"))).map(p =>
    zeile(text(p.zielText) || (p.ziel ? datum(p.ziel) : t("keinTermin")), text(p.was),
      zusatz(t(p.fassung), text(p.angekuendigtVon) && `${t("angekuendigt")} ${text(p.angekuendigtVon)}`, p.standDerAngabe && `${t("stand")} ${datum(p.standDerAngabe)}`), p))));
  abschnitt("beteiligte", t("beteiligte"), teil("", gruppe("organisation")), ["bezahlt", "baut", "betreibt", "nutzt"].flatMap(rolle =>
    teil(t(rolle), daten.beteiligte.filter(b => b.rolle === rolle).map(b => {
      const andere = (b.anlage || []).map(B.anlage).filter(x => x && x !== a);
      const wer = andere.length ? el("span", "verweise", text(b.wer), ...andere.map(x => link(x.name, profilseite(x.id)))) : text(b.wer);
      return zeile(b.land.map(B.land).join(", ") || "–", wer, text(b.betrag), b);
    }))));
  abschnitt("besuch", t("besuch"), teil("", gruppe("besuch")));
  abschnitt("offen", t("offenes"), offenes());
  abschnitt("quellen", t("quellen"), quellenliste());

  // ---------- Zusammensetzen ----------
  document.title = t("profilTitel", { name: a.name });
  document.querySelector('meta[name="description"]').content = text(daten.kurz);
  const zurKarte = link(t("zeigeAufKarte"), startseite(a.id), "knopf");
  zurKarte.prepend(symbol("karte"));
  const kopf = el("header", "profilkopf", el("h1", null, a.name), a.voll === a.name ? null : el("p", "voll", a.voll),
    el("p", "unter", zusatz(a.status, a.laender.join(", "), `${t("geprueft")} ${datum(daten.geprueftAm)}`)), zurKarte);
  const weitere = B.anlagen.filter(x => x.thema === a.thema && x !== a);
  zusammensetzen(buehne, tafel, kopf, el("nav", "verwandte", el("h2", null, t("weitereAnlagen")), ...weitere.map(x => {
    const knoten = link(x.name, profilseite(x.id), "zeile");
    knoten.append(el("span", null, x.status));
    return knoten;
  })));
})();
