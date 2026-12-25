// Vorführansicht: zeigt Folien in großer Schrift über der ganzen Seite, wenn möglich im Vollbild. Aufruf: Vorfuehren({ name, gruppe, folien, tasten }).
// Eine Folie hat titel, inhalt (Knoten), auf Wunsch loesung (erscheint erst auf Tastendruck) und leihe: Knoten der Seite, die für die Dauer der Folie umziehen und ihren Stand behalten.
// tasten ersetzt das Blättern, zum Beispiel durch die Stationen des Zusammenspiels: { vor, zurueck, leer }.
// Zurück kommt der Knopf, der die Vorführung startet. Die Adresse merkt sich die Folie (&folie=3) und öffnet sie wieder, dann ohne Vollbild.
window.Vorfuehren = angaben => {
  "use strict";
  const { name, gruppe, folien, tasten } = angaben;
  const { t } = window.Texte;
  const { el, symbol, symbolknopf } = window.Hilfen;
  // Maße der Folie in Bildpunkten; der Bildschirm vergrößert sie, bis sie ihn füllt. Schmale Bildschirme scrollen stattdessen.
  const BREITE = 1120, HOEHE = 640, SCHMAL = 700;
  const seite = document.querySelector(".seite");
  let nr = 0, rahmen = null, feld, stelle, balken, zurueck, vor, loesungsknopf, vollbildknopf, plaetze = [], lagen = [], warVollbild = false;

  const knopf = (wort, klasse, tun) => { const k = el("button", `knopf ${klasse}`, wort); k.type = "button"; k.addEventListener("click", tun); return k; };
  const start = knopf("", "vorfuehrknopf", () => { oeffnen(0); vollbild(); });
  start.append(symbol("vorfuehren"), t("vorfuehren"));

  // ---------- Geliehene Knoten ----------
  // Verweise ins Glossar ruhen während der Vorführung: Ihr Fenster gehört zur Seite dahinter.
  const ruhen = (knoten, an) => { for (const wort of knoten.querySelectorAll(".fachwort")) wort.inert = an; };
  function leihen(knoten) {
    for (const k of knoten) {
      const platz = document.createComment("");
      k.replaceWith(platz);
      ruhen(k, true);
      plaetze.push([platz, k]);
    }
  }
  function zurueckgeben() {
    for (const [platz, k] of plaetze) {
      ruhen(k, false);
      platz.replaceWith(k);
    }
    plaetze = [];
  }

  // ---------- Größe ----------
  function anpassen() {
    if (!rahmen) return;
    const schmal = innerWidth < SCHMAL, z = schmal ? 1 : Math.min(innerWidth / BREITE, innerHeight / HOEHE), inhalt = feld.firstElementChild;
    rahmen.classList.toggle("schmal", schmal);
    Object.assign(rahmen.style, schmal ? { zoom: "", width: "", height: "" } : { zoom: z, width: `${innerWidth / z}px`, height: `${innerHeight / z}px` });
    inhalt.style.zoom = "";
    inhalt.style.removeProperty("--bild");
    if (schmal) return;
    // Passt eine Folie nicht, werden erst die Bilder niedriger und danach der ganze Inhalt kleiner.
    const zuHoch = () => feld.scrollHeight > feld.clientHeight + 1;
    for (let h = 370; zuHoch() && h >= 300; h -= 10) inhalt.style.setProperty("--bild", `${h}px`);
    for (let f = 0.96; zuHoch() && f > 0.5; f -= 0.04) inhalt.style.zoom = f;
  }

  // ---------- Folien ----------
  function merken(wert) {
    const ziel = new URL(location.href);
    wert ? ziel.searchParams.set("folie", wert) : ziel.searchParams.delete("folie");
    history.replaceState(null, "", ziel);
  }
  function loesung(zeigen) {
    const knoten = folien[nr].loesung;
    if (!knoten) return;
    knoten.classList.toggle("verdeckt", !zeigen);
    knoten.setAttribute("aria-hidden", !zeigen);
    loesungsknopf.textContent = t(zeigen ? "loesungVerbergen" : "loesung");
  }
  function zeige(neu) {
    zurueckgeben();
    nr = Math.max(0, Math.min(folien.length - 1, neu));
    const f = folien[nr];
    if (f.leihe) leihen(f.leihe);
    feld.replaceChildren(el("div", `v-inhalt ${f.klasse || ""}`, el(nr ? "h2" : "h1", null, f.titel), ...(f.inhalt || []), ...(f.leihe || []), f.loesung));
    feld.scrollTop = 0;
    stelle.textContent = t("folieVon", { n: nr + 1, alle: folien.length });
    balken.style.width = `${(nr + 1) / folien.length * 100}%`;
    zurueck.disabled = nr === 0;
    vor.disabled = nr === folien.length - 1;
    loesungsknopf.hidden = !f.loesung;
    loesung(false);
    merken(nr + 1);
    anpassen();
  }
  const blaettern = tasten || { vor: () => zeige(nr + 1), zurueck: () => zeige(nr - 1), leer: () => folien[nr].loesung && loesung(folien[nr].loesung.classList.contains("verdeckt")) };

  // ---------- Bedienung ----------
  function taste(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") { e.preventDefault(); return schliessen(); }
    const wo = e.target, regler = wo.matches && wo.matches("input[type=range]"), bedienteil = wo.closest && wo.closest("button, a, input, select, summary");
    // Pfeile auf einem Regler bewegen den Regler, die Leertaste auf einem Bedienteil löst es aus.
    const tun = { ArrowRight: !regler && blaettern.vor, PageDown: blaettern.vor, ArrowLeft: !regler && blaettern.zurueck, PageUp: blaettern.zurueck, " ": !bedienteil && blaettern.leer }[e.key];
    if (tun) { e.preventDefault(); tun(); }
  }
  // Nach der Maus geben Knöpfe und Regler die Tastatur wieder an die Folie ab.
  function freigeben(e) {
    const knoten = e.target.closest("button, input");
    if (knoten && e.detail) rahmen.focus();
  }
  function vollbild() {
    const wunsch = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (wunsch) wunsch.catch(() => {});
  }
  // Im Vollbild verbraucht der Browser die Taste Esc selbst; das Ende des Vollbilds beendet dann auch die Vorführung.
  function gewechselt() {
    const an = Boolean(document.fullscreenElement);
    if (warVollbild && !an) return schliessen();
    warVollbild = an;
    vollbildknopf.hidden = an;
  }

  function oeffnen(folie) {
    if (rahmen) return;
    lagen = [seite, ...seite.querySelectorAll(".buehne, .tafel, .leiste")].map(k => [k, k.scrollTop]).concat([[document.scrollingElement, document.scrollingElement.scrollTop]]);
    feld = el("div", "v-feld");
    stelle = el("span", "v-stelle");
    balken = el("i");
    zurueck = knopf(t("schrittZurueck"), "", blaettern.zurueck);
    vor = knopf(t("schrittVor"), "", blaettern.vor);
    loesungsknopf = knopf(t("loesung"), "", blaettern.leer);
    vollbildknopf = knopf(t("vollbild"), "", vollbild);
    vollbildknopf.hidden = !document.documentElement.requestFullscreen;
    rahmen = el("div", `vorfuehrung ${gruppe}`,
      el("div", "v-kopf", el("span", null, `Science Atlas · ${name}`), vollbildknopf, symbolknopf("zu", t("vorfuehrenEnde"), schliessen)), feld,
      tasten ? null : el("div", "v-fuss", stelle, loesungsknopf, zurueck, vor), el("div", "v-balken", balken));
    rahmen.tabIndex = -1;
    rahmen.setAttribute("role", "dialog");
    rahmen.setAttribute("aria-modal", "true");
    rahmen.setAttribute("aria-label", `${t("vorfuehren")}: ${name}`);
    rahmen.addEventListener("click", freigeben);
    document.body.append(rahmen);
    document.addEventListener("keydown", taste);
    document.addEventListener("fullscreenchange", gewechselt);
    addEventListener("resize", anpassen);
    zeige(folie);
    seite.hidden = true;
    rahmen.focus();
  }
  function schliessen() {
    if (!rahmen) return;
    document.removeEventListener("keydown", taste);
    document.removeEventListener("fullscreenchange", gewechselt);
    removeEventListener("resize", anpassen);
    zurueckgeben();
    rahmen.remove();
    rahmen = null;
    warVollbild = false;
    if (document.fullscreenElement) document.exitFullscreen();
    seite.hidden = false;
    for (const [k, oben] of lagen) k.scrollTop = oben;
    merken("");
    start.focus({ preventScroll: true });
  }

  const wunsch = Number(new URLSearchParams(location.search).get("folie"));
  // Erst wenn alle Skripte der Seite fertig sind, zum Beispiel die Verknüpfung mit dem Glossar.
  if (wunsch >= 1) document.addEventListener("DOMContentLoaded", () => oeffnen(Math.floor(wunsch) - 1));
  return start;
};
