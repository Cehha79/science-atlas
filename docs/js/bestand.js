// Bestand: führt Themen, Profile, Standorte und Punkte aus daten/ zu einer Liste der Anlagen zusammen.
window.Bestand = (() => {
  "use strict";
  const { t, waehle, FELDER, KURZNAMEN, LAENDER } = window.Texte;
  const { jetzt, text } = window.Sprache;
  const { datum, angabe, laenge } = window.Hilfen;

  // Reihenfolge und Gruppen der Themen nach ENTSCHEIDUNGEN.md, Abschnitt Gliederung.
  const GRUPPEN = [
    { id: "himmel", themen: ["RADIOTELESKOPE", "OPTISCHE_TELESKOPE", "GRAVITATIONSWELLEN", "NEUTRINOS"] },
    { id: "materie", themen: ["BESCHLEUNIGER", "LICHTQUELLEN", "FUSION", "UNTERGRUNDLABORE"] }
  ];
  const STATUS = ["in-betrieb", "im-umbau", "im-bau", "genehmigt", "vorgeschlagen", "stillgelegt", "abgebrochen"];

  // Form und Maß für den Größenvergleich: [Form, Weg zur Angabe im Profil, Umrechnung in Meter, Bezeichnung]
  const FORMEN = {
    lhc: ["ring", "abmessungen.umfang", 1, "umfang"],
    tevatron: ["ring", "abmessungen.umfang", 1000, "umfang"],
    superkekb: ["ring", "abmessungen.umfangGenau", 1000, "umfang"],
    "spring-8": ["ring", "abmessungen.umfangRing", 1, "umfang"],
    sirius: ["ring", "abmessungen.umfangRing", 1, "umfang"],
    nica: ["ring", "abmessungen.umfang", 1, "umfang"],
    bepc2: ["ring", "abmessungen.umfang", 1, "umfang"],
    sesame: ["ring", "abmessungen.umfangRing", 1, "umfang"],
    "einstein-teleskop": ["dreieck", "abmessungen.armlaengeDreieck", 1000, "jeSeite"],
    ligo: ["winkel", "abmessungen.armlaenge", 1000, "jeArm"],
    "ligo-india": ["winkel", "abmessungen.armlaenge", 1000, "jeArm"],
    virgo: ["winkel", "abmessungen.armlaenge", 1000, "jeArm"],
    kagra: ["winkel", "abmessungen.armlaenge", 1000, "jeArm"],
    alma: ["kreis", "abmessungen.groessterAbstand", 1000, "antennenabstand"],
    "european-xfel": ["strecke", "abmessungen.laengeAnlage", 1000, "laenge"],
    fast: ["kreis", "abmessungen.durchmesser", 1, "durchmesser"],
    arecibo: ["kreis", "abmessungen.durchmesser", 1, "durchmesser"]
  };

  // Höhe über dem Meer oder Tiefe unter der Oberfläche: [Art, Weg zur Angabe, Wert in Metern, falls die Angabe ein Text ist]
  const LAGEN = {
    alma: ["hoehe", "lage.hoeheUeberMeer"], keck: ["hoehe", "lage.hoeheUeberMeer"], dag: ["hoehe", "lage.hoeheUeberMeer"],
    elt: ["hoehe", "lage.hoeheUeberMeer"], rubin: ["hoehe", "lage.hoeheUeberMeer"], vlt: ["hoehe", "lage.hoeheUeberMeer"],
    auger: ["hoehe", "lage.hoehe", 1400], fast: ["hoehe", "lage.hoeheUeberMeer"],
    superkekb: ["tiefe", "lage.tiefe"], "european-xfel": ["tiefe", "lage.tiefeTunnel", 38], lhc: ["tiefe", "lage.tiefe"],
    kagra: ["tiefe", "lage.tiefe"], "einstein-teleskop": ["tiefe", "lage.tiefe", 250], juno: ["tiefe", "lage.tiefe"],
    superk: ["tiefe", "lage.tiefe"], kamioka: ["tiefe", "lage.tiefe"], gransasso: ["tiefe", "lage.tiefe"], surf: ["tiefe", "lage.tiefe"],
    snolab: ["tiefe", "lage.tiefe"], jinping: ["tiefe", "lage.tiefe"], icecube: ["tiefe", "lage.tiefe", 2450], km3net: ["tiefe", "lage.tiefeArca", 3500]
  };

  const namen = new Intl.DisplayNames([jetzt], { type: "region" });
  const land = kuerzel => (LAENDER[kuerzel] ? waehle(LAENDER[kuerzel]) : namen.of(kuerzel));
  const hole = (start, weg) => weg.split(".").reduce((o, k) => (o ? o[k] : undefined), start);

  const themen = GRUPPEN.flatMap(gruppe => gruppe.themen.map(name => {
    const quelle = window["FORSCHUNG_" + name];
    return { id: quelle.thema.id, schluessel: name, gruppe: gruppe.id, titel: text(quelle.thema.name), daten: quelle.thema, profile: quelle.profile };
  }));
  const anlagen = themen.flatMap(thema => thema.profile.map(daten => {
    const orte = window.FORSCHUNG_STANDORTE.filter(s => s.anlage === daten.id && window.FORSCHUNG_ORTE[s.id])
      .map(s => ({ id: s.id, name: text(s.name), breite: window.FORSCHUNG_ORTE[s.id][0], laenge: window.FORSCHUNG_ORTE[s.id][1] }));
    const [form, formWeg, faktor, masswort] = FORMEN[daten.id] || [];
    const [lageArt, lageWeg, ersatz] = LAGEN[daten.id] || [];
    const lageAngabe = lageWeg && hole(daten, lageWeg);
    const voll = text(daten.name);
    return {
      id: daten.id, name: waehle(KURZNAMEN[daten.id]) || voll, voll, thema, gruppe: thema.gruppe,
      status: t(daten.status), statusId: daten.status, land: daten.land, laender: daten.land.map(land), daten, orte,
      form: form && { art: form, meter: hole(daten, formWeg).wert * faktor, wort: t(masswort) },
      lage: lageAngabe && { art: lageArt, meter: ersatz || lageAngabe.wert }
    };
  }));
  const anlage = id => anlagen.find(a => a.id === id);
  const laenderText = a => (a.land.length > 3 ? t("laenderZahl", { n: a.land.length }) : a.laender.join(", "));

  // Kennzahlen eines Profils; fehlende Felder fallen weg, gleiche Titel erscheinen nur einmal.
  function fakten(a) {
    const liste = [];
    for (const [weg, titel] of Object.entries(FELDER)) {
      const eintrag = hole(a.daten, weg), wort = waehle(titel);
      if (!eintrag || eintrag.wert === undefined || liste.some(f => f.titel === wort)) continue;
      liste.push({ titel: wort, text: angabe(eintrag), zusatz: text(eintrag.zaehlweise), stand: eintrag.stand ? datum(eintrag.stand) : "", quelle: a.daten.quellen.find(q => q.id === eintrag.quelle) });
    }
    return liste;
  }
  const masstext = a => `${a.form.wort} ${laenge(a.form.meter)}`;

  return { GRUPPEN, STATUS, themen, anlagen, anlage, land, laenderText, fakten, masstext };
})();
