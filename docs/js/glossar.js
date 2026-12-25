// Glossar: alle Fachbegriffe von A bis Z mit Suche, Themenfilter und Buchstaben.
// Die Adresse nennt einen Begriff (glossar.html?sprache=de#supernova) oder ein Thema (#thema=neutrinos).
(() => {
  "use strict";
  const { t } = window.Texte;
  const { jetzt, startseite, themenseite, text } = window.Sprache;
  const { el, symbolknopf, datum } = window.Hilfen;
  const B = window.Bestand, G = window.FORSCHUNG_GLOSSAR;
  const { link, belege } = window.Blatt(G);
  const hier = id => document.getElementById(id);
  const buehne = hier("glossar"), tafel = hier("tafel");
  window.Leiste(hier("leiste"), { ansicht: id => startseite(id === "karte" ? "" : `&bild=${id}`), thema: id => startseite(id) }).markieren("glossar", "");
  let thema = "", wort = "";

  // ---------- Begriffe nach dem Alphabet der gewählten Sprache ----------
  // Deutsch und Englisch ordnen Umlaute beim Grundbuchstaben ein, Türkisch führt Ç, Ğ, İ, Ö, Ş und Ü als eigene Buchstaben.
  const anfang = name => (jetzt === "tr" ? name[0] : name[0].normalize("NFD")[0]).toLocaleUpperCase(jetzt);
  // Klein geschrieben nach der gewählten Sprache und nach der allgemeinen Regel, weil Türkisch aus I ein ı macht.
  const klein = worte => `${worte.toLocaleLowerCase(jetzt)} ${worte.toLowerCase()}`;
  const vergleiche = new Intl.Collator(jetzt).compare;
  const eintraege = G.begriffe.map(g => ({ g, name: text(g.begriff), suchtext: klein([...Object.values(g.begriff), g.englisch, text(g.erklaerung)].join(" ")) }))
    .sort((a, b) => vergleiche(a.name, b.name));

  function begriff({ g, name }) {
    const englisch = g.englisch.toLowerCase() !== name.toLowerCase() ? el("p", "zusatz", `${t("englisch")}: `, el("span", null, g.englisch)) : null;
    if (englisch) englisch.lastChild.lang = "en";
    const knoten = el("article", "begriff", el("h3", null, link(name, "#" + g.id)), el("p", null, text(g.erklaerung)),
      g.vergleich && el("p", "vergleichstext", el("strong", null, `${t("eigenerVergleich")}: `), text(g.vergleich)), englisch,
      el("p", "verweise", ...g.thema.map(id => link(B.themen.find(x => x.id === id).titel, themenseite(id)))), ...belege(g.belege));
    knoten.id = g.id;
    return knoten;
  }
  const abschnitte = [...new Set(eintraege.map(e => anfang(e.name)))].map(zeichen => ({ zeichen, knoten: el("section", "abschnitt", el("h2", null, zeichen)) }));
  for (const e of eintraege) {
    e.knoten = begriff(e);
    abschnitte.find(a => a.zeichen === anfang(e.name)).knoten.append(e.knoten);
  }

  // ---------- Kopf mit Suche ----------
  const suche = el("input"), anzahl = el("p", "unter"), leer = el("p", "abschnitt", t("keineHilfe"));
  suche.type = "search";
  suche.placeholder = t("begriffSuchen");
  suche.setAttribute("aria-label", t("begriffSuchen"));
  suche.addEventListener("input", () => { wort = suche.value.trim(); zeigen(); });
  anzahl.setAttribute("role", "status");
  const leeren = symbolknopf("zu", t("zuruecksetzen"), () => { suche.value = wort = ""; waehlen(""); });

  // ---------- Themen und Buchstaben ----------
  function knopf(titel, tun) {
    const knoten = el("button", null, titel);
    knoten.type = "button";
    knoten.addEventListener("click", tun);
    return knoten;
  }
  const themen = new Map([["", t("alleThemen")], ...B.themen.map(x => [x.id, x.titel])].map(([id, titel]) => [id, knopf(titel, () => waehlen(id))]));
  const buchstaben = new Map(abschnitte.map(a => [a, knopf(a.zeichen, () => a.knoten.scrollIntoView())]));
  const themenfeld = el("section", "themenfilter", el("h2", null, t("nachThema")), el("div", null, ...themen.values()));
  const buchstabenfeld = el("nav", "buchstaben", el("h2", null, t("vonAbisZ")), el("div", null, ...buchstaben.values()));
  buchstabenfeld.setAttribute("aria-label", t("vonAbisZ"));

  // Ein Thema steht in der Adresse; ohne Thema bleibt sie frei.
  function waehlen(id) {
    thema = id;
    history.pushState({ thema }, "", id ? `#thema=${id}` : location.pathname + location.search);
    zeigen();
  }
  function zeigen() {
    const gesucht = [wort.toLocaleLowerCase(jetzt), wort.toLowerCase()];
    for (const e of eintraege) e.knoten.hidden = !((!thema || e.g.thema.includes(thema)) && gesucht.some(w => e.suchtext.includes(w)));
    const treffer = eintraege.filter(e => !e.knoten.hidden).length;
    for (const [a, knoten] of buchstaben) knoten.disabled = a.knoten.hidden = !a.knoten.querySelector(".begriff:not([hidden])");
    for (const [id, knoten] of themen) knoten.setAttribute("aria-pressed", id === thema);
    inReihe(themenfeld.lastChild, themen.get(thema));
    anzahl.textContent = treffer === 1 ? t("einBegriff") : treffer ? t("begriffeZahl", { n: treffer }) : t("keinBegriff");
    leer.hidden = treffer > 0;
    leeren.disabled = !(wort || thema);
    markieren();
  }

  // Auf schmalen Bildschirmen sind Themen und Buchstaben waagerechte Reihen: Der gewählte Eintrag rückt ins Bild.
  const inReihe = (reihe, knoten) => { reihe.scrollLeft = knoten.offsetLeft - reihe.offsetLeft - 16; };
  // Der Buchstabe, der gerade oben steht, ist markiert.
  function markieren() {
    const breit = innerWidth > 1100, oben = breit ? buehne.getBoundingClientRect().top : 0, sichtbar = abschnitte.filter(a => !a.knoten.hidden);
    const amEnde = breit && buehne.scrollTop + buehne.clientHeight >= buehne.scrollHeight - 2;
    const dort = amEnde ? sichtbar.at(-1) : sichtbar.filter(a => a.knoten.getBoundingClientRect().top <= oben + 120).at(-1) || sichtbar[0];
    for (const [a, knoten] of buchstaben) a === dort ? knoten.setAttribute("aria-current", "true") : knoten.removeAttribute("aria-current");
    if (dort) inReihe(buchstabenfeld.lastChild, buchstaben.get(dort));
  }

  // Liest die Adresse. Der Filter liegt zusätzlich im Verlauf des Browsers, damit „Zurück“ ihn wiederherstellt;
  // beim Klick auf einen Begriff bleibt er bestehen. Ein Begriff, den Suche oder Thema gerade verbergen, setzt beide zurück.
  function lesen() {
    const raute = decodeURIComponent(location.hash.slice(1)), ziel = eintraege.find(e => e.g.id === raute), gewaehlt = raute.replace(/^thema=/, "");
    if (history.state) thema = history.state.thema;
    else if (!ziel) thema = gewaehlt !== raute && themen.has(gewaehlt) ? gewaehlt : "";
    zeigen();
    if (ziel && ziel.knoten.hidden) { suche.value = wort = thema = ""; zeigen(); }
    history.replaceState({ thema }, "");
    for (const e of eintraege) e.knoten.classList.toggle("gewaehlt", e === ziel);
    if (ziel) ziel.knoten.scrollIntoView();
  }

  // ---------- Zusammensetzen ----------
  document.title = t("profilTitel", { name: t("glossar") });
  document.querySelector('meta[name="description"]').content = t("glossarHinweis");
  tafel.setAttribute("aria-label", t("filter"));
  buehne.append(el("header", "profilkopf", el("h1", null, t("glossar")), el("p", "voll", t("glossarHinweis")), el("div", "glossarsuche", suche, leeren), anzahl), ...abschnitte.map(a => a.knoten), leer);
  tafel.append(themenfeld, buchstabenfeld, el("p", "zusatz geprueft", `${t("geprueft")} ${datum(G.geprueftAm)}`));
  buehne.addEventListener("scroll", markieren, { passive: true });
  addEventListener("scroll", markieren, { passive: true });
  addEventListener("popstate", lesen);
  lesen();
})();
