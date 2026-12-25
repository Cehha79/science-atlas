// Querschnitt: Jede Anlage steht in ihrer belegten Höhe oder Tiefe, von links nach rechts von Westen nach Osten. Aufruf: Schnitt(ziel, { beiWahl }).
window.Schnitt = (() => {
  "use strict";
  const { t } = window.Texte;
  const { el, svg, zahl } = window.Hilfen;
  const { anlagen } = window.Bestand;

  const OBEN = 5400, UNTEN = 3750;
  const west = (a, b) => a.orte[0].laenge - b.orte[0].laenge;
  const hoch = anlagen.filter(a => a.lage && a.lage.art === "hoehe").sort(west);
  // Bis 50 m Tiefe wäre der Schacht kürzer als der Punkt; diese Anlagen stehen bei den Kacheln am Boden.
  const tief = anlagen.filter(a => a.lage && a.lage.art === "tiefe" && a.lage.meter > 50).sort(west);
  const boden = anlagen.filter(a => !hoch.includes(a) && !tief.includes(a)).sort(west);
  const KACHELNAMEN = { nif: "NIF", ess: "ESS", eht: "EHT" };
  const meter = a => (a.id === "icecube" ? `${t("bisZu")} ` : "") + zahl(a.lage.meter) + "\u00a0m";

  return function schnitt(ziel, { beiWahl }) {
    const bauteile = [];
    let passt = () => true, gewaehlt = null;

    // Zweizeilige Beschriftung, wenn der Name zu lang für seine Spalte ist.
    function beschriftung(text, x, y, breite, richtung) {
      const zeilen = [];
      for (const teil of text.split(/ |(?<=-)/)) {
        const letzte = zeilen.at(-1), luecke = letzte && letzte.endsWith("-") ? "" : " ";
        if (letzte !== undefined && (letzte + luecke + teil).length * 7.6 <= breite) zeilen[zeilen.length - 1] = letzte + luecke + teil;
        else zeilen.push(teil);
      }
      const start = richtung < 0 ? y - (zeilen.length - 1) * 16 : y;
      return { hoehe: zeilen.length * 16, knoten: zeilen.map((z, i) => svg("text", { x, y: start + i * 16, "text-anchor": "middle", class: "wort" }, z)) };
    }

    function zeichnen() {
      const b = Math.max(ziel.clientWidth, 820), h = 700;
      ziel.replaceChildren();
      bauteile.length = 0;
      const band = 132, rand = 62, kopf = 62;
      const je = (h - band - kopf - 46) / (OBEN + UNTEN);
      const grund = kopf + OBEN * je, unter = grund + band;
      const yHoch = m => grund - m * je, yTief = m => unter + m * je;
      const bild = svg("svg", { class: "schnitt", viewBox: `0 0 ${b} ${h}`, role: "group", "aria-label": t("schnittBild") });
      const verlauf = (id, a, c) => svg("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svg("stop", { offset: 0, "stop-color": `var(--${a})` }), svg("stop", { offset: 1, "stop-color": `var(--${c})` }));
      bild.append(svg("defs", {}, verlauf("luft", "luft-oben", "luft-unten"), verlauf("fels", "fels-oben", "fels-unten")),
        svg("rect", { width: b, height: grund, fill: "url(#luft)" }), svg("rect", { y: unter, width: b, height: h - unter, fill: "url(#fels)" }), svg("rect", { y: grund, width: b, height: band, fill: "var(--boden)" }));
      for (let m = 1000; m < OBEN; m += 1000) bild.append(svg("line", { x1: rand, x2: b, y1: yHoch(m), y2: yHoch(m), class: "skala" }), svg("text", { x: 12, y: yHoch(m) + 4, class: "skalentext" }, zahl(m) + " m"));
      for (let m = 1000; m < UNTEN; m += 1000) bild.append(svg("line", { x1: rand, x2: b, y1: yTief(m), y2: yTief(m), class: "skala" }), svg("text", { x: 12, y: yTief(m) + 4, class: "skalentext" }, "−" + zahl(m) + " m"));

      function gruppe(a, ...teile) {
        const g = svg("g", { class: "s-anlage", tabindex: "0", role: "button", "aria-label": `${a.name}, ${meter(a)}`, style: `--farbe: var(--${a.gruppe})` }, svg("title", {}, `${a.voll} · ${a.status}`), ...teile);
        g.addEventListener("click", () => beiWahl(a.id));
        g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); beiWahl(a.id); } });
        bauteile.push([a, g]);
        bild.append(g);
      }
      const zielklasse = a => "ziel" + (a.statusId === "im-bau" || a.statusId === "vorgeschlagen" ? " offen" : "");

      const spalteHoch = (b - rand - 10) / hoch.length;
      hoch.forEach((a, i) => {
        const x = rand + spalteHoch * (i + 0.5), y = yHoch(a.lage.meter), w = Math.min(spalteHoch * 0.62, 20 + a.lage.meter * je * 0.5);
        const text = beschriftung(a.name, x, y - 32, spalteHoch - 6, -1);
        gruppe(a, svg("path", { d: `M${x - w} ${grund}L${x - 7} ${y}H${x + 7}L${x + w} ${grund}Z`, class: "berg" }), svg("path", { d: `M${x - w} ${grund}L${x - 7} ${y}H${x}L${x - w * 0.25} ${grund}Z`, class: "bergseite" }),
          svg("circle", { cx: x, cy: y - 5, r: 7, class: zielklasse(a) }), ...text.knoten, svg("text", { x, y: y - 16, "text-anchor": "middle", class: "mass" }, meter(a)));
      });

      const spalteTief = (b - rand - 10) / tief.length;
      tief.forEach((a, i) => {
        const x = rand + spalteTief * (i + 0.5), y = yTief(a.lage.meter);
        const nass = a.id === "km3net", eis = a.id === "icecube";
        const teile = nass || eis ? [svg("rect", { x: x - spalteTief * 0.4, y: unter, width: spalteTief * 0.8, height: y - unter + 6, class: "saeule" + (eis ? " eis" : "") })] : [svg("line", { x1: x, x2: x, y1: unter, y2: y, class: "schacht" })];
        const text = beschriftung(a.name, x, y + 26, spalteTief - 4, 1);
        gruppe(a, ...teile, svg("rect", { x: x - spalteTief / 2, y: unter, width: spalteTief, height: y - unter + 26 + text.hoehe + 16, class: "griff" }), svg("circle", { cx: x, cy: y, r: 7, class: zielklasse(a) }), ...text.knoten, svg("text", { x, y: y + 26 + text.hoehe, "text-anchor": "middle", class: "mass" }, meter(a)));
      });

      const halter = svg("foreignObject", { x: 0, y: grund, width: b, height: band });
      const kacheln = el("div", "oberflaeche");
      kacheln.style.setProperty("--spalten", Math.ceil(boden.length / 3));
      for (const a of boden) {
        const knoten = el("button", null, KACHELNAMEN[a.id] || a.name);
        knoten.type = "button";
        knoten.title = `${a.voll} · ${a.status}`;
        knoten.style.setProperty("--farbe", a.statusId === "stillgelegt" ? "var(--stumm)" : `var(--${a.gruppe})`);
        knoten.addEventListener("click", () => beiWahl(a.id));
        bauteile.push([a, knoten]);
        kacheln.append(knoten);
      }
      halter.append(kacheln);
      bild.append(halter);
      ziel.append(bild);
      zeige();
    }

    // Was nicht zu Thema und Filtern passt, wird blass; die Reihenfolge und der Maßstab bleiben gleich.
    function zeige(pruefung = passt, wahl = gewaehlt) {
      passt = pruefung;
      gewaehlt = wahl;
      for (const [a, knoten] of bauteile) {
        knoten.classList.toggle("gewaehlt", a.id === wahl);
        knoten.classList.toggle("blass", wahl ? a.id !== wahl : !passt(a));
      }
    }
    // Neu gezeichnet wird nur, wenn sich die Breite ändert.
    let breite = 0;
    new ResizeObserver(() => { if (ziel.clientWidth && ziel.clientWidth !== breite) { breite = ziel.clientWidth; zeichnen(); } }).observe(ziel);
    return { zeige };
  };
})();
