// Seite mit zwei Ansichten: das Spektrum (js/spektrum.js) und „Von klein bis groß“ (js/groessen.js). Die gemeinsamen Teile stehen in js/band.js.
// Die Adresse nennt die Ansicht (skalen.html?ansicht=groessen); ohne Angabe gilt das Spektrum.
(() => {
  "use strict";
  const { skalenseite } = window.Sprache;
  const B = window.Band, gewuenscht = B.adresse.get("ansicht");
  const ansicht = window.ANSICHTEN[gewuenscht] ? gewuenscht : "spektrum";
  // Logarithmischer Maßstab: links und rechts sind Zehnerpotenzen in Metern.
  const massstab = (links, rechts) => B.massstab(meter => (links - Math.log10(meter)) / (links - rechts) * 100);
  B.seite("skalen", [["spektrum", "spektrum", skalenseite("spektrum")], ["groessen", "groessenTitel", skalenseite("groessen")]], ansicht, window.ANSICHTEN[ansicht]({ ...B, massstab }));
})();
