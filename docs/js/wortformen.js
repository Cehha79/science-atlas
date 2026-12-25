// Erkennt Fachbegriffe des Glossars in einem Text, auch gebeugt: „Schwarzer Löcher“, „frequencies“, „nötrinoların“.
// window.Wortformen(begriffe, sprache, thema) liefert eine Funktion: Text → [{ id, von, bis }].
window.Wortformen = (() => {
  "use strict";
  // Endungen, die an ein Wort treten dürfen.
  const ENDUNG = {
    de: "(?:e[nrs]?|ern|ns?|s)?",
    en: "(?:e?s)?",
    tr: "(?:['’](?=\\p{L}))?(?:l[ae]r)?(?:s?[ıiuü])?n?(?:[ıiuü]n?|y?[ae]|[dt][ae]n?|y?l[ae]|y[ıiuü])?(?:ki)?(?:[dt][ıiuü]r)?"
  };
  // Wörter, die im Alltag oder in einem anderen Fach etwas anderes bedeuten oder im Glossar nur für ein Fach erklärt sind:
  // Sie gelten nur auf Seiten ihres eigenen Themas. Ein Strahlrohr ist im LHC ein Vakuumrohr, an einer Lichtquelle ein Messplatz.
  const NUR_EIGENES_THEMA = new Set(["reichweite", "dehnung", "rauschen", "empfaenger", "oeffnung", "untergrund", "hohlraum", "zuendung", "target", "aktivierung",
    "abschirmung", "brillanz", "interferenz", "basislinie", "spektrum", "blanket", "moderator", "durchmusterung", "wirkungsquerschnitt",
    "strahlrohr", "speicherring", "detektor", "vakuum", "empfindlichkeit", "messlauf", "antenne", "erstes-licht", "hauptspiegel", "sekundaerspiegel", "interferometer", "interferometrie"]);
  // Formen, die sich nicht aus Name und Endung ergeben, und Ausnahmen wie „National Ignition Facility“. Eine Liste ersetzt den Namen.
  const FORMEN = {
    de: {
      "schwarzes-loch": ["[Ss]chwarze[mnrs]? L(?:och|öcher)"], messlauf: ["Messl(?:auf|äufe)"], spektrum: ["Spektr(?:um(?!\\.de)|en)"], supernova: ["Supernova(?:e)?"],
      infrarot: ["Infrarot(?:licht|strahlung)?"], gammastrahlung: ["Gammastrahl(?:ung|en)"], supraleitung: ["Supraleitung", "[Ss]upraleitend"],
      oeffnung: ["Öffnung(?! für| 2026)"], untergrund: ["Untergrund(?!-)"], target: ["Target(?!-Seite)"]
    },
    en: {
      target: ["(?<!\\()[Tt]arget(?! of upgrade|: start)"],
      frequenz: ["[Ff]requenc(?:y|ies)"], halbwertszeit: ["[Hh]alf-li(?:fe|ves)"], supernova: ["[Ss]upernova(?:e)?"], spektrum: ["[Ss]pectr(?:um|a)"], antenne: ["[Aa]ntenna(?:e)?"],
      atomkern: ["[Aa]tomic nucle(?:us|i)"], hohlraumresonator: ["[Rr]adiofrequency cavit(?:y|ies)", "RF cavit(?:y|ies)"], supraleitung: ["[Ss]uperconducti(?:vity|ng)"],
      reichweite: ["(?<!requency )[Rr]ange(?= (?:for merging|of (?:at least |about )?[\\d.]+ mega)|,)"], zuendung: ["(?<!National )[Ii]gnition"], durchmusterung: ["(?:[Ss]ky )?[Ss]urvey(?! speed| [Tt]elescope)"],
      schwerpunktsenergie: ["[Cc]ent(?:er|re)-of-mass energ(?:y|ies)"]
    },
    tr: {
      halbwertszeit: ["[Yy]arı öm(?:ür|r)"], oeffnung: ["[Aa]çıklı[kğ](?!a kavuş)"], supraleitung: ["[Ss]üperiletken(?:li[kğ])?"], zirpsignal: ["[Cc]ıvıltı sinyal"],
      brillanz: ["[Pp]arlaklı[kğ]"], blanket: ["[Bb]lanket"], moderator: ["[Mm]oderatör"], target: ["[Hh]edef(?!i$)"]
    }
  };
  const klasse = zeichen => zeichen.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function muster(name, sprache) {
    const worte = name.replace(/ \(.*?\)/g, "").split(" ");
    return worte.map((wort, i) => {
      const letztes = i === worte.length - 1;
      // Am Satzanfang groß, sonst klein; deutsche Hauptwörter und Abkürzungen bleiben, wie sie sind.
      const gross = wort[0].toLocaleUpperCase(sprache), kleiner = wort[0].toLocaleLowerCase(sprache);
      const fest = /^\p{Lu}{2}/u.test(wort) || (sprache === "de" && letztes);
      let rest = klasse(wort.slice(1));
      // Deutsch: Das Eigenschaftswort vorn wird gebeugt.
      if (sprache === "de" && !letztes) rest = rest.replace(/e[nrs]?$/, "e[mnrs]?");
      // Türkisch: Endung der Wortverbindung und Mehrzahl abnehmen; k und p am Ende werden zu ğ und b.
      if (sprache === "tr" && letztes) {
        if (worte.length > 1) rest = rest.replace(/l[ae]r[ıi]?$/, "").replace(/(?<=[aeıioöuü])s[ıiuü]$|(?<=[^aeıioöuü])[ıiuü]$/, "");
        rest = rest.replace(/[kğ]$/, "[kğ]").replace(/[pb]$/, "[pb]");
      }
      return (fest ? wort[0] : `[${gross}${kleiner}]`) + rest;
    }).join("[ \\u00a0-]");
  }

  return (begriffe, sprache, thema) => {
    const formen = begriffe.filter(g => !NUR_EIGENES_THEMA.has(g.id) || g.thema.includes(thema)).flatMap(g => (FORMEN[sprache][g.id] || [muster(g.begriff[sprache], sprache)]).map(form => ({ id: g.id, form })))
      .sort((a, b) => b.form.length - a.form.length);
    // Längere Formen stehen vorn: „Neutrino-Oszillation“ gewinnt vor „Neutrino“.
    const suche = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${formen.map(f => `(${f.form})`).join("|")})${ENDUNG[sprache]}(?![\\p{L}\\p{N}])`, "gu");
    return satz => [...satz.matchAll(suche)].map(m => ({ id: formen[m.slice(1).findIndex(x => x !== undefined)].id, von: m.index, bis: m.index + m[0].length }));
  };
})();
