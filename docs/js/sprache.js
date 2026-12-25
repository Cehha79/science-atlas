// Sprache der Seite: Deutsch, Englisch oder Türkisch. Steht im Kopf der Seite vor allen anderen Skripten.
// Die Adresse bestimmt die Sprache (?sprache=en). Fehlt die Angabe, gilt die Sprache des Browsers, sonst Englisch (Entscheidung 24).
// Im Browser wird nichts gespeichert.
window.Sprache = (() => {
  "use strict";
  const ALLE = [["de", "Deutsch"], ["en", "English"], ["tr", "Türkçe"]];
  const gibt = s => ALLE.some(([id]) => id === s);
  const jetzt = [new URLSearchParams(location.search).get("sprache"), navigator.language.slice(0, 2)].find(gibt) || "en";
  document.documentElement.lang = jetzt;
  // Beim Wechsel bleiben die übrigen Angaben der Adresse und die Auswahl hinter dem # erhalten.
  function adresse(sprache) {
    const werte = new URLSearchParams(location.search);
    werte.set("sprache", sprache);
    return `?${werte}${location.hash}`;
  }
  // Verweise auf andere Seiten des Atlas; die Sprache geht mit.
  const startseite = (raute = "") => `index.html?sprache=${jetzt}${raute ? "#" + raute : ""}`;
  const profilseite = id => `anlage.html?id=${id}&sprache=${jetzt}`;
  const themenseite = id => `thema.html?id=${id}&sprache=${jetzt}`;
  const glossarseite = (begriff = "") => `glossar.html?sprache=${jetzt}${begriff ? "#" + begriff : ""}`;
  const skalenseite = (ansicht = "spektrum") => `skalen.html?sprache=${jetzt}&ansicht=${ansicht}`;
  const zeitseite = (ansicht = "betrieb") => `zeitachse.html?sprache=${jetzt}&ansicht=${ansicht}`;
  const ereignisseite = (station = "") => `zusammenspiel.html?sprache=${jetzt}${station ? "&station=" + station : ""}`;
  const besuchsseite = () => `besuch.html?sprache=${jetzt}`;
  const methodikseite = () => `methodik.html?sprache=${jetzt}`;
  const datenschutzseite = () => `datenschutz.html?sprache=${jetzt}`;
  // Hochzahlen stehen in den Daten als 10^-9 oder fb^-1.
  const HOCH = { "-": "\u207b", 0: "\u2070", 1: "\u00b9", 2: "\u00b2", 3: "\u00b3", 4: "\u2074", 5: "\u2075", 6: "\u2076", 7: "\u2077", 8: "\u2078", 9: "\u2079" };
  const hochzahlen = wort => wort.replace(/\^(-?\d+)/g, (_, ziffern) => [...ziffern].map(z => HOCH[z]).join(""));
  // Die Lücke zwischen Tausendern bricht nicht um: 206 265 bleibt in einer Zeile.
  const luecken = wort => wort.replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0");
  // Nimmt aus einem dreisprachigen Feld den passenden Text; einfache Texte bleiben, wie sie sind.
  const text = feld => hochzahlen(luecken(String((feld && typeof feld === "object" ? feld[jetzt] || feld.de : feld) || "")));
  return { ALLE, jetzt, adresse, startseite, profilseite, themenseite, glossarseite, skalenseite, zeitseite, ereignisseite, besuchsseite, methodikseite, datenschutzseite, text };
})();
