// Rahmen aller Seiten: Seitenleiste mit Name, Überblick, den beiden Themengruppen, Vergleichen und Dazu; Kopfzeile mit Pfad und Sprachwahl; Fußzeile.
// ziele.ansicht(id) und ziele.thema(id) liefern je Eintrag eine Adresse (Verweis) oder eine Funktion (Knopf).
window.Leiste = (knoten, ziele) => {
  "use strict";
  const { t } = window.Texte;
  const { ALLE, jetzt, adresse, startseite, glossarseite, skalenseite, zeitseite, ereignisseite, besuchsseite, methodikseite, datenschutzseite } = window.Sprache;
  const { el, symbol } = window.Hilfen;
  const B = window.Bestand;
  // Steigt, wenn sich Aufbau oder Funktionen der Website ändern.
  const SEITENVERSION = 1;
  const ansichten = new Map(), themen = new Map(), eintraege = el("div", "eintraege");
  let ziel = eintraege;
  const marke = el("a", "name", "Science Atlas");
  marke.href = typeof ziele.thema("") === "string" ? startseite() : "#";
  knoten.setAttribute("aria-label", t("navigation"));
  knoten.append(marke, eintraege);

  function punkt(titel, zeichen, anzahl, wohin) {
    const verweis = typeof wohin === "string";
    const eintrag = el(verweis ? "a" : "button", "punkt", symbol(zeichen), titel, anzahl === undefined ? null : el("span", "zahl", String(anzahl)));
    if (verweis) eintrag.href = wohin;
    else { eintrag.type = "button"; eintrag.addEventListener("click", wohin); }
    ziel.append(eintrag);
    return eintrag;
  }
  // Jede Gruppe hat eine Überschrift und eine Farbe: himmel und materie wie auf der Karte, alles Übrige werkzeug.
  function gruppe(titel, farbe, fuellen) {
    ziel = el("section", `leistengruppe ${farbe}`, el("h2", null, titel));
    eintraege.append(ziel);
    fuellen();
  }
  gruppe(t("ueberblick"), "werkzeug", () => {
    for (const [id, wort] of [["karte", "zeigeKarte"], ["schnitt", "zeigeSchnitt"]]) ansichten.set(id, punkt(t(wort), id, B.anlagen.length, ziele.ansicht(id)));
  });
  for (const x of B.GRUPPEN) gruppe(t(x.id), x.id, () => {
    B.themen.filter(y => y.gruppe === x.id).forEach(y => themen.set(y.id, punkt(y.titel, y.id, y.profile.length, ziele.thema(y.id))));
  });
  gruppe(t("vergleichen"), "werkzeug", () => {
    ansichten.set("skalen", punkt(t("skalen"), "spektrum", undefined, skalenseite()));
    ansichten.set("zeitachse", punkt(t("zeitachse"), "zeitachse", undefined, zeitseite()));
    ansichten.set("zusammenspiel", punkt(t("zusammenspiel"), "zusammenspiel", undefined, ereignisseite()));
  });
  gruppe(t("dazu"), "werkzeug", () => {
    ansichten.set("besuch", punkt(t("besuch"), "besuch", undefined, besuchsseite()));
    ansichten.set("glossar", punkt(t("glossar"), "glossar", undefined, glossarseite()));
    ansichten.set("methodik", punkt(t("methodik"), "methodik", undefined, methodikseite()));
  });
  const sprachwahl = el("div", "sprachwahl");
  sprachwahl.setAttribute("role", "group");
  sprachwahl.setAttribute("aria-label", t("sprache"));
  for (const [id, name] of ALLE) {
    const link = el("a", null, id.toUpperCase());
    link.title = name;
    link.lang = id;
    link.setAttribute("aria-label", name);
    link.href = adresse(id);
    link.addEventListener("click", () => { link.href = adresse(id); });
    if (id === jetzt) link.setAttribute("aria-current", "true");
    sprachwahl.append(link);
  }
  const leistenfuss = el("p", "leistenfuss", t("projekt"));
  knoten.append(leistenfuss);

  // ---------- Kopfzeile und Fußzeile ----------
  // Aufbau wie bei KI/AI-Netz, Netz-Atlas und Telco Atlas. Beide bleiben stehen, gescrollt wird dazwischen.
  const pfad = el("p", "pfad");
  knoten.after(el("div", "seitenkopf", pfad, sprachwahl));
  const verweise = el("nav", null, ...[
    [t("datenschutz"), datenschutzseite()],
    [t("impressum"), "https://mika-tec.com/impressum.html"],
    [t("kontakt"), "https://mika-tec.com/kontakt.html"],
    [t("feedback"), "mailto:info@mika-tec.com?subject=Feedback%20zu%20Science%20Atlas"],
    [t("spenden"), "https://paypal.me/mikatec"],
    ["MikaTec", "https://www.mika-tec.com"]
  ].map(([wort, wohin]) => {
    const link = el("a", null, wort);
    link.href = wohin;
    if (wohin.startsWith("https:")) { link.target = "_blank"; link.rel = "noopener"; }
    return link;
  }));
  verweise.setAttribute("aria-label", t("fussVerweise"));
  ansichten.set("datenschutz", verweise.firstChild);
  knoten.parentElement.append(el("footer", "seitenfuss", el("span", null, `Science Atlas · ${t("seitenversion")} ${SEITENVERSION}`), verweise));

  // name: die Anlage der Profilseite; im Pfad steht sie hinter ihrem Thema.
  function markieren(ansicht, thema, name) {
    const setze = (eintrag, an) => (an ? eintrag.setAttribute("aria-current", "true") : eintrag.removeAttribute("aria-current"));
    for (const [id, eintrag] of ansichten) setze(eintrag, id === ansicht);
    for (const [id, eintrag] of themen) setze(eintrag, id === thema);
    // Auf schmalen Bildschirmen läuft die Leiste waagerecht: Der gewählte Eintrag rückt ins Bild.
    const gewaehlt = themen.get(thema) || ansichten.get(ansicht);
    if (!gewaehlt) return;
    const wort = thema ? B.themen.find(x => x.id === thema).titel : ansicht === "datenschutz" ? t("datenschutz") : t({ karte: "zeigeKarte", schnitt: "zeigeSchnitt" }[ansicht] || ansicht);
    const eltern = name && el("a", null, wort);
    if (eltern) eltern.href = startseite(thema);
    pfad.replaceChildren(...["Science Atlas · ", eltern, eltern && " · ", el("b", null, name || wort)].filter(Boolean));
    if (!eintraege.contains(gewaehlt)) return;
    eintraege.scrollLeft = gewaehlt.offsetLeft - eintraege.offsetLeft - 16;
    // Auf niedrigen Bildschirmen läuft sie senkrecht: Verdeckt der Fuß der Leiste den Eintrag, rückt er darüber.
    const verdeckt = gewaehlt.getBoundingClientRect().bottom - leistenfuss.getBoundingClientRect().top;
    if (verdeckt > 0) knoten.scrollTop += verdeckt + 8;
  }
  return { markieren };
};
