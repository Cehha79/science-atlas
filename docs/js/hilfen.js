// Kleine Bausteine für alle Seiten: Elemente, Symbole, Auswahlfelder und die Schreibweise von Zahlen und Daten je Sprache.
window.Hilfen = (() => {
  "use strict";
  const SVG = "http://www.w3.org/2000/svg";
  const { t, waehle, EINHEITEN } = window.Texte;
  const { jetzt, text } = window.Sprache;

  function el(art, klasse, ...inhalt) {
    const knoten = document.createElement(art);
    if (klasse) knoten.className = klasse;
    knoten.append(...inhalt.filter(i => i !== undefined && i !== null));
    return knoten;
  }
  function svg(art, werte = {}, ...inhalt) {
    const knoten = document.createElementNS(SVG, art);
    for (const [k, v] of Object.entries(werte)) knoten.setAttribute(k, v);
    knoten.append(...inhalt);
    return knoten;
  }
  function symbol(name) {
    const knoten = svg("svg", { viewBox: "0 0 24 24", class: "symbol", "aria-hidden": "true" });
    knoten.innerHTML = window.SYMBOLE[name];
    return knoten;
  }
  // Knopf nur mit Symbol; das Wort steht im Tooltip und für Vorleseprogramme bereit.
  function symbolknopf(name, wort, tun) {
    const knoten = el("button", "symbolknopf", symbol(name));
    knoten.type = "button";
    knoten.title = wort;
    knoten.setAttribute("aria-label", wort);
    knoten.addEventListener("click", tun);
    return knoten;
  }

  function verweis(wort, adresse) {
    const link = el("a", null, wort);
    link.href = adresse;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }
  // Auswahlfeld; das Wort dient Vorleseprogrammen als Beschriftung.
  function auswahl(wort, paare, wert, tun) {
    const feld = el("select");
    feld.setAttribute("aria-label", wort);
    for (const [id, text] of paare) { const o = el("option", null, text); o.value = id; feld.append(o); }
    feld.value = wert;
    feld.addEventListener("change", () => tun(feld.value));
    return feld;
  }

  // Tausender: Deutsch ab fünf Stellen mit Lücke, Englisch mit Komma, Türkisch mit Punkt. Dezimalzeichen: Englisch Punkt, sonst Komma.
  // Sehr große und sehr kleine Zahlen erscheinen mit Zehnerpotenz.
  function zahl(wert) {
    const [vorn10, hoch10] = String(wert).split("e");
    if (hoch10) return `${zahl(vorn10)} × ${text("10^" + Number(hoch10))}`;
    const [ganz, rest] = String(wert).split(".");
    const luecke = { de: "\u00a0", en: ",", tr: "." }[jetzt];
    const vorn = ganz.length > 4 || (jetzt !== "de" && ganz.length > 3) ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, luecke) : ganz;
    return rest === undefined ? vorn : vorn + (jetzt === "en" ? "." : ",") + rest;
  }
  function datum(wert) {
    const teile = String(wert).split("-");
    if (jetzt !== "en" || teile.length === 1) return teile.reverse().join(".");
    return new Date(Date.UTC(teile[0], teile[1] - 1, teile[2] || 1)).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: teile[2] ? "numeric" : undefined, timeZone: "UTC" });
  }
  const einheit = wort => (EINHEITEN[wort] ? waehle(EINHEITEN[wort]) : text(wort));
  function angabe(a) {
    const w = a.wert;
    const wort = Array.isArray(w) ? w.map(zahl).join(` ${t("bis")} `) : typeof w === "number" ? zahl(w) : text(w);
    return [wort, a.einheit && einheit(a.einheit)].filter(Boolean).join("\u00a0");
  }
  const laenge = meter => (meter >= 1000 ? zahl(Math.round(meter / 100) / 10) + "\u00a0km" : zahl(Math.round(meter)) + "\u00a0m");

  // Die drei Erklärstufen eines Profils mit Umschalter; die gewählte Stufe gilt auch für das nächste Profil.
  let stufe = "einfach";
  function stufen(daten) {
    const absatz = el("p", "stufentext"), leiste = el("div", "stufen");
    leiste.setAttribute("role", "group");
    leiste.setAttribute("aria-label", t("stufe"));
    const knoepfe = ["kurz", "einfach", "einzelheiten"].map(id => {
      const knoten = el("button", null, t(id));
      knoten.type = "button";
      knoten.addEventListener("click", () => { stufe = id; setzen(); });
      leiste.append(knoten);
      return [id, knoten];
    });
    function setzen() {
      absatz.textContent = text(daten[stufe]);
      for (const [id, knoten] of knoepfe) knoten.setAttribute("aria-pressed", id === stufe);
    }
    setzen();
    return el("div", "erklaerung", leiste, absatz);
  }

  return { el, svg, symbol, symbolknopf, verweis, auswahl, zahl, datum, angabe, laenge, stufen };
})();
