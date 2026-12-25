// Besucherzähler GoatCounter, ohne Cookies. Läuft auf allen Seiten, aber nur auf der veröffentlichten Website, nie in lokalen Vorschauen.
// NAME ist der Name des Zählers bei goatcounter.com. Solange er leer ist, wird nichts geladen und nichts gezählt.
(() => {
  "use strict";
  const NAME = "scienceatlas";

  const lokal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (!NAME || lokal || !["http:", "https:"].includes(location.protocol)) return;
  // Gezählt werden nur Seite, Thema oder Anlage und Sprache, nicht Filter und Reglerstände. Der Weg innerhalb der Website zählt nicht als Herkunft.
  window.goatcounter = {
    path: () => {
      const alle = new URLSearchParams(location.search), nur = new URLSearchParams();
      if (alle.has("id")) nur.set("id", alle.get("id"));
      nur.set("sprache", window.Sprache.jetzt);
      return `${location.pathname}?${nur}`;
    },
    referrer: herkunft => (herkunft.startsWith(location.origin) ? "" : herkunft)
  };
  const zaehler = document.createElement("script");
  zaehler.async = true;
  zaehler.src = "https://gc.zgo.at/count.js";
  zaehler.dataset.goatcounter = `https://${NAME}.goatcounter.com/count`;
  document.body.append(zaehler);
})();
