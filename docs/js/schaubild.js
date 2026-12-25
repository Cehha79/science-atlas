// Gemeinsame Teile der Schaubilder: Regler und Schalter mit Stand in der Adresse, Anzeigen, Kurven, Himmelsbild, Bewegung und Rahmen.
// worte ist der Eintrag schaubild eines Themas in daten/unterricht.js. Zuerst entstehen die Bedienteile, zuletzt setzt zeigen alles zusammen.
window.Schaubild = worte => {
  "use strict";
  const { t } = window.Texte;
  const { text } = window.Sprache;
  const { el, svg } = window.Hilfen;
  const w = id => text(worte[id]);
  const setze = (knoten, werte) => { for (const [k, v] of Object.entries(werte)) knoten.setAttribute(k, v); };
  const wort = (id, x, y, anker = "middle") => svg("text", { x, y, "text-anchor": anker }, w(id));
  const adresse = new URLSearchParams(location.search);
  let geaendert = () => {};

  // ---------- Bedienteile ----------
  function merken(name, wert) {
    const ziel = new URL(location.href);
    ziel.searchParams.set(name, wert);
    history.replaceState(null, "", ziel);
  }
  function regler(name, { von = 0, bis, schritt, sonst, schreibe }) {
    const feld = el("input"), ausgabe = el("output");
    const wunsch = adresse.has(name) ? Number(adresse.get(name)) : sonst;
    Object.assign(feld, { type: "range", min: von, max: bis, step: schritt, value: wunsch >= von && wunsch <= bis ? wunsch : sonst });
    const zeige = () => { ausgabe.textContent = schreibe(Number(feld.value)); feld.setAttribute("aria-valuetext", ausgabe.textContent); };
    feld.addEventListener("input", () => { zeige(); geaendert(); });
    feld.addEventListener("change", () => merken(name, feld.value));
    zeige();
    return { wert: () => Number(feld.value), knoten: el("label", "regler", el("span", null, w(name), ausgabe), feld) };
  }
  function schalter(name, sonst) {
    const feld = el("input"), ausgabe = el("output");
    feld.type = "checkbox";
    feld.checked = adresse.has(name) ? adresse.get(name) === "an" : sonst;
    const zeige = () => { ausgabe.textContent = t(feld.checked ? "an" : "aus"); };
    feld.addEventListener("change", () => { zeige(); merken(name, feld.checked ? "an" : "aus"); geaendert(); });
    zeige();
    return { an: () => feld.checked, knoten: el("label", "schalter", feld, el("span", null, w(name)), ausgabe) };
  }
  // Ein berechneter Wert, der sich mit den Reglern ändert.
  function anzeige(name) {
    const ausgabe = el("output");
    return { schreibe: wert => { if (ausgabe.textContent !== wert) ausgabe.textContent = wert; }, knoten: el("p", "g-anzeige", w(name), ausgabe) };
  }

  // ---------- Kurve und Himmelsbild ----------
  // f läuft über die Breite der Kurve von 0 bis 1.
  function kurve(name, klasse, unten, hoehe) {
    const pfad = svg("path", { class: klasse }), punkt = svg("circle", { class: klasse + " g-jetzt", r: 5 });
    const knoten = svg("svg", { viewBox: "0 0 320 104", class: "g-kurve", role: "img", "aria-label": w(name) },
      svg("line", { class: "g-achse", x1: 6, y1: unten, x2: 314, y2: unten }), pfad);
    return {
      knoten: el("figure", "g-verlauf", el("figcaption", null, w(name)), knoten),
      zeichne: f => pfad.setAttribute("d", Array.from({ length: 161 }, (_, i) => `${i ? "L" : "M"}${(6 + i * 308 / 160).toFixed(1)} ${(unten - hoehe * f(i / 160)).toFixed(1)}`).join("")),
      stelle: (ort, wert) => { if (!punkt.parentNode) knoten.append(punkt); setze(punkt, { cx: 6 + ort * 308, cy: unten - hoehe * wert }); }
    };
  }
  // Bild einer Kamera: Jeder Fleck ist eine Glockenkurve mit Ort x, y und Breite s in Bildpunkten. Der hellste Punkt bekommt die Helligkeit hell.
  function himmel(name, breite, hoehe) {
    const flaeche = el("canvas", breite === hoehe ? "g-himmel g-quadrat" : "g-himmel");
    Object.assign(flaeche, { width: breite, height: hoehe });
    flaeche.setAttribute("role", "img");
    flaeche.setAttribute("aria-label", w(name));
    const stift = flaeche.getContext("2d"), bild = stift.createImageData(breite, hoehe), summe = new Float32Array(breite * hoehe);
    const glocke = (laenge, mitte, s) => Float32Array.from({ length: laenge }, (_, i) => Math.exp(-((i + 0.5 - mitte) ** 2) / (2 * s * s)));
    function zeichne(flecken, hell = 1) {
      summe.fill(0);
      for (const f of flecken) {
        const quer = glocke(breite, f.x, f.s), hoch = glocke(hoehe, f.y, f.s);
        for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) summe[y * breite + x] += quer[x] * hoch[y];
      }
      const spitze = summe.reduce((a, b) => Math.max(a, b), 1e-6);
      // Von fast Schwarz über Blau zu Weiß.
      summe.forEach((wert, i) => {
        const h = wert / spitze * hell;
        bild.data.set([12 + 243 * h ** 1.6, 13 + 242 * h, 16 + 239 * h ** 0.7, 255], i * 4);
      });
      stift.putImageData(bild, 0, 0);
    }
    return { knoten: el("figure", "g-verlauf", el("figcaption", null, w(name)), flaeche), zeichne };
  }

  // ---------- Rahmen und Bewegung ----------
  // satz nennt den Text zur Einstellung, einstellen läuft nach jeder Änderung, takt bei jedem Bild mit den vergangenen Millisekunden.
  // Die Bewegung beginnt von selbst, außer das Gerät verlangt weniger Bewegung, und ruht, solange das Bild nicht zu sehen ist.
  function zeigen({ bild, seite, satz, einstellen, takt }) {
    const lage = el("p", "g-lage"), knopf = el("button", "knopf");
    lage.setAttribute("aria-live", "polite");
    knopf.type = "button";
    let laeuft = !matchMedia("(prefers-reduced-motion: reduce)").matches, sichtbar = false, schritt = 0, vorher = 0;
    function lauf(zeit) {
      takt(vorher ? Math.min(zeit - vorher, 100) : 0);
      vorher = zeit;
      schritt = requestAnimationFrame(lauf);
    }
    function schalten() {
      cancelAnimationFrame(schritt);
      vorher = 0;
      knopf.textContent = t(laeuft ? "anhalten" : "abspielen");
      if (laeuft && sichtbar) schritt = requestAnimationFrame(lauf);
    }
    knopf.addEventListener("click", () => { laeuft = !laeuft; schalten(); });
    new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; schalten(); }).observe(bild);
    geaendert = () => {
      const neu = w(satz());
      if (lage.textContent !== neu) lage.textContent = neu;
      einstellen();
      takt(0);
    };
    geaendert();
    schalten();
    return el("div", "schaubild",
      el("div", "g-feld", bild, el("div", "g-seite", ...seite, knopf)),
      lage, el("p", "zusatz", w("grenze")), el("details", "worte", el("summary", null, t("schaubildInWorten")), el("p", null, w("wortfassung"))));
  }

  return { w, setze, wort, regler, schalter, anzeige, kurve, himmel, zeigen };
};
