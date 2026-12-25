// Ansicht „Spektrum“ der Seite skalen.html: ein Band von Radiowellen bis Gammastrahlen, jede Anlage als Zeile mit einem Balken je belegtem Bereich.
// Die Adresse merkt sich Messgröße und Anlage (skalen.html?groesse=frequenz&anlage=alma). skala kommt aus js/band.js, der Maßstab aus js/skalen.js.
window.ANSICHTEN = window.ANSICHTEN || {};
window.ANSICHTEN.spektrum = skala => {
  "use strict";
  const { t } = window.Texte;
  const { profilseite, text } = window.Sprache;
  const { el, zahl } = window.Hilfen;
  const B = window.Bestand, S = window.FORSCHUNG_SPEKTRUM;
  const { adresse, karte, merken, knopfzeile, bandfeld, marke } = skala;
  const blatt = window.Blatt(S), { link, belege, zeile, liste, abschnitt, offenes, quellenliste, zusatz } = blatt;

  // ---------- Umrechnung ----------
  // Lichtgeschwindigkeit in m/s; Planck-Konstante mal Lichtgeschwindigkeit in eV mal m.
  const C = 299792458, HC = 1.239841984e-6;
  const inMeter = { m: x => x, Hz: x => C / x, eV: x => HC / x, "cm-1": x => 0.01 / x };
  const GROESSEN = { wellenlaenge: ["m", x => x], frequenz: ["Hz", x => C / x], energie: ["eV", x => HC / x] };
  const VORSILBEN = [[1e18, "E"], [1e15, "P"], [1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"]];
  let groesse = GROESSEN[adresse.get("groesse")] ? adresse.get("groesse") : "wellenlaenge";
  const runden = x => Number(x.toPrecision(3));
  function mitEinheit(wert, einheit) {
    const [faktor, vorsilbe] = VORSILBEN.find(([f]) => runden(wert) >= f * 0.9999) || VORSILBEN.at(-1);
    return [zahl(runden(wert / faktor)), vorsilbe + einheit];
  }
  // Wellenlängen in Metern als Text in der gewählten Größe, vom kleineren zum größeren Wert.
  function spanne(meter) {
    const [einheit, rechne] = GROESSEN[groesse];
    const teile = meter.map(rechne).sort((a, b) => a - b).map(x => mitEinheit(x, einheit));
    const gleich = teile.every(x => x[1] === teile[0][1]);
    return teile.map(([z, e], i) => (gleich && i < teile.length - 1 ? z : `${z}\u00a0${e}`));
  }

  // ---------- Daten ----------
  const anlagen = S.anlagen.map(x => {
    const a = B.anlage(x.id), eigene = window.Blatt(a.daten);
    const teile = x.teile.map(teil => {
      const angabe = teil.feld && teil.feld.split(".").reduce((o, k) => o[k], a.daten);
      return {
        teil, meter: (teil.werte || [teil.von, teil.bis]).map(inMeter[teil.einheit]),
        zusatz: zusatz(teil.geplant && t("planwert"), angabe && text(angabe.zaehlweise)),
        belege: () => (angabe ? eigene.belege([angabe]) : belege(teil.belege))
      };
    });
    return { ...x, a, teile };
  });
  const werte = teil => (teil.teil.werte ? spanne(teil.meter).join(", ") : spanne(teil.meter).join(` ${t("bis")} `));
  const mitName = teil => (teil.teil.name ? `${text(teil.teil.name)}: ` : "") + werte(teil);

  // ---------- Band ----------
  // Links 10 m, rechts 0,1 pm; jede Zehnerpotenz ist gleich breit.
  const LINKS = 1, RECHTS = -13;
  const { ort, stueck } = skala.massstab(LINKS, RECHTS);
  const farben = el("div", "b-spur b-bereiche", ...S.bereiche.map(b => {
    const knoten = stueck(`b-bereich ${b.id}`, b.von || 10 ** LINKS, b.bis || 10 ** RECHTS, el("span", null, text(b.kurz || b.name)));
    knoten.title = text(b.name);
    return knoten;
  }));
  const achse = el("div", "b-spur b-achse"), zeilen = new Map();
  const band = el("div", "band", el("div", "b-zeile b-kopf", el("span", "b-name"), farben), el("div", "b-zeile b-kopf", el("span", "b-name"), achse));
  for (const thema of B.themen) {
    const eigene = anlagen.filter(x => x.a.thema === thema);
    if (!eigene.length) continue;
    band.append(el("h3", null, thema.titel));
    for (const x of eigene) {
      const spur = el("span", "b-spur");
      for (const teil of x.teile) {
        const klasse = `b-balken ${x.art}${teil.teil.geplant ? " geplant" : ""}${x.a.statusId === "stillgelegt" ? " stillgelegt" : ""}`;
        if (teil.teil.werte) spur.append(...teil.meter.map(m => stueck(klasse + " einzeln", m)));
        else spur.append(stueck(klasse, Math.max(...teil.meter), Math.min(...teil.meter)));
      }
      const knoten = knopfzeile(x.a.name, spur, () => waehlen(x.id));
      zeilen.set(x.id, knoten);
      band.append(knoten);
    }
  }
  // Teilstriche bei jeder zweiten Zehnerpotenz der gewählten Größe
  function achseZeichnen() {
    const [einheit, rechne] = GROESSEN[groesse], enden = [10 ** LINKS, 10 ** RECHTS].map(m => Math.log10(rechne(m))).sort((a, b) => a - b);
    const potenzen = [];
    for (let p = Math.ceil(enden[0] / 2) * 2; p <= enden[1]; p += 2) potenzen.push(p);
    // Die Umrechnung ist in beide Richtungen dieselbe: x wird zu c durch x oder hc durch x.
    const orte = potenzen.map(p => [rechne(10 ** p), mitEinheit(10 ** p, einheit).join("\u00a0")]).filter(([m]) => ort(m) > 2 && ort(m) < 98);
    achse.replaceChildren(...orte.map(([m, wort]) => stueck("b-strich", m, 0, wort)));
    skala.linien(band, orte.map(([m]) => ort(m)));
  }

  // ---------- Auswahl rechts und Textfassung ----------
  const alleWerte = el("div");
  let gewaehlt = zeilen.has(adresse.get("anlage")) ? adresse.get("anlage") : "";
  function karteZeichnen() {
    const x = anlagen.find(y => y.id === gewaehlt);
    if (!x) return karte.replaceChildren(el("h2", null, t("auswahl")), el("p", "zusatz", t("spektrumWaehle")));
    karte.replaceChildren(el("h2", null, x.a.name), el("p", "zusatz", zusatz(t(x.art), x.a.status)),
      ...x.teile.map(teil => el("div", "wahlteil", teil.teil.name ? el("h3", null, text(teil.teil.name)) : null, el("p", "wert", werte(teil)), teil.zusatz ? el("p", "zusatz", teil.zusatz) : null, ...teil.belege())),
      x.hinweis ? el("p", "zusatz", text(x.hinweis)) : "", link(t("zumProfil"), profilseite(x.id), "knopf"));
  }
  function waehlen(id) {
    gewaehlt = id;
    merken("anlage", id);
    zeichnen();
  }
  const umschalter = el("div", "stufen");
  umschalter.setAttribute("role", "group");
  umschalter.setAttribute("aria-label", t("messgroesse"));
  const knoepfe = Object.keys(GROESSEN).map(id => {
    const knoten = el("button", null, t(id));
    knoten.type = "button";
    knoten.addEventListener("click", () => { groesse = id; merken("groesse", id); zeichnen(); });
    umschalter.append(knoten);
    return [id, knoten];
  });
  function bereichsgrenzen(b) {
    if (b.von && b.bis) return spanne([b.von, b.bis]).join(` ${t("bis")} `);
    // Am offenen Ende gilt „über“ oder „unter“; Frequenz und Energie laufen der Wellenlänge entgegen.
    const laenger = !b.von;
    return `${t(laenger === (groesse === "wellenlaenge") ? "ueber" : "unter")} ${spanne([b.von || b.bis])[0]}`;
  }
  const bereichsliste = el("div");
  function zeichnen() {
    for (const [id, knoten] of knoepfe) knoten.setAttribute("aria-pressed", id === groesse);
    for (const x of anlagen) {
      const knoten = zeilen.get(x.id);
      knoten.setAttribute("aria-pressed", x.id === gewaehlt);
      knoten.setAttribute("aria-label", `${x.a.name}: ${x.teile.map(mitName).join("; ")}`);
    }
    achseZeichnen();
    karteZeichnen();
    alleWerte.replaceChildren(liste(anlagen.map(x => zeile(link(x.a.name, profilseite(x.id)), el("span", "zeilen", ...x.teile.map(teil => el("span", null, mitName(teil)))), zusatz(t(x.art), x.teile.some(y => y.teil.geplant) && t("planwert"))))));
    bereichsliste.replaceChildren(liste(S.bereiche.map(b => zeile(text(b.name), bereichsgrenzen(b), "", null))));
    bereichsliste.querySelectorAll("dd").forEach((dd, i) => dd.append(...belege(S.bereiche[i].belege)));
  }

  // ---------- Zusammensetzen ----------
  abschnitt("band", t("spektrumBand"), umschalter, bandfeld(band, t("spektrum")),
    el("p", "fuss", marke("empfaengt", "empfaengt"), marke("erzeugt", "erzeugt"), marke("empfaengt geplant", "planwert"), marke("stillgelegt", "stillgelegt")),
    el("p", "zusatz", t("spektrumGrenze")));
  abschnitt("werte", t("alleWerte"), el("p", "zusatz", t("gerundet")), alleWerte);
  abschnitt("bereiche", t("bereiche"), el("p", null, t("bereicheHinweis")), bereichsliste);
  abschnitt("fehlt", t("nichtImBand"), el("p", null, t("spektrumFehlt")));
  abschnitt("offen", t("offenes"), offenes());
  abschnitt("quellen", t("quellen"), el("p", "zusatz", t("spektrumQuellen")), quellenliste());
  zeichnen();
  return { blatt, titel: t("spektrumTitel"), hinweis: t("spektrumHinweis"), geprueftAm: S.geprueftAm };
};
