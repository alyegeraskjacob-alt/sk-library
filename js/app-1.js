/* SK DIGITAL LIBRARY – catalogue, vues (Découvrir, Ma bibliothèque, Favoris), étagères,
   partage, menu, bulles et application installable. */

var BOOKS = [
  {"t": "Les Misérables", "a": "Victor Hugo", "c": "Littérature et romans", "p": 0, "col": "#6b1f2e", "d": "Grande fresque du XIXe siècle autour de Jean Valjean, ancien forçat en quête de rédemption.", "x": "https://www.gutenberg.org/ebooks/search/?query=Les+Mis%C3%A9rables"},
  {"t": "Germinal", "a": "Émile Zola", "c": "Littérature et romans", "p": 0, "col": "#3b3f8f", "d": "Roman sur la vie, la misère et la révolte des mineurs du nord de la France.", "x": "https://www.gutenberg.org/ebooks/search/?query=Germinal"},
  {"t": "Candide ou l’Optimisme", "a": "Voltaire", "c": "Littérature et romans", "p": 0, "col": "#a2531a", "d": "Conte philosophique et satirique : les mésaventures d’un jeune homme à qui l’on disait vivre dans le meilleur des mondes.", "x": "https://www.gutenberg.org/ebooks/search/?query=Candide"},
  {"t": "Madame Bovary", "a": "Gustave Flaubert", "c": "Littérature et romans", "p": 0, "col": "#7a2f5a", "d": "Portrait d’une femme de province que l’ennui et les illusions romanesques conduisent à sa perte.", "x": "https://www.gutenberg.org/ebooks/search/?query=Madame+Bovary"},
  {"t": "Le Tour du monde en quatre-vingts jours", "a": "Jules Verne", "c": "Littérature et romans", "p": 0, "col": "#1d4f7a", "d": "Le pari de Phileas Fogg : faire le tour de la Terre en quatre-vingts jours.", "x": "https://www.gutenberg.org/ebooks/search/?query=Tour+du+monde+en+quatre-vingts+jours"},
  {"t": "Fables", "a": "Jean de La Fontaine", "c": "Littérature et romans", "p": 0, "col": "#0b6b5c", "d": "Recueil de fables en vers où les animaux illustrent les travers des humains.", "x": "https://www.gutenberg.org/ebooks/search/?query=La+Fontaine+Fables"},
  {"t": "Discours de la méthode", "a": "René Descartes", "c": "Philosophie", "p": 0, "col": "#0a1f52", "d": "Texte fondateur de la pensée moderne sur la manière de bien conduire sa raison.", "x": "https://www.gutenberg.org/ebooks/search/?query=Discours+de+la+m%C3%A9thode"},
  {"t": "Du contrat social", "a": "Jean-Jacques Rousseau", "c": "Philosophie", "p": 0, "col": "#123a8f", "d": "Réflexion sur la légitimité du pouvoir politique et la souveraineté du peuple.", "x": "https://www.gutenberg.org/ebooks/search/?query=Du+contrat+social"},
  {"t": "De l’origine des espèces", "a": "Charles Darwin", "c": "Sciences", "p": 0, "col": "#1d4f7a", "d": "Ouvrage fondateur de la théorie de l’évolution par sélection naturelle.", "x": "https://www.gutenberg.org/ebooks/search/?query=Darwin+origine+des+esp%C3%A8ces"},
  {"t": "Introduction à l’étude de la médecine expérimentale", "a": "Claude Bernard", "c": "Médecine", "p": 0, "col": "#0b6b5c", "d": "Les principes de la méthode expérimentale appliquée à la physiologie et à la médecine.", "x": "https://www.gutenberg.org/ebooks/search/?query=Claude+Bernard+m%C3%A9decine+exp%C3%A9rimentale"},
  {"t": "Candide (lecture audio)", "a": "Voltaire", "c": "Livres audio", "p": 0, "col": "#a2531a", "d": "Écoutez Candide lu à voix haute par des bénévoles, sur LibriVox.", "x": "https://librivox.org/search?q=candide"},
  {"t": "Fables de La Fontaine (lecture audio)", "a": "Jean de La Fontaine", "c": "Livres audio", "p": 0, "col": "#6b1f2e", "d": "Les fables en version audio gratuite, sur LibriVox.", "x": "https://librivox.org/search?q=fables+la+fontaine"}
];

var CATINFO = [
  ["Médecine"], ["Sciences"], ["Littérature et romans"], ["Cours universitaires"], ["Développement personnel"], ["Livres audio"],
  ["Documents scientifiques"], ["Mémoires et travaux académiques"], ["Histoire et géographie"], ["Philosophie"],
  ["Économie et gestion"], ["Informatique et technologies"]
];

var $ = function (id) { return document.getElementById(id); };
/* État partagé : auth.js le remplit à la connexion */
var sb = null, user = null, profile = null, FAVS = {}, HIST = [], SHELVES = [];
var state = { view: "discover", cat: "Toutes", acc: "", shelf: "all", mode: "grid" };
var RATE = {}; // notes moyennes par ouvrage (reviews.js)

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (m) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m];
  });
}

function notify(t) {
  var b = $("banner");
  b.textContent = t; b.hidden = false;
  clearTimeout(notify.t); notify.t = setTimeout(function () { b.hidden = true; }, 5000);
}
$("banner").addEventListener("click", function () { this.hidden = true; });

/* ---------- Données ---------- */
function fetchBooks(extra) {
  var url = SUPABASE_URL + "/rest/v1/books?select=id,title,author,description,is_premium,cover_color,cover_url,file_path,audio_path,downloadable," +
    extra + "categories(name)&status=eq.published&order=created_at.desc";
  return fetch(url, { headers: SUPABASE_ANON_KEY.indexOf("sb_") === 0 ? { apikey: SUPABASE_ANON_KEY } : { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
}

var FULL = "external_url,created_at,language,original_language,is_translation,subtitle,publisher,publication_year,pages,isbn,license,keywords,";
/* Lit les ouvrages publiés dans Supabase ; sinon garde les exemples locaux. */
function loadBooks() {
  if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL || !SUPABASE_ANON_KEY) return Promise.resolve(BOOKS);
  return fetchBooks(FULL).catch(function () { return fetchBooks("external_url,"); }).catch(function () { return fetchBooks(""); })
    .then(function (rows) {
      BOOKS = rows.map(function (x) {
        return {
          id: x.id, t: x.title, a: x.author, d: x.description || "",
          lg: x.language || "fr", olg: x.original_language || "", tr: !!x.is_translation, st: x.subtitle || "", pub: x.publisher || "",
          yr: x.publication_year || 0, pg: x.pages || 0, isbn: x.isbn || "", lic: x.license || "", kw: x.keywords || "", cr: x.created_at || "",
          c: x.categories ? x.categories.name : "Autres",
          p: x.is_premium ? 1 : 0, col: x.cover_color || "#123a8f",
          u: x.cover_url, f: x.file_path, au: x.audio_path, dl: !!x.downloadable,
          x: x.external_url && /^https:\/\//.test(x.external_url) ? x.external_url : ""
        };
      });
      return BOOKS;
    })
    .catch(function () { return BOOKS; });
}

/* Style de couverture : image si cover_url existe, sinon couleur */
function coverCss(b) {
  var c = "background:" + b.col;
  if (b.u && /^https:\/\//.test(b.u)) {
    var u = encodeURI(b.u).replace(/['()]/g, function (m) { return "%" + m.charCodeAt(0).toString(16); });
    c = "background:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.35)),url('" + u + "') center/cover," + b.col;
  }
  return c;
}

function bid(b) { return b.id || "ex" + BOOKS.indexOf(b); }
function bookUrl(b) { return location.origin + location.pathname + "?livre=" + encodeURIComponent(bid(b)); }

/* ---------- Vues et filtres ---------- */
function inLib(b) {
  return !!b.id && (FAVS[b.id] || HIST.indexOf(b.id) > -1 || SHELVES.some(function (s) { return s.ids.indexOf(b.id) > -1; }));
}

function curShelf() { return SHELVES.filter(function (s) { return String(s.id) === String(state.shelf); })[0]; }

function pool() {
  if (state.view === "favs") return BOOKS.filter(function (b) { return b.id && FAVS[b.id]; });
  if (state.view === "library") {
    var s = state.shelf, sh = curShelf();
    if (s === "fav") return BOOKS.filter(function (b) { return b.id && FAVS[b.id]; });
    if (s === "recent") return HIST.map(function (id) { return BOOKS.filter(function (b) { return b.id === id; })[0]; }).filter(Boolean);
    if (sh) return BOOKS.filter(function (b) { return b.id && sh.ids.indexOf(b.id) > -1; });
    return BOOKS.filter(inLib);
  }
  return BOOKS;
}

function sp(key, label, n, on) {
  return '<button class="sp" type="button" data-sp="' + key + '" aria-pressed="' + on + '">' + esc(label) + (n === null ? "" : "<i>" + n + "</i>") + "</button>";
}

function drawSubs(base) {
  var h = "";
  if (state.view === "discover") {
    var free = base.filter(function (b) { return !b.p; }).length;
    h = sp("acc:", "Tous les livres", base.length, state.acc === "") + sp("acc:0", "Gratuits", free, state.acc === "0") + sp("acc:1", "Premium", base.length - free, state.acc === "1");
  } else if (state.view === "library" && user) {
    var fav = BOOKS.filter(function (b) { return b.id && FAVS[b.id]; }).length;
    h = sp("shelf:all", "Tous mes livres", BOOKS.filter(inLib).length, state.shelf === "all") +
      sp("shelf:fav", "Favoris", fav, state.shelf === "fav") +
      sp("shelf:recent", "Récents", HIST.length, state.shelf === "recent") +
      SHELVES.map(function (s) { return sp("shelf:" + s.id, s.name, s.ids.length, String(state.shelf) === String(s.id)); }).join("") +
      '<button class="sp add" type="button" data-sp="new">+ Nouvelle étagère</button>';
  }
  $("subs").innerHTML = h;
}

function card(b) {
  var i = BOOKS.indexOf(b), r = RATE[b.id];
  return '<div class="bk" data-i="' + i + '">' +
    '<button class="cvbtn" type="button" data-open aria-label="Ouvrir ' + esc(b.t) + '"><span class="cv" style="' + esc(coverCss(b)) + '">' +
    (b.u ? "" : '<span class="cvt">' + esc(b.t) + "</span>") + "</span></button>" +
    (b.p ? '<span class="tag p">Premium</span>' : "") + '<span class="plank"></span>' +
    '<button class="ttl" type="button" data-open><b>' + esc(b.t) + "</b><small>Auteur : " + esc(b.a) + "</small>" +
    (r ? '<small class="stars">★ ' + r.avg.toFixed(1) + " (" + r.n + ")</small>" : "") + "</button>" +
    '<button class="dots" type="button" data-menu aria-label="Options" aria-haspopup="true">&#8943;</button></div>';
}

function draw() {
  if (window.drawNew) return drawNew();
  var q = $("q").value.trim().toLowerCase(), v = state.view;
  var T = { discover: ["Catalogue", "Tous les livres"], library: ["Ma bibliothèque", "Ma collection"], favs: ["Favoris", "Mes favoris"] }[v];
  $("viewTitle").textContent = T[0]; $("allTitle").textContent = T[1];
  document.querySelectorAll("[data-view]").forEach(function (b) { b.setAttribute("aria-current", b.dataset.view === v ? "page" : "false"); });
  $("more").hidden = v !== "discover";
  $("activity").hidden = !(v === "library" && user);
  if (user) { $("aRead").textContent = HIST.length; $("aFav").textContent = Object.keys(FAVS).length; }
  $("grid").className = "lib" + (state.mode === "list" ? " list" : "");
  $("vGrid").setAttribute("aria-pressed", state.mode === "grid"); $("vList").setAttribute("aria-pressed", state.mode === "list");
  $("delShelf").hidden = !(v === "library" && curShelf());

  if (v !== "discover" && !user) {
    $("subs").innerHTML = ""; $("count").textContent = "";
    $("grid").innerHTML = '<div class="empty">Connectez-vous pour retrouver ' + (v === "favs" ? "vos favoris" : "votre bibliothèque") + '.<br><button class="btn" type="button" data-login>Se connecter</button></div>';
    return;
  }
  var base = pool();
  drawSubs(base);
  var list = base.filter(function (b) {
    return (state.cat === "Toutes" || b.c === state.cat) && (state.acc === "" || String(b.p) === state.acc || v !== "discover") &&
      (!q || (b.t + " " + b.a + " " + b.c + " " + b.d).toLowerCase().indexOf(q) > -1);
  });
  $("count").textContent = list.length + (list.length > 1 ? " ouvrages" : " ouvrage");
  $("grid").innerHTML = list.length ? list.map(card).join("") :
    '<p class="empty">' + (v === "discover" ? "Aucun résultat. Essayez un autre mot-clé ou une autre catégorie." : "Rien ici pour l’instant. Ajoutez des favoris depuis le catalogue.") + "</p>";
}

function buildChips() {
  var base = CATINFO.map(function (c) { return c[0]; });
  var extra = BOOKS.map(function (b) { return b.c; }).filter(function (c, i, a) { return a.indexOf(c) === i && base.indexOf(c) < 0; });
  $("chips").innerHTML = "";
  ["Toutes"].concat(base, extra).forEach(function (c) {
    var b = document.createElement("button");
    b.className = "chip"; b.type = "button"; b.textContent = c === "Toutes" ? "Tous" : c;
    b.setAttribute("aria-pressed", c === state.cat);
    b.onclick = function () {
      state.cat = c;
      [].forEach.call($("chips").children, function (x) { x.setAttribute("aria-pressed", x === b); });
      draw();
    };
    $("chips").appendChild(b);
  });
}

function setView(v) {
  state.view = v; state.shelf = "all";
  draw();
  $("catalogue").scrollIntoView();
}

document.querySelectorAll("[data-view]").forEach(function (b) { b.onclick = function () { setView(b.dataset.view); }; });
$("setBtn").onclick = function () { $("authBtn").click(); };
$("storeBtn").onclick = function () { $("goPremium").click(); };
$("vGrid").onclick = function () { state.mode = "grid"; draw(); };
$("vList").onclick = function () { state.mode = "list"; draw(); };
$("q").addEventListener("input", draw);
$("searchForm").addEventListener("submit", function (e) { e.preventDefault(); $("catalogue").scrollIntoView(); });
           
