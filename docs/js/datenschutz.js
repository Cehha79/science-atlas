// Datenschutz: setzt die Texte aus daten/datenschutz.js in Abschnitte.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { startseite, text } = window.Sprache;
  const { el, verweis, datum } = window.Hilfen;
  const D = window.FORSCHUNG_DATENSCHUTZ;
  const { aufzaehlung, abschnitt, zusammensetzen } = window.Blatt({ quellen: [], widersprueche: [], offen: [] });

  for (const x of D.abschnitte) abschnitt(x.id, text(x.titel), x.absaetze.map(y => el("p", "absatz", text(y))),
    x.verweise ? aufzaehlung(x.verweise.map(y => verweis(text(y.name), y.url))) : null);
  window.Leiste(document.getElementById("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) }).markieren("datenschutz", "");
  document.title = t("profilTitel", { name: t("datenschutz") });
  document.querySelector('meta[name="description"]').content = text(D.hinweis);
  zusammensetzen(document.getElementById("datenschutz"), document.getElementById("tafel"),
    el("header", "profilkopf", el("h1", null, t("datenschutz")), el("p", "voll", text(D.hinweis)), el("p", "unter", `${t("stand")} ${datum(D.stand)}`)));
})();
