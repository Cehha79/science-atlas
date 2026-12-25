// Ansicht „Von klein bis groß“ der Seite skalen.html: je Thema eine Zeile mit Marken bei den Dingen, die es untersucht.
// Die Adresse merkt sich das Thema (skalen.html?ansicht=groessen&thema=fusion). skala kommt aus js/band.js, der Maßstab aus js/skalen.js.
window.ANSICHTEN = window.ANSICHTEN || {};
window.ANSICHTEN.groessen = skala => {
  "use strict";
  const { t } = window.Texte;
  const { profilseite, themenseite, text } = window.Sprache;
  const { el } = window.Hilfen;
  const B = window.Bestand, G = window.FORSCHUNG_GROESSEN;
  const { adresse, karte, merken, knopfzeile, bandfeld } = skala;
  const blatt = window.Blatt(G), { link, belege, zeile, liste, abschnitt, offenes, quellenliste } = blatt;
  const ding = id => G.dinge.find(x => x.id === id);
  const hole = (daten, weg) => weg.split(".").reduce((o, k) => o[k], daten);

  // Zu jeder Marke der Grund mit Beleg: eine Entdeckung oder eine Angabe des Themas oder eines Profils.
  const themen = G.themen.map(x => {
    const thema = B.themen.find(y => y.id === x.id), daten = window["FORSCHUNG_" + thema.schluessel].thema;
    const marken = x.marken.map(m => {
      const quelle = m.profil ? B.anlage(m.profil).daten : daten;
      const angabe = m.entdeckung ? daten.entdeckungen.find(e => e.datum === m.entdeckung) : hole(quelle, m.feld);
      return { ...m, ding: ding(m.ding), grund: [m.text || angabe.text, m.dazu].filter(Boolean).map(text).join(" "), belege: () => window.Blatt(quelle).belege([angabe]) };
    });
    return { ...x, thema, marken };
  });

  // ---------- Band ----------
  // Links 10^-19 m, rechts 10^28 m. Der Maßstab zählt in Zehnerpotenzen; jede ist gleich breit.
  const { ort, stueck } = skala.massstab(-19, 28);
  const LICHTJAHR = 9.4607e15;
  const TEILSTRICHE = [[1e-15, "einFemtometer"], [1e-9, "einNanometer"], [1e-3, "einMillimeter"], [1e3, "einKilometer"], [1e9, "eineMillionKilometer"], [LICHTJAHR, "einLichtjahr"], [LICHTJAHR * 1e6, "eineMillionLichtjahre"]];
  const achse = el("div", "b-spur b-achse", ...TEILSTRICHE.map(([m, wort]) => stueck("b-strich", m, 0, t(wort))));
  // Benachbarte Namen der Vergleichszeile stehen abwechselnd auf zwei Höhen.
  const vergleich = el("div", "b-spur b-vergleich", ...G.vergleich.map((v, i) => stueck(`b-ding${i % 2 ? " tief" : ""}${v.links ? " links" : ""}`, ding(v.ding).meter, 0, text(ding(v.ding).kurz || ding(v.ding).name))));
  const band = el("div", "band", el("div", "b-zeile b-kopf b-hoch", el("span", "b-name", t("zumVergleich")), vergleich), el("div", "b-zeile b-kopf", el("span", "b-name"), achse));
  skala.linien(band, TEILSTRICHE.map(([m]) => ort(m)));
  const zeilen = new Map();
  for (const gruppe of B.GRUPPEN) {
    band.append(el("h3", null, t(gruppe.id)));
    for (const x of themen.filter(y => y.thema.gruppe === gruppe.id)) {
      const spur = el("span", "b-spur", ...x.marken.map(m => stueck(`b-marke ${gruppe.id}${m.links ? " links" : ""}`, m.ding.meter, 0, text(m.ding.name))));
      const knoten = knopfzeile(x.thema.titel, spur, () => waehlen(x.id));
      knoten.setAttribute("aria-label", `${x.thema.titel}: ${x.marken.map(m => `${text(m.ding.name)}, ${text(m.ding.anzeige)}`).join("; ")}`);
      zeilen.set(x.id, knoten);
      band.append(knoten);
    }
  }

  // ---------- Auswahl rechts ----------
  let gewaehlt = zeilen.has(adresse.get("thema")) ? adresse.get("thema") : "";
  function zeichnen() {
    for (const [id, knoten] of zeilen) knoten.setAttribute("aria-pressed", id === gewaehlt);
    const x = themen.find(y => y.id === gewaehlt);
    if (!x) return karte.replaceChildren(el("h2", null, t("auswahl")), el("p", "zusatz", t("groessenWaehle")));
    karte.replaceChildren(el("h2", null, x.thema.titel),
      ...x.marken.map(m => el("div", "wahlteil", el("h3", null, text(m.ding.name)), el("p", "wert", text(m.ding.anzeige)), el("p", null, m.grund), ...m.belege())),
      x.hinweis ? el("p", "zusatz", text(x.hinweis)) : "",
      el("h3", "wahlanlagen", t("anlagenThema")), el("p", "verweise", ...x.thema.profile.map(p => link(B.anlage(p.id).name, profilseite(p.id)))),
      link(t("themaErklaert"), themenseite(x.id), "knopf"));
  }
  function waehlen(id) {
    gewaehlt = id;
    merken("thema", id);
    zeichnen();
  }
  zeichnen();

  // ---------- Abschnitte ----------
  abschnitt("band", t("groessenBand"), bandfeld(band, t("groessenTitel")), el("p", "zusatz bandgrenze", t("groessenGrenze")));
  abschnitt("themen", t("wasThemenUntersuchen"), liste(themen.map(x => zeile(link(x.thema.titel, themenseite(x.id)), el("span", "zeilen", ...x.marken.map(m => el("span", null, `${text(m.ding.name)}: ${m.grund}`))), x.hinweis ? text(x.hinweis) : "", null))));
  const groessen = liste(G.dinge.map(d => zeile(text(d.name), text(d.anzeige), d.hinweis ? text(d.hinweis) : "", d.belege)));
  abschnitt("groessen", t("alleGroessen"), groessen);
  abschnitt("offen", t("offenes"), offenes());
  abschnitt("quellen", t("quellen"), quellenliste());
  return { blatt, titel: t("groessenTitel"), hinweis: t("groessenHinweis"), geprueftAm: G.geprueftAm };
};
