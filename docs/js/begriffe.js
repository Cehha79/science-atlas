// Verknüpft Fachbegriffe im Text der Themenseiten und Profilseiten mit dem Glossar.
// Je Abschnitt ist das erste Vorkommen unterstrichen; ein Klick öffnet ein kleines Fenster mit der Erklärung.
(() => {
  "use strict";
  const { t } = window.Texte;
  const { jetzt, glossarseite, text } = window.Sprache;
  const { el, symbol, symbolknopf } = window.Hilfen;
  const B = window.Bestand, G = window.FORSCHUNG_GLOSSAR.begriffe;
  const id = new URLSearchParams(location.search).get("id"), anlage = B.anlage(id);
  const finde = window.Wortformen(G, jetzt, anlage ? anlage.thema.id : id);
  // Überschriften, Verweise, Wortlaute der Quellen, zugeklappte Texte und das Schaubild bleiben unverändert.
  const OHNE = "a, button, summary, details, blockquote, h2, h3, svg, label, output, .g-feld, .g-lage, .g-anzeige";

  // ---------- Unterstreichen ----------
  function verknuepfe(knoten, treffer) {
    const wort = knoten.data.slice(treffer.von, treffer.bis), link = el("a", "fachwort", wort);
    link.href = glossarseite(treffer.id);
    link.dataset.begriff = treffer.id;
    link.setAttribute("aria-haspopup", "dialog");
    return link;
  }
  function markiere(abschnitt) {
    const gesehen = new Set(), gang = document.createTreeWalker(abschnitt, NodeFilter.SHOW_TEXT), knoten = [];
    while (gang.nextNode()) if (!gang.currentNode.parentElement.closest(OHNE)) knoten.push(gang.currentNode);
    for (const k of knoten) {
      const neue = finde(k.data).filter(x => !gesehen.has(x.id) && gesehen.add(x.id));
      if (!neue.length) continue;
      const teile = [];
      let ende = 0;
      for (const x of neue) {
        teile.push(k.data.slice(ende, x.von), verknuepfe(k, x));
        ende = x.bis;
      }
      k.replaceWith(...teile, k.data.slice(ende));
    }
  }
  const abschnitte = [...document.querySelectorAll(".abschnitt:not(#quellen)")];
  abschnitte.forEach(markiere);
  // Der Wechsel der Erklärstufe setzt einen neuen Text ein; dieser Abschnitt wird neu verknüpft.
  document.addEventListener("click", e => {
    if (!e.target.closest(".stufen button")) return;
    const abschnitt = e.target.closest(".abschnitt");
    schliessen();
    for (const wort of abschnitt.querySelectorAll(".fachwort")) wort.replaceWith(wort.textContent);
    abschnitt.normalize();
    markiere(abschnitt);
  });

  // ---------- Fenster ----------
  const fenster = el("div", "begriffsfenster");
  fenster.setAttribute("role", "dialog");
  fenster.tabIndex = -1;
  fenster.hidden = true;
  document.body.append(fenster);
  let offen = null;

  function oeffnen(wort) {
    const g = G.find(x => x.id === wort.dataset.begriff), mehr = el("a", "knopf", t("imGlossar"), symbol("vor"));
    mehr.href = glossarseite(g.id);
    fenster.setAttribute("aria-label", text(g.begriff));
    fenster.replaceChildren(el("div", "tafelkopf", el("h2", null, text(g.begriff)), symbolknopf("zu", t("fensterSchliessen"), () => schliessen(true))),
      el("p", null, text(g.erklaerung)), ...(g.vergleich ? [el("p", "vergleichstext", el("strong", null, `${t("eigenerVergleich")}: `), text(g.vergleich))] : []), mehr);
    fenster.hidden = false;
    // Unter dem Wort, wenn dort Platz ist, sonst darüber; seitlich bleibt das Fenster im Bild.
    const w = wort.getClientRects()[0], b = fenster.offsetWidth, h = fenster.offsetHeight, rand = 12;
    fenster.style.left = `${Math.max(rand, Math.min(w.left, document.documentElement.clientWidth - b - rand))}px`;
    fenster.style.top = `${w.bottom + 8 + h <= innerHeight - rand ? w.bottom + 8 : Math.max(rand, w.top - 8 - h)}px`;
    if (offen) offen.classList.remove("offen");
    offen = wort;
    offen.classList.add("offen");
    fenster.focus({ preventScroll: true });
  }
  function schliessen(zurueck) {
    if (!offen) return;
    fenster.hidden = true;
    offen.classList.remove("offen");
    if (zurueck) offen.focus({ preventScroll: true });
    offen = null;
  }
  document.addEventListener("click", e => {
    const wort = e.target.closest(".fachwort");
    // Mit Cmd, Strg oder Umschalt öffnet der Browser das Glossar wie jeden Verweis in einem neuen Tab oder Fenster.
    if (wort && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      if (wort === offen) schliessen(true);
      else oeffnen(wort);
    } else if (!fenster.contains(e.target)) schliessen();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") schliessen(true); });
  // Verlässt die Tastatur das Fenster, schließt es sich. Beim Scrollen und bei neuer Fenstergröße stünde es an der falschen Stelle.
  fenster.addEventListener("focusout", e => { if (e.relatedTarget && !fenster.contains(e.relatedTarget)) schliessen(); });
  addEventListener("scroll", e => { if (e.target !== fenster) schliessen(); }, { capture: true, passive: true });
  addEventListener("resize", () => schliessen());
})();
