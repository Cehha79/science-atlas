// Methodik: Herkunft, Prüfung und Grenzen der Angaben. Die Texte stehen in daten/methodik.js, alle Zahlen zählt dieses Skript aus den Daten.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { jetzt, startseite, profilseite, themenseite, skalenseite, zeitseite, ereignisseite, text } = window.Sprache;
  const { el, verweis, zahl, datum } = window.Hilfen;
  const B = window.Bestand, M = window.FORSCHUNG_METHODIK, G = window.FORSCHUNG_GLOSSAR;
  const { link, zeile, liste, zusatz, aufzaehlung, abschnitt, zusammensetzen } = window.Blatt({ quellen: [], widersprueche: [], offen: [] });

  // ---------- Zählen ----------
  // Jeder Bestand hat eigene Listen für Quellen, Widersprüche und Offenes; ziel ist die Seite, auf der sie stehen.
  const themen = B.themen.map(x => ({ titel: x.titel, teile: [{ name: t("methodikThemenseite"), ziel: `${themenseite(x.id)}#offen`, daten: x.daten },
    ...B.anlagen.filter(a => a.thema === x).map(a => ({ name: a.name, ziel: `${profilseite(a.id)}#offen`, daten: a.daten }))] }));
  const vergleiche = { titel: t("vergleichen"), teile: [
    { name: t("spektrum"), ziel: skalenseite(), daten: window.FORSCHUNG_SPEKTRUM },
    { name: t("groessenTitel"), ziel: skalenseite("groessen"), daten: window.FORSCHUNG_GROESSEN },
    { name: t("zeitachse"), ziel: zeitseite(), daten: window.FORSCHUNG_ZEITACHSE },
    { name: t("zusammenspiel"), ziel: ereignisseite(), daten: window.FORSCHUNG_EREIGNIS }] };
  const gruppen = [...themen, vergleiche], teile = gruppen.flatMap(x => x.teile);
  const quellen = new Map([...teile.map(x => x.daten), G, { quellen: window.FORSCHUNG_ORTSQUELLEN }].flatMap(x => x.quellen).map(q => [q.url, q]));
  const summe = (welche, feld) => welche.reduce((n, x) => n + (x.daten[feld] || []).length, 0);
  // Belege zu Bildern zählen nicht mit: Der Atlas zeigt keine Fotos.
  function belege(x) {
    if (!x || typeof x !== "object") return 0;
    return (x.quelle && x.beleg ? 1 : 0) + Object.entries(x).reduce((n, [feld, y]) => n + (feld === "bilder" || feld === "bildregel" ? 0 : belege(y)), 0);
  }
  const herkunft = art => Object.values(window.FORSCHUNG_ORTE).filter(x => x[2] === art).length;
  const [profil, ...weg] = [M.beispiel.profil, ...M.beispiel.feld.split(".")], anlage = B.anlage(profil);
  const werte = {
    themen: B.themen.length, anlagen: B.anlagen.length, laender: new Set(B.anlagen.flatMap(a => a.land)).size, grund: t("imAtlasWeil"), anlage: anlage.name,
    sprachen: new Set([...quellen.values()].map(q => q.sprache)).size, offen: summe(teile, "offen"), widersprueche: summe(teile, "widersprueche"), gesperrt: summe(teile, "nichtAbrufbar"),
    punkte: Object.keys(window.FORSCHUNG_ORTE).length, belegt: herkunft("belegt"), wikidata: herkunft("wikidata"), ort: herkunft("ort"), datum: datum(M.geprueftAm)
  };
  const satz = feld => text(feld).replace(/\{(\w+)\}/g, (_, name) => (typeof werte[name] === "number" ? zahl(werte[name]) : werte[name]));
  const absaetze = felder => felder.map(x => el("p", "absatz", satz(x)));
  const punkte = felder => aufzaehlung(felder.map(satz));
  const kennzahl = (wort, wert, dazu) => zeile(t(wort), zahl(wert), dazu, []);

  // ---------- Abschnitte ----------
  abschnitt("kurz", t("methodikKurz"), absaetze(M.kurz));
  abschnitt("umfang", t("methodikUmfang"), liste([
    kennzahl("methodikThemen", werte.themen), kennzahl("methodikAnlagen", werte.anlagen, t("methodikLaender", { n: werte.laender })),
    kennzahl("methodikBelege", belege([teile.map(x => x.daten), G, window.FORSCHUNG_ORTE]), t("methodikBelegeHinweis")), kennzahl("quellen", quellen.size, t("methodikQuellenHinweis")),
    kennzahl("methodikBegriffe", G.begriffe.length), kennzahl("nichtBelegt", werte.offen), kennzahl("widersprueche", werte.widersprueche)]));
  abschnitt("auswahl", t("methodikAuswahl"), absaetze(M.auswahl));
  abschnitt("quellen", t("quellen"), absaetze(M.quellen), liste([1, 2, 3].map(rang => kennzahl("rang" + rang, [...quellen.values()].filter(q => q.rang === rang).length))));

  // Das Beispiel kommt unverändert aus dem Profil.
  const angabe = weg.reduce((x, k) => x[k], anlage.daten), eigenes = window.Blatt(anlage.daten), quelle = anlage.daten.quellen.find(q => q.id === angabe.quelle);
  const wortlaut = el("q", null, angabe.beleg);
  wortlaut.lang = quelle.sprache;
  abschnitt("weg", t("methodikWeg"), absaetze(M.weg), liste([
    zeile(t("methodikSchrittQuelle"), verweis(text(quelle.name), quelle.url), t("rang" + quelle.rang), []),
    zeile(t("methodikSchrittWortlaut"), wortlaut, new Intl.DisplayNames([jetzt], { type: "language" }).of(quelle.sprache), []),
    zeile(t("methodikSchrittUebersetzung"), text(angabe.belegUebersetzung), t("eigeneUebersetzungKurz"), []),
    zeile(t("methodikSchrittAngabe"), eigenes.wert(angabe), text(angabe.zaehlweise), []),
    zeile(t("methodikSchrittSeite"), link(t("zumProfil"), profilseite(anlage.id)), "", [])]), absaetze(M.wegDanach));

  abschnitt("eigenes", t("methodikEigenes"), punkte(M.eigenes), el("h3", null, t("methodikKi")), absaetze(M.ki));

  // Offenes je Thema: erst das Thema aufklappen, dann die Seite. Der Inhalt einer Seite entsteht beim ersten Öffnen.
  const anzahl = welche => zusatz(t("methodikOffenZahl", { n: zahl(summe(welche, "offen")) }), t("methodikWiderspruchZahl", { n: zahl(summe(welche, "widersprueche")) }));
  const kopf = (name, welche) => el("summary", null, el("span", null, name), " ", el("span", "zusatz", anzahl(welche)));
  function klappe(x) {
    const knoten = el("details", "klappe innen", kopf(x.name, [x]));
    knoten.addEventListener("toggle", () => {
      if (knoten.childElementCount === 1) knoten.append(...window.Blatt(x.daten).offenes(), link(t("methodikZurSeite"), x.ziel, "knopf"));
    });
    return knoten;
  }
  abschnitt("offen", t("offenes"), absaetze([M.offenes]), gruppen.map(x => el("details", "klappe", kopf(x.titel, x.teile), ...x.teile.map(klappe))));

  abschnitt("grenzen", t("methodikGrenzen"), punkte(M.grenzen));
  abschnitt("fremdes", t("methodikFremdes"), liste(M.fremdes.map(x => zeile(verweis(x.name, x.url), text(x.was), text(x.lizenz), []))), absaetze([M.fremdesDanach]));
  abschnitt("lizenz", t("methodikLizenz"), absaetze(M.lizenz.punkte), aufzaehlung([verweis(t("methodikLizenztext"), text(M.lizenz.url))]));
  abschnitt("pflege", t("methodikPflege"), absaetze(M.pflege), el("h3", null, t("zitieren")), absaetze([M.zitat, M.zitatHinweis]));

  // ---------- Zusammensetzen ----------
  const buehne = document.getElementById("methodik"), tafel = document.getElementById("tafel");
  window.Leiste(document.getElementById("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) }).markieren("methodik", "");
  document.title = t("profilTitel", { name: t("methodik") });
  document.querySelector('meta[name="description"]').content = text(M.hinweis);
  zusammensetzen(buehne, tafel, el("header", "profilkopf", el("h1", null, t("methodik")), el("p", "voll", text(M.hinweis)), el("p", "unter", `${t("geprueft")} ${werte.datum}`)));
})();
