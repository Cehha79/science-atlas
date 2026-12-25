// Landkarte: alle Anlagen als Punkte, mit Zoom, Verschieben und Auswahl. Aufruf: Karte(ziel, { beiWahl }).
// Karte.grundkarte, Karte.abbilden und Karte.auseinander nutzt auch das Zusammenspiel.
window.Karte = (() => {
  "use strict";
  const { t } = window.Texte;
  const { el, svg, symbolknopf } = window.Hilfen;
  const { anlagen } = window.Bestand;

  // Equal-Earth-Abbildung: flächentreu, die Länder haben also untereinander das richtige Größenverhältnis.
  function abbilden(breite, laenge) {
    const m = Math.sqrt(3) / 2;
    const t = Math.asin(m * Math.sin(breite * Math.PI / 180));
    const l = laenge * Math.PI / 180;
    const t2 = t * t, t6 = t2 * t2 * t2;
    const x = l * Math.cos(t) / (m * (1.340264 + 3 * -0.081106 * t2 + t6 * (7 * 0.000893 + 9 * 0.003796 * t2)));
    const y = t * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2));
    return [x * 184.5, -y * 184.5];
  }
  const GANZ = { x: -510, y: -262, b: 1020, h: 524 };

  // Grundkarte mit Meer, Gitter und Land, noch ohne Punkte.
  function grundkarte(titel) {
    const bild = svg("svg", { class: "karte", viewBox: `${GANZ.x} ${GANZ.y} ${GANZ.b} ${GANZ.h}`, role: "group", "aria-label": titel });
    const umriss = [];
    for (let b = -90; b <= 90; b += 3) umriss.push(abbilden(b, 180));
    for (let b = 90; b >= -90; b -= 3) umriss.push(abbilden(b, -180));
    const weg = punkte => "M" + punkte.map(p => p.map(z => z.toFixed(1)).join(" ")).join("L") + "Z";
    bild.append(svg("path", { d: weg(umriss), class: "k-meer" }));
    const gitter = [];
    for (let l = -150; l <= 150; l += 30) { const r = []; for (let b = -90; b <= 90; b += 5) r.push(abbilden(b, l)); gitter.push("M" + r.map(p => p.map(z => z.toFixed(1)).join(" ")).join("L")); }
    for (let b = -60; b <= 60; b += 30) gitter.push("M" + [abbilden(b, -180), abbilden(b, 180)].map(p => p.join(" ")).join("L"));
    bild.append(svg("path", { d: gitter.join(""), class: "k-gitter" }));
    const flaechen = window.FORSCHUNG_LAND.ringe.map(ring => {
      const punkte = [];
      for (let i = 0; i < ring.length; i += 2) punkte.push(abbilden(ring[i + 1] / 10, ring[i] / 10));
      return weg(punkte);
    });
    bild.append(svg("path", { d: flaechen.join(""), class: "k-land" }));
    return bild;
  }
  // Eng beieinander liegende Punkte rücken auseinander, damit jeder anklickbar bleibt. x, y ist der wahre Ort, px, py der gezeigte; abstand(p) ist der Platz je Punkt.
  function auseinander(punkte, abstand, e) {
    punkte.forEach((p, i) => { p.px = p.x + 0.01 * i * e; p.py = p.y; });
    for (let runde = 0; runde < 60; runde++) {
      for (let i = 0; i < punkte.length; i++) for (let j = i + 1; j < punkte.length; j++) {
        const p = punkte[i], q = punkte[j], dx = q.px - p.px, dy = q.py - p.py, d = Math.hypot(dx, dy) || 0.001, soll = (abstand(p) + abstand(q)) / 2 * e;
        if (d >= soll) continue;
        const schub = (soll - d) / 2 / d;
        p.px -= dx * schub; p.py -= dy * schub; q.px += dx * schub; q.py += dy * schub;
      }
    }
  }

  function karte(ziel, { beiWahl, bedienung = true, titel = t("karte") }) {
    const bild = grundkarte(titel);
    const schicht = svg("g");
    bild.append(schicht);
    ziel.append(bild);

    const punkte = anlagen.flatMap(a => a.orte.map(ort => {
      const [x, y] = abbilden(ort.breite, ort.laenge);
      const strich = svg("line", { class: "k-strich" });
      const kreis = svg("circle", { class: "k-punkt" });
      const griff = svg("circle", { class: "k-griff" });
      const gruppe = svg("g", { class: `k-anlage ${a.gruppe} ${a.statusId}${a.id === "eht" ? " verbund" : ""}`, tabindex: "0", role: "button", "aria-label": `${a.name}, ${a.status}` }, strich, griff, kreis, svg("title", {}, `${a.name}${a.orte.length > 1 ? " · " + ort.name : ""} · ${a.status}`));
      gruppe.addEventListener("click", () => { if (!gezogen) beiWahl(a.id); });
      gruppe.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); beiWahl(a.id); } });
      return { a, x, y, px: x, py: y, gruppe, strich, kreis, griff };
    }));
    // Anlagen, die Verbundstationen zuerst, damit die Anlagen selbst darüber liegen.
    [...punkte].sort((p, q) => (q.a.id === "eht") - (p.a.id === "eht")).forEach(p => schicht.append(p.gruppe));
    const schild = svg("g", { class: "k-schild" });
    bild.append(schild);

    const seiten = () => (bild.clientWidth && bild.clientHeight ? bild.clientHeight / bild.clientWidth : GANZ.h / GANZ.b);
    let sicht = { ...GANZ }, passt = () => true, gewaehlt = null, gezogen = false;
    const einheit = () => Math.max(sicht.b / Math.max(bild.clientWidth, 1), sicht.h / Math.max(bild.clientHeight, 1));

    function ordnen() {
      // Ein Strich zeigt vom verschobenen Punkt zum wahren Ort.
      // Auf schmalen Bildschirmen sind Punkte und Abstände kleiner.
      const e = einheit() * (bild.clientWidth < 600 ? 0.62 : 1), sichtbar = punkte.filter(p => p.gruppe.style.display !== "none");
      const abstand = p => (p.a.id === "eht" && gewaehlt !== "eht" ? 5 : 13);
      auseinander(sichtbar, abstand, e);
      for (const p of sichtbar) {
        const klein = p.a.id === "eht" && gewaehlt !== "eht", an = p.a.id === gewaehlt;
        p.kreis.setAttribute("cx", p.px); p.kreis.setAttribute("cy", p.py); p.kreis.setAttribute("r", (an ? 7.5 : klein ? 2 : 5) * e);
        p.griff.setAttribute("cx", p.px); p.griff.setAttribute("cy", p.py); p.griff.setAttribute("r", (klein ? 4 : 11) * e);
        p.strich.setAttribute("x1", p.x); p.strich.setAttribute("y1", p.y); p.strich.setAttribute("x2", p.px); p.strich.setAttribute("y2", p.py);
      }
      schild.replaceChildren();
      const ziel1 = sichtbar.find(p => p.a.id === gewaehlt);
      if (ziel1) {
        const rechts = ziel1.px > sicht.x + sicht.b * 0.75;
        schild.append(svg("text", { x: ziel1.px + (rechts ? -13 : 13) * e, y: ziel1.py + 5 * e, "font-size": 14 * einheit(), "stroke-width": 4 * einheit(), "text-anchor": rechts ? "end" : "start" }, ziel1.a.name));
      }
    }
    function setzen(neu) {
      // Der Ausschnitt nimmt das Seitenverhältnis der Fläche an. Ist sie höher als die Karte, steht die Karte mittig.
      const ganzeBreite = Math.max(GANZ.b, GANZ.h / seiten()), b = Math.min(ganzeBreite, Math.max(70, neu.b)), h = b * seiten();
      const klemme = (wert, anfang, gesamt, stueck) => (stueck >= gesamt ? anfang + (gesamt - stueck) / 2 : Math.min(anfang + gesamt - stueck, Math.max(anfang, wert)));
      sicht = { b, h, x: klemme(neu.x, GANZ.x, GANZ.b, b), y: klemme(neu.y, GANZ.y, GANZ.h, h) };
      bild.setAttribute("viewBox", `${sicht.x} ${sicht.y} ${sicht.b} ${sicht.h}`);
      ordnen();
    }
    function zoomen(faktor, x = sicht.x + sicht.b / 2, y = sicht.y + sicht.h / 2) {
      const b = Math.min(Math.max(GANZ.b, GANZ.h / seiten()), Math.max(70, sicht.b * faktor)), f = b / sicht.b;
      setzen({ b, x: x - (x - sicht.x) * f, y: y - (y - sicht.y) * f });
    }
    const ort = e => { const m = bild.getScreenCTM().inverse(); return [e.clientX * m.a + m.e, e.clientY * m.d + m.f]; };
    if (bedienung) {
      bild.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); zoomen(Math.exp(e.deltaY * 0.002), ...ort(e)); }, { passive: false });
      let start = null;
      bild.addEventListener("pointerdown", e => { start = { x: e.clientX, y: e.clientY, sicht: { ...sicht } }; gezogen = false; });
      window.addEventListener("pointermove", e => {
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!gezogen && Math.hypot(dx, dy) < 5) return;
        gezogen = true;
        const f = einheit();
        setzen({ b: start.sicht.b, x: start.sicht.x - dx * f, y: start.sicht.y - dy * f });
      });
      window.addEventListener("pointerup", () => { start = null; });
      ziel.append(el("div", "k-knoepfe", symbolknopf("naeher", t("naeher"), () => zoomen(0.6)), symbolknopf("weiter", t("weiter"), () => zoomen(1 / 0.6)), symbolknopf("welt", t("welt"), () => { folgt = null; alles(); })));
    }
    const alles = () => setzen({ x: GANZ.x, y: GANZ.y, b: Math.max(GANZ.b, GANZ.h / seiten()) });
    let folgt = null;
    new ResizeObserver(() => (folgt ? hin(folgt) : alles())).observe(bild);
    // Ausschnitt auf die Standorte einer Anlage; ein weltweiter Verbund zeigt die ganze Karte.
    function hin(id) {
      folgt = id;
      const ziele = punkte.filter(p => p.a.id === id);
      if (!ziele.length || ziele.length > 3) return alles();
      const xs = ziele.map(p => p.x), ys = ziele.map(p => p.y);
      const b = Math.max(300, (Math.max(...xs) - Math.min(...xs)) * 1.6, (Math.max(...ys) - Math.min(...ys)) * 1.6 / seiten());
      setzen({ b, x: (Math.max(...xs) + Math.min(...xs)) / 2 - b / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - b * seiten() / 2 });
    }
    return {
      zeige(pruefung, wahl) {
        passt = pruefung;
        gewaehlt = wahl;
        if (!wahl && folgt) { folgt = null; alles(); }
        for (const p of punkte) {
          p.gruppe.style.display = passt(p.a) || p.a.id === wahl ? "" : "none";
          p.gruppe.classList.toggle("gewaehlt", p.a.id === wahl);
          p.gruppe.classList.toggle("blass", Boolean(wahl) && p.a.id !== wahl);
        }
        ordnen();
      },
      hin
    };
  }
  return Object.assign(karte, { GANZ, abbilden, grundkarte, auseinander });
})();
