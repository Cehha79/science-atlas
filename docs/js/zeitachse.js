// Zeitachse: eine Zeile je Anlage mit Bau, Betrieb, Ende und Entdeckungen, dazu eine zweite Ansicht mit verschobenen Terminen.
// Die Adresse merkt sich Ansicht und Zeile (zeitachse.html?ansicht=termine&zeile=elt-erstes-licht). Die gemeinsamen Teile stehen in js/band.js.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { profilseite, themenseite, zeitseite, text } = window.Sprache;
  const { el, datum } = window.Hilfen;
  const { adresse, karte, merken, massstab, linien, knopfzeile, bandfeld, marke, seite } = window.Band;
  const B = window.Bestand, Z = window.FORSCHUNG_ZEITACHSE;
  const blatt = window.Blatt(Z), { link, zeile, liste, abschnitt, offenes, zusatz } = blatt;
  const ansicht = adresse.get("ansicht") === "termine" ? "termine" : "betrieb";

  // Ein Datum als Jahreszahl mit Bruchteil. Fehlt der Tag oder der Monat, gilt die Mitte des Zeitraums.
  function jahr(wert) {
    const [j, m, d] = wert.split("-").map(Number);
    return j + (m ? (m - 1 + (d ? (d - 0.5) / 31 : 0.5)) / 12 : 0.5);
  }
  const STAND = jahr(Z.geprueftAm);

  // ---------- Daten ----------
  // Ein Ereignis des Profils, benannt als "art datum"; betrieb kann auch auf eine Angabe zeigen.
  function ereignis(a, ref) {
    if (!ref) return null;
    if (ref.feld) {
      const angabe = ref.feld.split(".").reduce((o, k) => o[k], a.daten);
      return { datum: ref.datum, text: angabe.wert, stelle: angabe };
    }
    const [art, tag] = ref.split(" "), e = a.daten.ereignisse.find(x => x.art === art && x.datum === tag);
    return { datum: e.datum, text: e.text, stelle: e };
  }
  function plan(a, meilenstein, ziel) {
    const p = a.daten.planung.find(x => x.meilenstein === meilenstein && x.ziel === ziel);
    return { datum: p.ziel, wort: text(p.zielText) || datum(p.ziel), text: p.was, stand: p.standDerAngabe, stelle: p };
  }
  const belege = (a, x) => window.Blatt(a.daten).belege([x.stelle]);
  const mitWort = x => x && { ...x, wort: datum(x.datum) };

  const ansichten = {
    betrieb: () => Z.anlagen.map(x => {
      const a = B.anlage(x.id);
      const [bau, fertig, betrieb, pause, ende] = ["bau", "fertig", "betrieb", "pause", "ende"].map(k => mitWort(ereignis(a, x[k])));
      return { id: x.id, a, bau, fertig, betrieb, pause, ende, plan: x.plan && plan(a, ...x.plan.split(" ")), hinweis: x.hinweis, entdeckungen: a.daten.ereignisse.filter(e => e.art === "entdeckung") };
    }),
    termine: () => Z.termine.map(x => {
      const a = B.anlage(x.anlage);
      // Ein Ziel kann zu einem anderen Meilenstein gehören; dann steht dessen Name davor.
      const ziele = x.ziele.map(z => plan(a, ...(z.includes(" ") ? z.split(" ") : [x.meilenstein, z])));
      return { id: `${x.anlage}-${x.meilenstein}`, a, name: text(x.name), ziele, erreicht: mitWort(ereignis(a, x.erreicht)) };
    })
  };
  const eintraege = ansichten[ansicht]();

  // ---------- Band ----------
  const [VON, BIS] = ansicht === "betrieb" ? [1958, 2042] : [1992, 2049];
  const { ort, stueck } = massstab(x => (x - VON) / (BIS - VON) * 100);
  const JAHRE = [];
  for (let j = Math.ceil(VON / 10) * 10; j < BIS; j += 10) JAHRE.push(j);
  const achse = () => el("div", "b-spur b-achse", ...JAHRE.map(j => stueck("b-strich", j, 0, String(j))));

  function betriebsspur(x) {
    const farbe = x.a.gruppe, teile = [];
    const balken = (klasse, von, bis) => teile.push(stueck(`b-balken ${farbe} ${klasse}`, von, bis));
    const geplant = x.plan && jahr(x.plan.datum);
    if (x.bau) balken("bauzeit", jahr(x.bau.datum), x.fertig ? jahr(x.fertig.datum) : x.betrieb ? jahr(x.betrieb.datum) : STAND);
    if (x.betrieb) balken("", jahr(x.betrieb.datum), x.ende ? jahr(x.ende.datum) : x.pause ? jahr(x.pause.datum) : STAND);
    if (x.pause) balken("bauzeit", jahr(x.pause.datum), STAND);
    if (x.ende) balken("nachher", jahr(x.ende.datum), STAND);
    if (geplant) x.bau ? balken("vorhaben", STAND, geplant) : balken("vorhaben einzeln", geplant);
    return [...teile, ...x.entdeckungen.map(e => stueck(`b-punkt ${e.sicherheit}`, jahr(e.datum)))];
  }
  function terminspur(x) {
    const alle = [...x.ziele, x.erreicht].filter(Boolean).map(y => jahr(y.datum));
    return [
      stueck(`b-strecke ${x.a.gruppe}`, Math.min(...alle), Math.max(...alle)),
      ...x.ziele.map((y, i) => stueck(`b-ziel ${x.a.gruppe}${i === x.ziele.length - 1 ? " zuletzt" : ""}`, jahr(y.datum))),
      x.erreicht && stueck("b-punkt bestaetigt", jahr(x.erreicht.datum))
    ].filter(Boolean);
  }
  // Der Text einer Zeile für die Liste unten und für Vorleseprogramme
  const TEILE = ["bau", "betrieb", "pause", "ende"], WORTE = { bau: "bau", betrieb: "betrieb", pause: "umbauSeit", ende: "ende" };
  const satz = x => (ansicht === "betrieb"
    ? [...TEILE.filter(k => x[k]).map(k => `${t(WORTE[k])}: ${x[k].wort}`), x.plan && `${t("geplanterStart")}: ${x.plan.wort}`, x.entdeckungen.length && `${t("entdeckungen")}: ${x.entdeckungen.length}`]
    : [`${t("geplanteTermine")}: ${x.ziele.map(y => y.wort).join(" → ")}`, x.erreicht && `${t("erreicht")}: ${x.erreicht.wort}`]).filter(Boolean);

  const zeilen = new Map(), band = el("div", `band ${ansicht}`);
  linien(band, JAHRE.map(ort), ort(STAND));
  for (const thema of B.themen) {
    const eigene = eintraege.filter(x => x.a.thema === thema);
    if (!eigene.length) continue;
    band.append(el("div", "b-zeile b-kopf b-gruppe", el("h3", "b-name", thema.titel), achse()));
    for (const x of eigene) {
      const spur = el("span", "b-spur", ...(ansicht === "betrieb" ? betriebsspur(x) : terminspur(x)));
      const knoten = knopfzeile(x.name ? [x.a.name, el("small", null, x.name)] : x.a.name, spur, () => waehlen(x.id));
      knoten.setAttribute("aria-label", `${[x.a.name, x.name].filter(Boolean).join(", ")}: ${satz(x).join("; ")}`);
      zeilen.set(x.id, knoten);
      band.append(knoten);
    }
  }

  // ---------- Auswahl rechts ----------
  let gewaehlt = zeilen.has(adresse.get("zeile")) ? adresse.get("zeile") : "";
  const wahlteil = (a, titel, x, dazu) => el("div", "wahlteil", el("h3", null, titel), el("p", "wert", x.wort), el("p", null, text(x.text)), dazu ? el("p", "zusatz", dazu) : null, ...belege(a, x));
  const angabeVom = x => (x.stand ? `${t("angabeVom")} ${datum(x.stand)}` : t("angabeOhneDatum"));
  function zeichnen() {
    for (const [id, knoten] of zeilen) knoten.setAttribute("aria-pressed", id === gewaehlt);
    const x = eintraege.find(y => y.id === gewaehlt);
    if (!x) return karte.replaceChildren(el("h2", null, t("auswahl")), el("p", "zusatz", t("zeitWaehle")));
    const { a } = x, letztes = x.ziele && x.ziele.at(-1);
    const inhalt = ansicht === "betrieb"
      ? [
        ...TEILE.filter(k => x[k]).map(k => wahlteil(a, t(WORTE[k]), x[k])),
        x.plan && wahlteil(a, t("geplanterStart"), x.plan, angabeVom(x.plan)),
        x.hinweis && el("p", "zusatz", text(x.hinweis)),
        x.entdeckungen.length && el("details", "wahlteil", el("summary", null, `${t("entdeckungen")}: ${x.entdeckungen.length}`), el("ul", "punkte", ...x.entdeckungen.map(e => el("li", null, `${datum(e.datum)}: ${text(e.text)}`, e.sicherheit === "bestaetigt" ? null : el("div", "zusatz", t(e.sicherheit === "umstritten" ? "umstritten" : "vorlaeufigesErgebnis"))))))
      ]
      : [
        ...x.ziele.map((y, i) => wahlteil(a, t(i ? "danachGeplant" : "zuerstGeplant"), y, angabeVom(y))),
        x.erreicht ? wahlteil(a, t("erreicht"), x.erreicht) : jahr(letztes.datum) < STAND && el("p", "zusatz", t("nichtBelegtErreicht"))
      ];
    karte.replaceChildren(el("h2", null, a.name), el("p", "zusatz", zusatz(x.name, a.status)), ...inhalt.filter(Boolean), link(t("zumProfil"), profilseite(a.id), "knopf"));
  }
  function waehlen(id) {
    gewaehlt = id;
    merken("zeile", id);
    zeichnen();
  }
  zeichnen();

  // ---------- Abschnitte ----------
  const punkt = (klasse, wort) => el("span", null, el("i", klasse), t(wort));
  const legende = ansicht === "betrieb"
    ? [marke("bauzeit", "bauzeit"), marke("", "betrieb"), marke("vorhaben", "geplant"), marke("nachher", "nachEnde"), punkt("b-punkt bestaetigt", "entdeckung"), punkt("b-punkt vorlaeufig", "vorlaeufigesErgebnis"), punkt("b-punkt umstritten", "umstritten")]
    : [punkt("b-ziel", "geplanterTermin"), punkt("b-ziel zuletzt", "letzterTermin"), punkt("b-punkt bestaetigt", "erreicht")];
  const eigene = ansicht === "betrieb" ? "zeit" : "termine";
  abschnitt("band", t(`${eigene}Band`), bandfeld(band, t(`${eigene}Titel`)), el("p", "fuss", ...legende),
    el("p", "zusatz", `${t("zeitLinie", { tag: datum(Z.geprueftAm) })} ${t(`${eigene}Grenze`)}`));
  abschnitt("liste", t("alleTermine"), liste(eintraege.map(x => zeile(link(x.a.name, profilseite(x.a.id)), el("span", "zeilen", x.name ? el("strong", null, x.name) : null, ...satz(x).map(s => el("span", null, s))), x.hinweis ? text(x.hinweis) : "", null))));
  if (ansicht === "betrieb") {
    // Entdeckungen der Themen vor 1960, also vor der ältesten Anlage im Band
    const frueher = B.themen.flatMap(thema => thema.daten.entdeckungen.filter(e => jahr(e.datum) < 1960).map(e => ({ thema, e }))).sort((x, y) => jahr(x.e.datum) - jahr(y.e.datum));
    abschnitt("vorgeschichte", t("vorgeschichte"), el("p", null, t("vorgeschichteHinweis")),
      liste(frueher.map(({ thema, e }) => window.Blatt(thema.daten).zeile(datum(e.datum), text(e.text), link(thema.titel, themenseite(thema.id)), e))));
    abschnitt("offen", t("offenes"), offenes());
  }
  abschnitt("quellen", t("quellen"), el("p", null, t("zeitQuellen")));

  seite("zeitachse", [["betrieb", "zeitTitelKurz", zeitseite("betrieb")], ["termine", "termineTitel", zeitseite("termine")]], ansicht,
    { blatt, titel: t(`${eigene}Titel`), hinweis: t(`${eigene}Hinweis`), geprueftAm: Z.geprueftAm });
  // Ist das Band breiter als der Bildschirm, steht der Stand der Daten zu Beginn bei zwei Dritteln der sichtbaren Breite.
  const feld = band.parentElement;
  feld.scrollLeft = band.offsetWidth * ort(STAND) / 100 - feld.clientWidth * 2 / 3;
})();
