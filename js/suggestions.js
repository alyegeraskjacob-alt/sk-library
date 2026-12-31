/* SK DIGITAL LIBRARY – « Continuer la lecture » (catalogue) et « Livres similaires » (fiche d'un livre).
   Ce fichier se charge APRÈS tous les autres, avant reglages.js et les fichiers langue-*.js. */

function kwList(b) { return String(b.kw || "").toLowerCase().split(/[,;]\s*/).filter(Boolean); }

/* Livres proches d'un livre : même auteur, même catégorie, même langue, mots-clés communs */
function similar(b, all, n) {
  var kw = kwList(b);
  return all.filter(function (x) { return x !== b && !(x.id && x.id === b.id); }).map(function (x) {
    var s = 0;
    if (x.c === b.c) s += 3;
    if (x.a && x.a === b.a) s += 4;
    if ((x.lg || "fr") === (b.lg || "fr")) s += 1;
    kwList(x).forEach(function (k) { if (kw.indexOf(k) > -1) s += 2; });
    return { b: x, s: s };
  }).filter(function (r) { return r.s >= 4; }).sort(function (p, q) { return q.s - p.s; }).slice(0, n).map(function (r) { return r.b; });
}

var _openSug = openBook;
openBook = function (i) {
  _openSug(i);
  var b = BOOKS[i], d = $("dSim");
  if (!d) {
    d = document.createElement("div"); d.id = "dSim"; d.className = "rev";
    $("dShare").insertAdjacentElement("afterend", d);
    d.addEventListener("click", function (e) {
      var x = e.target.closest("[data-sim]");
      if (x) { $("dlg").close(); openBook(+x.dataset.sim); }
    });
  }
  var list = similar(b, BOOKS, 6);
  d.hidden = !list.length;
  d.innerHTML = list.length ? "<h4>Livres similaires</h4>" + list.map(function (x) {
    return '<p style="margin:2px 0"><button class="lnk" type="button" data-sim="' + BOOKS.indexOf(x) + '">' + esc(x.t) + "</button> " + esc(x.a) + "</p>";
  }).join("") : "";
};

/* Continuer la lecture : jusqu'à 4 livres commencés, tout en haut du catalogue */
function renderCont() {
  var box = $("cont");
  if (!box) {
    box = document.createElement("div"); box.id = "cont";
    document.querySelector(".coll .head").insertAdjacentElement("beforebegin", box);
    box.addEventListener("click", function (e) {
      var bk = e.target.closest(".bk");
      if (!bk) return;
      var i = +bk.dataset.i, m = e.target.closest("[data-menu]");
      if (m) return bookMenu(m, i);
      if (e.target.closest("[data-open]")) openBook(i);
    });
  }
  var list = [];
  if (state.view === "discover" && user && state.cat === "Toutes" && !$("q").value.trim() && typeof inProgress === "function")
    list = HIST.map(function (id) { return BOOKS.filter(function (b) { return b.id === id; })[0]; }).filter(function (b) { return b && inProgress(b); }).slice(0, 4);
  box.hidden = !list.length;
  box.innerHTML = list.length ? '<h4 style="margin:6px 0 12px">Continuer la lecture</h4><div class="lib">' + list.map(card).join("") + '</div><hr style="border:0;border-top:1px solid var(--line);margin:18px 0">' : "";
}
var _drawSug = drawNew;
drawNew = function () { _drawSug(); renderCont(); };
draw();
