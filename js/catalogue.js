/* SK DIGITAL LIBRARY – catalogue avancé : langues, filtres, tri, recherche, suggestions, pagination.
   Ce fichier se charge APRÈS tous les autres. */

var LANGS = { fr: "Français", en: "Anglais", es: "Espagnol", pt: "Portugais", de: "Allemand", ar: "Arabe", other: "Autres langues" };
var PAGE = 24, POP = {}, HKEY = "skdl:recherches";
state.lang = ""; state.fmt = ""; state.nw = false; state.pop = false; state.sort = "recent"; state.n = PAGE;

/* ---------- Recherche, filtres, tri (sans accents ni majuscules) ---------- */
function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function haystack(b) { return norm([b.t, b.st, b.a, b.pub, b.isbn, b.kw, b.c, LANGS[b.lg] || "", b.d].join(" ")); }
function matches(b, q) {
  if (!q) return true;
  var h = haystack(b);
  return norm(q).split(/\s+/).filter(Boolean).every(function (w) { return h.indexOf(w) > -1; });
}

function filterBooks(base, st, q, v) {
  var cut = Date.now() - 30 * 864e5, d = v === "discover";
  return base.filter(function (b) {
    if (st.cat !== "Toutes" && b.c !== st.cat) return false;
    if (d && st.acc !== "" && String(b.p) !== st.acc) return false;
    if (d && st.lang && (b.lg || "fr") !== st.lang) return false;
    if (d && st.fmt === "pdf" && !b.f) return false;
    if (d && st.fmt === "audio" && !(b.au || b.c === "Livres audio")) return false;
    if (d && st.fmt === "ext" && !b.x) return false;
    if (d && st.nw && !(b.cr && new Date(b.cr).getTime() > cut)) return false;
    if (d && st.pop && !POP[b.id]) return false;
    return matches(b, q);
  });
}

function sortBooks(list, mode) {
  var l = list.slice();
  if (mode === "az") l.sort(function (a, b) { return a.t.localeCompare(b.t, "fr"); });
  else if (mode === "year") l.sort(function (a, b) { return (b.yr || 0) - (a.yr || 0); });
  else if (mode === "pop") l.sort(function (a, b) { return (POP[b.id] || 0) - (POP[a.id] || 0); });
  return l;
}

/* ---------- Historique et suggestions de recherche ---------- */
function history() { try { return JSON.parse(localStorage.getItem(HKEY) || "[]"); } catch (e) { return []; } }
function remember(q) {
  q = (q || "").trim();
  if (q.length < 2) return;
  var h = history().filter(function (x) { return x !== q; }); h.unshift(q);
  try { localStorage.setItem(HKEY, JSON.stringify(h.slice(0, 8))); } catch (e) {}
  fillSuggest();
}
function fillSuggest() {
  var dl = $("sug");
  if (!dl) { dl = document.createElement("datalist"); dl.id = "sug"; document.body.appendChild(dl); $("q").setAttribute("list", "sug"); }
  var seen = {}, out = [];
  history().concat(BOOKS.map(function (b) { return b.t; }), BOOKS.map(function (b) { return b.a; })).forEach(function (s) {
    if (s && !seen[s] && out.length < 80) { seen[s] = 1; out.push(s); }
  });
  dl.innerHTML = out.map(function (s) { return '<option value="' + esc(s) + '">'; }).join("");
  fillSuggest.n = BOOKS.length;
}

/* ---------- Affichage ---------- */
function fp(k, label, on, n) {
  return '<button class="sp sm" type="button" data-f="' + k + '" aria-pressed="' + on + '">' + esc(label) + (n ? "<i>" + n + "</i>" : "") + "</button>";
}

function extraSubs(base) {
  if (state.view !== "discover") return;
  var cnt = {};
  base.forEach(function (b) { var c = b.lg || "fr"; cnt[c] = (cnt[c] || 0) + 1; });
  var h = '<div class="fr2">' + fp("new", "Nouveautés", state.nw) + fp("pop", "Populaires", state.pop) + fp("fmt:pdf", "PDF", state.fmt === "pdf") +
    fp("fmt:audio", "Audio", state.fmt === "audio") + fp("fmt:ext", "Lien externe", state.fmt === "ext") + "</div>";
  var codes = Object.keys(cnt).sort();
  if (codes.length > 1 || state.lang) {
    h += '<div class="fr2">' + fp("lang:", "Toutes les langues", state.lang === "") +
      codes.map(function (c) { return fp("lang:" + c, LANGS[c] || c, state.lang === c, cnt[c]); }).join("") + "</div>";
  }
  $("subs").insertAdjacentHTML("beforeend", h);
}

function card2(b) {
  return card(b).replace('<span class="plank">', '<span class="lg">' + esc((b.lg || "fr").toUpperCase()) + '</span><span class="plank">');
}

function ensureSort() {
  if ($("sort")) return;
  var s = document.createElement("select");
  s.id = "sort"; s.setAttribute("aria-label", "Trier les ouvrages");
  s.innerHTML = '<option value="recent">Plus récents</option><option value="az">Titre A–Z</option><option value="year">Année de publication</option><option value="pop">Populaires</option>';
  s.onchange = function () { state.sort = s.value; draw(); };
  $("viewTitle").parentNode.insertBefore(s, document.querySelector(".vt"));
}

function drawNew() {
  var q = $("q").value.trim(), v = state.view;
  var T = { discover: ["Catalogue", "Tous les livres"], library: ["Ma bibliothèque", "Ma collection"], favs: ["Favoris", "Mes favoris"] }[v];
  $("viewTitle").textContent = T[0]; $("allTitle").textContent = T[1];
  document.querySelectorAll("[data-view]").forEach(function (b) { b.setAttribute("aria-current", b.dataset.view === v ? "page" : "false"); });
  $("more").hidden = v !== "discover";
  $("activity").hidden = !(v === "library" && user);
  if (user) { $("aRead").textContent = HIST.length; $("aFav").textContent = Object.keys(FAVS).length; }
  $("grid").className = "lib" + (state.mode === "list" ? " list" : "");
  $("vGrid").setAttribute("aria-pressed", state.mode === "grid"); $("vList").setAttribute("aria-pressed", state.mode === "list");
  $("delShelf").hidden = !(v === "library" && curShelf());
  ensureSort(); $("sort").value = state.sort; $("sort").hidden = v !== "discover";
  if (fillSuggest.n !== BOOKS.length) fillSuggest();

  if (v !== "discover" && !user) {
    $("subs").innerHTML = ""; $("count").textContent = "";
    $("grid").innerHTML = '<div class="empty">Connectez-vous pour retrouver ' + (v === "favs" ? "vos favoris" : "votre bibliothèque") + '.<br><button class="btn" type="button" data-login>Se connecter</button></div>';
    return;
  }
  var base = pool();
  drawSubs(base); extraSubs(base);
  var key = [state.cat, state.acc, state.lang, state.fmt, state.nw, state.pop, state.sort, q, v, state.shelf].join("|");
  if (key !== drawNew.key) { state.n = PAGE; drawNew.key = key; }
  var list = sortBooks(filterBooks(base, state, q, v), state.pop && state.sort === "recent" ? "pop" : state.sort);
  $("count").textContent = list.length + (q ? (list.length > 1 ? " résultats" : " résultat") : (list.length > 1 ? " ouvrages" : " ouvrage"));
  var shown = list.slice(0, state.n);
  $("grid").innerHTML = shown.length
    ? shown.map(card2).join("") + (list.length > shown.length ? '<div style="grid-column:1/-1;text-align:center"><button class="btn alt" type="button" data-f="more">Afficher plus (' + (list.length - shown.length) + ' restants)</button></div>' : "")
    : '<p class="empty">' + (v === "discover" ? "Aucun résultat. Essayez un autre mot-clé, une autre catégorie ou une autre langue." : "Rien ici pour l’instant. Ajoutez des favoris depuis le catalogue.") + "</p>";
}

/* ---------- Actions ---------- */
$("subs").addEventListener("click", function (e) {
  var b = e.target.closest("[data-f]");
  if (!b) return;
  var k = b.dataset.f;
  if (k === "new") state.nw = !state.nw;
  else if (k === "pop") state.pop = !state.pop;
  else if (k.indexOf("fmt:") === 0) state.fmt = state.fmt === k.slice(4) ? "" : k.slice(4);
  else if (k.indexOf("lang:") === 0) state.lang = k.slice(5);
  draw();
});
$("grid").addEventListener("click", function (e) {
  if (e.target.closest('[data-f="more"]')) { state.n += PAGE; draw(); }
});
$("searchForm").addEventListener("submit", function () { remember($("q").value); });
$("q").addEventListener("change", function () { remember($("q").value); });

var css = document.createElement("style");
css.textContent = ".fr2{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px}.sp.sm{padding:6px 12px;font-size:.8rem}" +
  "#sort{margin-left:auto;margin-right:8px;padding:8px;border-radius:8px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font:500 .85rem Manrope,sans-serif;max-width:46vw}" +
  ".lg{position:absolute;top:44px;right:8px;background:rgba(10,31,82,.85);color:#fff;font:700 .65rem Manrope,sans-serif;padding:2px 6px;border-radius:6px;z-index:1}" +
  ".lib.list .lg{display:none}@media (max-width:760px){.lg{right:calc(12% + 4px)}}";
document.head.appendChild(css);

if (sb) {
  sb.rpc("popular_books").then(function (r) {
    if (r.error || !r.data) return;
    r.data.forEach(function (x) { POP[x.book_id] = Number(x.n); });
    draw();
  });
  sb.from("languages").select("code,name").then(function (r) {
    (r.data || []).forEach(function (l) { LANGS[l.code] = l.name; });
    draw();
  });
}
draw();
    
