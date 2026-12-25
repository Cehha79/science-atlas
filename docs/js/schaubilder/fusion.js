// Schaubild Fusion: heißes Plasma in einem Ringgefäß von oben, daneben zwei Atomkerne in Nahaufnahme.
// Temperatur 10 bis 150 Millionen Grad, Magnetfeld an oder aus. Es zeigt nur das Prinzip, keine Messwerte.
window.SCHAUBILDER = window.SCHAUBILDER || {};
window.SCHAUBILDER.fusion = worte => {
  "use strict";
  const { el, svg, zahl } = window.Hilfen;
  const { w, setze, wort, regler, schalter, zeigen } = window.Schaubild(worte);
  const MITTE = { x: 210, y: 205 }, INNEN = 72, AUSSEN = 160, SPULEN = 12, HEISS = 100, LAUWARM = 50, STOSS = 2600;

  const temperatur = regler("temperatur", { von: 10, bis: 150, schritt: 10, sonst: 120, schreibe: wert => `${zahl(wert)}\u00a0${w("millionenGrad")}` });
  const magnetfeld = schalter("magnetfeld", true);

  // ---------- Ringgefäß ----------
  const spulen = Array.from({ length: SPULEN }, (_, i) => svg("rect", { class: "g-spule", x: MITTE.x + INNEN - 14, y: MITTE.y - 5, width: AUSSEN - INNEN + 28, height: 10, rx: 4, transform: `rotate(${i * 360 / SPULEN} ${MITTE.x} ${MITTE.y})` }));
  const plasma = svg("circle", { class: "g-plasma", cx: MITTE.x, cy: MITTE.y, r: (INNEN + AUSSEN) / 2, "stroke-width": 46 });
  // Feste, gleichmäßig verteilte Startplätze: Der goldene Winkel vermeidet Muster.
  const teilchen = Array.from({ length: 64 }, (_, i) => {
    const r0 = 97 + (i * 5) % 39, winkel = i * 2.39996;
    return { knoten: svg("circle", { r: 3.5 }), r0, winkel, richtung: i % 2 ? 1 : -1, frei: null, kalt: false, x: MITTE.x + r0 * Math.cos(winkel), y: MITTE.y + r0 * Math.sin(winkel) };
  });
  const bild = svg("svg", { viewBox: "0 0 420 410", class: "g-bild", role: "img", "aria-label": w("titel") },
    svg("circle", { class: "g-gefaess", cx: MITTE.x, cy: MITTE.y, r: (INNEN + AUSSEN) / 2, "stroke-width": AUSSEN - INNEN }),
    svg("circle", { class: "g-wandlinie", cx: MITTE.x, cy: MITTE.y, r: INNEN }), svg("circle", { class: "g-wandlinie", cx: MITTE.x, cy: MITTE.y, r: AUSSEN }),
    plasma, ...spulen, ...teilchen.map(t => t.knoten), wort("gefaess", MITTE.x, MITTE.y - 4), wort("spulen", MITTE.x, MITTE.y + 18), wort("plasma", MITTE.x, 402));

  // ---------- Nahaufnahme ----------
  // Ein Kern ist eine Gruppe aus Protonen (orange) und Neutronen (grau).
  const kern = lagen => svg("g", {}, ...lagen.map(([x, y, proton]) => svg("circle", { class: proton ? "g-proton" : "g-neutron", cx: x, cy: y, r: 9 })));
  const deuterium = kern([[-7, 0, true], [7, 0, false]]), tritium = kern([[0, -8, true], [-8, 6, false], [8, 6, false]]);
  const helium = kern([[-8, -8, true], [8, 8, true], [8, -8, false], [-8, 8, false]]), neutron = kern([[0, 0, false]]);
  const blitz = svg("circle", { class: "g-schein", cx: 160, cy: 62, r: 34 });
  const nah = svg("svg", { viewBox: "0 0 320 130", class: "g-kurve g-nah", role: "img", "aria-label": w("nah") }, blitz, deuterium, tritium, helium, neutron,
    svg("circle", { class: "g-proton", cx: 14, cy: 118, r: 6 }), svg("text", { x: 26, y: 123 }, w("proton")), svg("circle", { class: "g-neutron", cx: 164, cy: 118, r: 6 }), svg("text", { x: 176, y: 123 }, w("neutron")));

  // ---------- Bewegung ----------
  let zeit = STOSS * 0.72;
  const waerme = () => (magnetfeld.an() ? temperatur.wert() : 0);
  // Kalt: Jeder Stoß prallt ab. Dazwischen verschmilzt jeder vierte, ab 100 Millionen Grad jeder gezeigte.
  const verschmilzt = nummer => waerme() >= HEISS || (waerme() >= LAUWARM && nummer % 4 === 3);
  const zeig = (knoten, x, sichtbar = true) => setze(knoten, { transform: `translate(${x.toFixed(1)} 62)`, visibility: sichtbar ? "visible" : "hidden" });
  function stoss() {
    const p = zeit % STOSS / STOSS, fusion = verschmilzt(Math.floor(zeit / STOSS));
    const enge = fusion ? 0 : 62 - 40 * Math.min(1, waerme() / HEISS), naehe = p < 0.5 ? 1 - p * 2 : p * 2 - 1;
    const abstand = enge + (125 - enge) * (fusion ? 1 - p * 2 : naehe ** 1.6), danach = fusion && p >= 0.5;
    zeig(deuterium, 160 - Math.max(0, abstand), !danach);
    zeig(tritium, 160 + Math.max(0, abstand), !danach);
    // Der leichte Neutron-Anteil fliegt viermal so schnell davon wie der Heliumkern.
    zeig(helium, 160 - 60 * (p - 0.5), danach);
    zeig(neutron, 160 + 240 * (p - 0.5), danach);
    blitz.style.opacity = danach ? Math.max(0, 1 - (p - 0.5) * 5).toFixed(2) : 0;
  }
  function takt(dauer) {
    zeit += dauer;
    const tempo = 0.03 + 0.07 * Math.sqrt(temperatur.wert() / 150);
    for (const t of teilchen) {
      if (magnetfeld.an()) {
        // Das Magnetfeld hält jedes Teilchen auf seiner Bahn, auf der es kleine Kreise zieht.
        t.frei = null;
        t.kalt = false;
        t.winkel += t.richtung * tempo * dauer / t.r0;
        const r = t.r0 + 5 * Math.sin(zeit * 0.006 + t.winkel * 9);
        t.x = MITTE.x + r * Math.cos(t.winkel);
        t.y = MITTE.y + r * Math.sin(t.winkel);
      } else {
        if (!t.frei) t.frei = [-Math.sin(t.winkel) * t.richtung * tempo, Math.cos(t.winkel) * t.richtung * tempo];
        t.x += t.frei[0] * dauer;
        t.y += t.frei[1] * dauer;
        const dx = t.x - MITTE.x, dy = t.y - MITTE.y, r = Math.hypot(dx, dy), grenze = r > AUSSEN - 5 ? AUSSEN - 5 : r < INNEN + 5 ? INNEN + 5 : 0;
        if (grenze) {
          // An der Wand verliert das Teilchen seine Wärme und fliegt langsam zurück.
          const quer = (t.frei[0] * dx + t.frei[1] * dy) / r, bremse = t.kalt ? 1 : 0.25;
          t.frei = [(t.frei[0] - 2 * quer * dx / r) * bremse, (t.frei[1] - 2 * quer * dy / r) * bremse];
          t.x = MITTE.x + dx / r * grenze;
          t.y = MITTE.y + dy / r * grenze;
          t.kalt = true;
        }
      }
      setze(t.knoten, { cx: t.x.toFixed(1), cy: t.y.toFixed(1), class: t.kalt ? "g-neutron" : "g-heiss" });
    }
    stoss();
  }
  function einstellen() {
    const an = magnetfeld.an();
    spulen.forEach(s => s.classList.toggle("an", an));
    plasma.style.strokeOpacity = an ? (0.12 + 0.4 * temperatur.wert() / 150).toFixed(2) : 0;
  }
  const satz = () => (!magnetfeld.an() ? "ohneFeld" : temperatur.wert() >= HEISS ? "heiss" : temperatur.wert() >= LAUWARM ? "warm" : "kalt");
  return zeigen({ bild, seite: [el("figure", "g-verlauf", el("figcaption", null, w("nah")), nah), temperatur.knoten, magnetfeld.knoten], satz, einstellen, takt });
};
