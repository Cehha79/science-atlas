// Größenvergleich: eine Anlage in echter Größe über einer Stadt. Aufruf: Vergleich.bauen(ziel) gibt zeigen(stadt, anlage) zurück.
window.Vergleich = (() => {
  "use strict";
  const { t } = window.Texte;
  const { text } = window.Sprache;
  const { el, svg, verweis } = window.Hilfen;
  const { anlagen, anlage, masstext } = window.Bestand;

  // Fenster 40 mal 40 km, Einheit 10 m: 4000 mal 4000 Einheiten, Ursprung in der Stadtmitte.
  const linien = liste => liste.map(p => { let d = "M"; for (let i = 0; i < p.length; i += 2) d += (i ? "L" : "") + p[i] + " " + p[i + 1]; return d; }).join("");

  function formweg({ art, meter }) {
    const m = meter / 10;
    if (art === "ring" || art === "kreis") {
      const r = art === "ring" ? m / (2 * Math.PI) : m / 2;
      return { d: `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`, r };
    }
    if (art === "winkel") return { d: `M${-m / 2} ${-m / 2}V${m / 2}H${m / 2}`, r: m * 0.71 };
    if (art === "strecke") return { d: `M${-m / 2} 0H${m / 2}`, r: m / 2 };
    const h = m * Math.sqrt(3) / 2;
    return { d: `M0 ${-h * 2 / 3}L${m / 2} ${h / 3}H${-m / 2}Z`, r: h * 2 / 3 };
  }

  function bauen(ziel) {
    const bild = svg("svg", { class: "vergleich", viewBox: "-2000 -2000 4000 4000", role: "img" });
    const quelle = el("p", "v-quelle");
    quelle.append(verweis(t("osm"), "https://www.openstreetmap.org/copyright"), ` · ${t("ausschnitt")}`);
    ziel.append(bild, quelle);
    let gezeigteStadt = null;
    const grund = svg("g"), oben = svg("g");
    bild.append(grund, oben);
    return function zeigen(stadtId, id) {
      const stadt = window.FORSCHUNG_STAEDTE.find(s => s.id === stadtId), a = anlage(id);
      if (gezeigteStadt !== stadtId) {
        gezeigteStadt = stadtId;
        grund.replaceChildren(
          svg("rect", { x: -2000, y: -2000, width: 4000, height: 4000, class: "v-land" }),
          ...stadt.wasser.map(w => svg("path", { d: linien(w).replaceAll("M", "ZM").slice(1) + "Z", class: "v-wasser" })),
          svg("path", { d: linien(stadt.fluss), class: "v-fluss" }),
          svg("path", { d: linien(stadt.hauptstrasse), class: "v-hauptstrasse" }),
          svg("path", { d: linien(stadt.schnellstrasse), class: "v-schnellstrasse" }),
          svg("path", { d: linien(stadt.autobahn), class: "v-autobahn" }),
          svg("path", { d: linien(stadt.grenze), class: "v-grenze" }),
          svg("g", { class: "v-massstab", transform: "translate(-1850 1850)" }, svg("path", { d: "M0 -40V0H1000V-40" }), svg("text", { x: 500, y: -50, "text-anchor": "middle" }, "10 km"))
        );
      }
      const { d, r } = formweg(a.form);
      oben.replaceChildren(svg("path", { d, class: "v-schein " + a.form.art }), svg("path", { d, class: "v-anlage " + a.form.art }));
      bild.style.setProperty("--v-anlage", `var(--${a.gruppe})`);
      // Kleine Anlagen bekommen einen Hinweiskreis, sonst wären sie im 40-km-Fenster kaum zu finden.
      const klein = r < 90;
      if (klein) oben.append(svg("circle", { r: 170, class: "v-lupe" }));
      const hoehe = klein ? 170 : r;
      oben.append(svg("text", { x: 0, y: -hoehe - 70 < -1800 ? -1780 : -hoehe - 70, "text-anchor": "middle", class: "v-name" }, `${a.name}, ${masstext(a)}`));
      bild.setAttribute("aria-label", `${a.name}, ${masstext(a)}, ${t("ueberStadt")} ${text(stadt.name)}`);
    };
  }

  const staedte = window.FORSCHUNG_STAEDTE.map(s => [s.id, text(s.name)]);
  const vergleichbar = anlagen.filter(a => a.form).sort((a, b) => formweg(b.form).r - formweg(a.form).r);
  return { bauen, staedte, vergleichbar };
})();
