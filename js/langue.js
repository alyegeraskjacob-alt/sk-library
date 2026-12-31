/* SK DIGITAL LIBRARY – interface en anglais (bouton EN / FR dans l'en-tête).
   Le dictionnaire est dans langue-1.js et langue-2.js. Ce fichier se charge en DERNIER.
   Les livres (titres, descriptions) ne sont jamais traduits ; les pages légales, l'espace auteur et l'administration restent en français. */

var UILANG = (function () { try { return localStorage.getItem("skdl:lang") === "en" ? "en" : "fr"; } catch (e) { return "fr"; } })();
var EN = Object.assign({}, typeof EN1 !== "undefined" ? EN1 : {}, typeof EN2 !== "undefined" ? EN2 : {}, typeof EN3 !== "undefined" ? EN3 : {});

function dur(s) { return s.replace(/^1 mois$/, "1 month").replace(/^1 an$/, "1 year").replace(/^(\d+) mois$/, "$1 months").replace(/^(\d+) ans$/, "$1 years"); }
function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

var RULES = [
  [/^Auteur : (.+)$/, function (m) { return "Author: " + m[1]; }],
  [/^(\d+) ouvrages?$/, function (m) { return plural(+m[1], "book", "books"); }],
  [/^(\d+) résultats?$/, function (m) { return plural(+m[1], "result", "results"); }],
  [/^Afficher plus \((\d+) restants\)$/, function (m) { return "Show more (" + m[1] + " left)"; }],
  [/^Premium jusqu’au (.+)$/, function (m) { return "Premium until " + m[1]; }],
  [/^Membre depuis le (.+)\.$/, function (m) { return "Member since " + m[1] + "."; }],
  [/^Ajouté à « (.+) »\.$/, function (m) { return "Added to “" + m[1] + "”."; }],
  [/^Voir la page de l’auteur : (.+)$/, function (m) { return "View the author page: " + m[1]; }],
  [/^(\d+) livres? dans la bibliothèque$/, function (m) { return plural(+m[1], "book", "books") + " in the library"; }],
  [/^(\d+) livres?$/, function (m) { return plural(+m[1], "book", "books"); }],
  [/^Page (\d+)$/, function (m) { return "Page " + m[1]; }],
  [/^Marque-pages \((\d+)\)$/, function (m) { return "Bookmarks (" + m[1] + ")"; }],
  [/^Reprise à (\d+) min (\d+) s\.$/, function (m) { return "Resumed at " + m[1] + " min " + m[2] + " s."; }],
  [/^Votre avis sera publié sous le nom « (.+) ». Vous pouvez le changer dans Mon espace\.$/, function (m) { return "Your review will be published under the name “" + m[1] + "”. You can change it in My account."; }],
  [/^(\d) sur 5$/, function (m) { return m[1] + " out of 5"; }],
  [/^(\d+) % lu$/, function (m) { return m[1] + " % read"; }],
  [/^Ouvrir (.+)$/, function (m) { return "Open " + m[1]; }],
  [/^Supprimer l’étagère « (.+) » \? Les livres ne sont pas supprimés\.$/, function (m) { return "Delete the shelf “" + m[1] + "”? The books are not deleted."; }],
  [/^(1 mois|1 an|\d+ mois|\d+ ans) : (.+)$/, function (m) { return dur(m[1]) + ": " + m[2]; }],
  [/^(\S+) : (1 mois|1 an|\d+ mois|\d+ ans), (.+)$/, function (m) { return m[1] + ": " + dur(m[2]) + ", " + m[3]; }],
  [/^Si vous êtes auteur, vos ouvrages publiés restent dans la bibliothèque \(écrivez à (.+) pour les retirer\) ; vos soumissions non publiées sont supprimées\.$/,
    function (m) { return "If you are an author, your published books stay in the library (write to " + m[1] + " to have them removed); your unpublished submissions are deleted."; }],
  [/^Activer (.+)$/, null]
].filter(function (r) { return r[1]; });

function tr(s) {
  if (UILANG !== "en" || !s) return s;
  var t = s.trim();
  if (!t) return s;
  var out = EN[t];
  if (out === undefined) {
    for (var i = 0; i < RULES.length; i++) { var m = RULES[i][0].exec(t); if (m) { out = RULES[i][1](m); break; } }
  }
  if (out === undefined && /[.!?] /.test(t)) {          // plusieurs phrases collées : on traduit phrase par phrase
    var parts = t.split(/(?<=[.!?]) /), done = parts.map(function (p) { var q = p.trim(), r = EN[q]; if (r === undefined) { for (var j = 0; j < RULES.length; j++) { var mm = RULES[j][0].exec(q); if (mm) { r = RULES[j][1](mm); break; } } } return r === undefined ? p : r; });
    if (done.join(" ") !== t) out = done.join(" ");
  }
  return out === undefined ? s : s.replace(t, function () { return out; });
}

var ATTRS = ["placeholder", "aria-label", "title", "alt"];
function trNode(n) {
  if (n.nodeType === 3) {
    var p = n.parentNode;
    if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    var v = tr(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
    return;
  }
  if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName)) return;
  ATTRS.forEach(function (a) {
    if (n.hasAttribute(a)) { var w = tr(n.getAttribute(a)); if (w !== n.getAttribute(a)) n.setAttribute(a, w); }
  });
  for (var c = n.firstChild; c; c = c.nextSibling) trNode(c);
}

/* Bouton de langue dans l'en-tête */
(function () {
  var b = document.createElement("button");
  b.id = "langBtn"; b.type = "button"; b.className = "pill"; b.textContent = UILANG === "en" ? "FR" : "EN";
  b.setAttribute("aria-label", UILANG === "en" ? "Passer en français" : "Switch to English");
  b.style.cssText = "padding:6px 10px;font-size:.8rem";
  var a = $("authBtn"); a.parentNode.insertBefore(b, a);
  b.onclick = function () { try { localStorage.setItem("skdl:lang", UILANG === "en" ? "fr" : "en"); } catch (e) {} location.reload(); };
})();

if (UILANG === "en") {
  document.documentElement.lang = "en";
  var _confirm = window.confirm, _prompt = window.prompt;
  window.confirm = function (m) { return _confirm.call(window, tr(m)); };
  window.prompt = function (m, d) { return _prompt.call(window, tr(m), d); };
  document.title = tr(document.title);
  trNode(document.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "childList") m.addedNodes.forEach(trNode);
      else if (m.type === "characterData") trNode(m.target);
      else if (m.type === "attributes") { var v = tr(m.target.getAttribute(m.attributeName)); if (v !== m.target.getAttribute(m.attributeName)) m.target.setAttribute(m.attributeName, v); }
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
