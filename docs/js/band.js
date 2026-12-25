// Gemeinsame Teile der Seiten mit einem waagerechten Band (skalen.html, zeitachse.html): Zeilen, Hilfslinien, Auswahlkarte rechts und Kopf mit Umschalter.
// Auswahlkarte und Kopf nutzen auch zusammenspiel.html und besuch.html; dort gibt es nur eine Ansicht und deshalb keinen Umschalter.
window.Band = (() => {
  "use strict";
  const { t } = window.Texte;
  const { startseite } = window.Sprache;
  const { el, datum } = window.Hilfen;
  const hier = id => document.getElementById(id);
  const adresse = new URLSearchParams(location.search);

  // Die Karte zeigt rechts, was im Band gewählt ist.
  const karte = el("section", "wahlkarte");
  karte.setAttribute("aria-live", "polite");
  function merken(name, wert) {
    const ziel = new URL(location.href);
    wert === "" ? ziel.searchParams.delete(name) : ziel.searchParams.set(name, wert);
    history.replaceState(null, "", ziel);
  }
  // Maßstab eines Bandes: ort rechnet einen Wert in Prozent um, stueck setzt ein Teil an seinen Ort.
  const massstab = ort => ({
    ort,
    stueck(klasse, von, bis, ...inhalt) {
      const knoten = el("span", klasse, ...inhalt);
      knoten.style.left = `${ort(von)}%`;
      if (bis) knoten.style.width = `${ort(bis) - ort(von)}%`;
      return knoten;
    }
  });
  // Senkrechte Hilfslinien hinter allen Zeilen; orte sind Prozente, betont ist eine hervorgehobene Linie.
  function linien(band, orte, betont) {
    const linie = (farbe, x) => `linear-gradient(var(${farbe}), var(${farbe})) ${x}% 0 / 1px 100% no-repeat`;
    band.style.setProperty("--linien", [betont && linie("--tinte-2", betont), ...orte.map(x => linie("--rand", x))].filter(Boolean).join(", "));
  }
  // Eine wählbare Zeile. Auf schmalen Bildschirmen steht die Karte unter dem Band und rückt nach der Wahl ins Bild.
  function knopfzeile(name, spur, tun) {
    const knoten = el("button", "b-zeile", el("span", "b-name", ...[name].flat()), spur);
    knoten.type = "button";
    knoten.addEventListener("click", () => { tun(); if (innerWidth <= 1100) karte.scrollIntoView({ block: "center" }); });
    return knoten;
  }
  function bandfeld(band, wort) {
    const rahmen = el("div", "bandfeld", band);
    rahmen.tabIndex = 0;
    rahmen.setAttribute("role", "group");
    rahmen.setAttribute("aria-label", wort);
    return rahmen;
  }
  const marke = (klasse, wort) => el("span", null, el("i", `b-balken ${klasse}`), t(wort));

  // Setzt die Seite zusammen. eintrag ist der Punkt in der Leiste, ansichten sind [id, Wort, Adresse], jetzt ist die gezeigte Ansicht.
  function seite(eintrag, ansichten, jetzt, { blatt, titel, hinweis, kennzeichnung, geprueftAm }) {
    window.Leiste(hier("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) }).markieren(eintrag, "");
    const wahl = ansichten.length ? el("nav", "stufen", ...ansichten.map(([id, wort, ziel]) => {
      const knoten = blatt.link(t(wort), ziel);
      if (id === jetzt) knoten.setAttribute("aria-current", "page");
      return knoten;
    })) : null;
    if (wahl) wahl.setAttribute("aria-label", t("ansicht"));
    document.title = t("profilTitel", { name: titel });
    document.querySelector('meta[name="description"]').content = hinweis;
    const tafel = hier("tafel");
    tafel.setAttribute("aria-label", t("auswahl"));
    blatt.zusammensetzen(document.querySelector(".buehne"), tafel, el("header", "profilkopf", wahl, el("h1", null, titel), el("p", "voll", hinweis), el("p", "unter", blatt.zusatz(kennzeichnung, `${t("geprueft")} ${datum(geprueftAm)}`))));
    tafel.prepend(karte);
  }
  return { adresse, karte, merken, massstab, linien, knopfzeile, bandfeld, marke, seite };
})();
