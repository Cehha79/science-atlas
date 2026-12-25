// Bausteine der Seiten mit langem Inhalt (Profilseite, Themenseite): Zeilen mit Beleg, Abschnitte, Quellenliste und Inhaltsspalte.
// daten ist ein Profil oder ein Thema; seine Liste quellen löst die Kennungen der Belege auf.
window.Blatt = daten => {
  "use strict";
  const { t } = window.Texte;
  const { jetzt, text } = window.Sprache;
  const { el, verweis, datum, angabe } = window.Hilfen;
  const { STATUS } = window.Bestand;
  const sprachnamen = new Intl.DisplayNames([jetzt], { type: "language" });
  const quelle = id => daten.quellen.find(q => q.id === id);

  function link(wort, adresse, klasse) {
    const knoten = el("a", klasse, wort);
    knoten.href = adresse;
    return knoten;
  }
  // Der Beleg ist zugeklappt: Sichtbar ist die Quelle, dahinter stehen Wortlaut, Übersetzung und Link.
  // Mehrere Stellen derselben Quelle stehen in einem Beleg, gleiche Stellen nur einmal.
  function belege(stellen) {
    return [...new Set(stellen.map(x => x.quelle))].map(id => {
      const q = quelle(id), eigene = stellen.filter(x => x.quelle === id);
      const inhalt = eigene.filter((x, i) => eigene.findIndex(y => y.beleg === x.beleg) === i).flatMap(x => {
        const zitat = el("blockquote", null, x.beleg);
        zitat.lang = q.sprache;
        return [zitat, x.belegUebersetzung && jetzt !== q.sprache ? el("p", null, t("eigeneUebersetzung"), " ", text(x.belegUebersetzung)) : null];
      });
      return el("details", "beleg", el("summary", null, `${t("beleg")}: ${text(q.name)}`), ...inhalt, el("p", null, verweis(t("quelleOeffnen"), q.url)));
    });
  }
  // Der Wert einer Angabe kann auch ein Datum oder ein Status sein.
  function wert(x) {
    if (typeof x.wert !== "string") return angabe(x);
    if (STATUS.includes(x.wert)) return t(x.wert);
    return /^\d{4}(-\d\d){0,2}$/.test(x.wert) ? datum(x.wert) : angabe(x);
  }
  // Eine Zeile: links der Titel, rechts der Wert mit Zusatz und einem oder mehreren Belegen.
  function zeile(titel, inhalt, zusatz, x) {
    return el("div", "angabe", el("dt", null, titel), el("dd", null, el("div", "wert", inhalt), zusatz ? el("div", "zusatz", zusatz) : null, ...belege([x || []].flat())));
  }
  const liste = zeilen => el("dl", "angabenliste", ...zeilen);
  const zusatz = (...teile) => teile.filter(Boolean).join(" · ");
  const stand = x => (x.stand ? `${t("stand")} ${datum(x.stand)}` : "");
  const aufzaehlung = eintraege => el("ul", "punkte", ...eintraege.map(x => el("li", null, ...[x].flat())));
  // Unterabschnitt; ohne Zeilen fällt er weg.
  const teil = (titel, zeilen) => (zeilen.length ? [titel && el("h3", null, titel), liste(zeilen)] : []);

  const abschnitte = [];
  function abschnitt(id, titel, ...inhalt) {
    const da = inhalt.flat().filter(Boolean);
    if (!da.length) return;
    const knoten = el("section", "abschnitt", el("h2", null, titel), ...da);
    knoten.id = id;
    abschnitte.push({ id, titel, knoten });
  }

  // Widersprüche zwischen Quellen und Punkte ohne Beleg
  const offenes = () => [
    daten.widersprueche.length ? [el("h3", null, t("widersprueche")), aufzaehlung(daten.widersprueche.map(w => [text(w.text),
      el("div", "zusatz", ...w.angaben.flatMap((x, i) => [i ? " · " : "", `${wert(x)}: `, verweis(text(quelle(x.quelle).name), quelle(x.quelle).url)]))]))] : [],
    daten.offen.length ? [el("h3", null, t("nichtBelegt")), aufzaehlung(daten.offen.map(text))] : []
  ].flat();
  const quellenliste = () => [1, 2, 3].flatMap(rang => {
    const treffer = daten.quellen.filter(q => q.rang === rang);
    return treffer.length ? [el("h3", null, t("rang" + rang)), aufzaehlung(treffer.map(q => [verweis(text(q.name), q.url), el("div", "zusatz", zusatz(sprachnamen.of(q.sprache), stand(q)))]))] : [];
  });

  // Setzt Kopf und Abschnitte in die Mitte und den Inhalt in die Spalte rechts.
  function zusammensetzen(buehne, tafel, kopf, ...rechts) {
    buehne.append(kopf, ...abschnitte.map(x => x.knoten));
    const inhalt = el("nav", "inhalt", el("h2", null, t("aufDieserSeite")));
    inhalt.setAttribute("aria-label", t("aufDieserSeite"));
    const eintraege = new Map(abschnitte.map(x => [x.id, link(x.titel, "#" + x.id)]));
    inhalt.append(...eintraege.values());
    tafel.append(inhalt, ...rechts);

    // Der Abschnitt, der gerade oben steht, ist im Inhalt markiert.
    function markieren() {
      const oben = innerWidth > 1100 ? buehne.getBoundingClientRect().top : 0;
      const amEnde = innerWidth > 1100 && buehne.scrollTop + buehne.clientHeight >= buehne.scrollHeight - 2;
      const dort = amEnde ? abschnitte.at(-1) : abschnitte.filter(x => x.knoten.getBoundingClientRect().top <= oben + 120).at(-1) || abschnitte[0];
      for (const [id, knoten] of eintraege) id === dort.id ? knoten.setAttribute("aria-current", "true") : knoten.removeAttribute("aria-current");
      // Auf schmalen Bildschirmen ist der Inhalt eine waagerechte Reihe: Der markierte Eintrag rückt ins Bild.
      inhalt.scrollLeft = eintraege.get(dort.id).offsetLeft - inhalt.offsetLeft - 16;
    }
    buehne.addEventListener("scroll", markieren, { passive: true });
    addEventListener("scroll", markieren, { passive: true });
    // Die Abschnitte entstehen erst hier; ein Sprungziel in der Adresse wird deshalb jetzt angesteuert.
    const ziel = abschnitte.find(x => "#" + x.id === location.hash);
    if (ziel) ziel.knoten.scrollIntoView();
    markieren();
  }

  return { link, belege, wert, zeile, liste, zusatz, stand, aufzaehlung, teil, abschnitt, offenes, quellenliste, zusammensetzen };
};
