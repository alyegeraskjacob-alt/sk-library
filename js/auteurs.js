/* SK DIGITAL LIBRARY – pages publiques des auteurs : section « Nos auteurs », page d'un auteur,
   lien depuis la fiche d'un livre, adresse partageable (?auteur=...). Ce fichier se charge APRÈS tous les autres. */

function safeUrl(u) { return /^https:\/\//.test(u || "") ? u : ""; }

function authorHtml(a) {
  var img = safeUrl(a.avatar);
  return (img ? '<img class="aupic" src="' + esc(img) + '" alt="" width="84" height="84">' : "") +
    "<h3>" + esc(a.name) + "</h3>" +
    (a.bio ? '<p class="aubio">' + esc(a.bio) + "</p>" : "") +
    "<h4>" + (a.books.length ? (a.books.length > 1 ? a.books.length + " livres" : "1 livre") + " dans la bibliothèque" : "Aucun livre publié pour l’instant") + "</h4>" +
    '<ul class="aubooks">' + a.books.map(function (b) {
      return '<li><button class="lnk" type="button" data-bk="' + esc(b.id) + '">' + esc(b.title) + "</button> " + esc(b.category || "") + "</li>";
    }).join("") + "</ul>";
}

function openAuthor(id) {
  if (!sb || !id) return;
  var d = $("auDlg");
  if (!d) {
    d = document.createElement("dialog"); d.id = "auDlg";
    d.innerHTML = '<div class="dbody"><div id="auBody"></div><div class="dact"><button class="btn alt" id="auShare" type="button">Copier le lien de la page</button><button class="btn" id="auClose" type="button">Fermer</button></div></div>';
    document.body.appendChild(d);
    $("auClose").onclick = function () { d.close(); };
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { try { history.replaceState(null, "", location.pathname); } catch (e) {} });
    $("auBody").addEventListener("click", function (e) {
      var b = e.target.closest("[data-bk]");
      if (!b) return;
      for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].id === b.dataset.bk) { d.close(); openBook(i); return; }
    });
    $("auShare").onclick = function () {
      var u = location.origin + location.pathname + "?auteur=" + encodeURIComponent(d.dataset.id);
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { notify("Lien copié."); }, function () { prompt("Copiez ce lien :", u); });
      else prompt("Copiez ce lien :", u);
    };
  }
  $("auBody").innerHTML = "<p>Chargement…</p>"; d.dataset.id = id;
  sb.rpc("public_author", { p_id: id }).then(function (r) {
    if (r.error || !r.data) { $("auBody").innerHTML = "<p>Cette page d’auteur n’est pas disponible.</p>"; return; }
    $("auBody").innerHTML = authorHtml(r.data);
    try { history.replaceState(null, "", "?auteur=" + encodeURIComponent(id)); } catch (e) {}
  });
  d.showModal();
}

/* Section « Nos auteurs » sur la page d'accueil */
function loadAuthors() {
  if (!sb) return;
  sb.rpc("public_authors").then(function (r) {
    var list = r.data || [], s = $("auSec");
    if (!list.length) { if (s) s.hidden = true; return; }
    if (!s) {
      s = document.createElement("section"); s.id = "auSec";
      s.innerHTML = '<div class="wrap"><h2>Nos auteurs</h2><p class="lead">Des auteurs et chercheurs qui publient sur la bibliothèque.</p><div class="cats" id="auList"></div></div>';
      var a = $("apropos"); if (a) a.insertAdjacentElement("beforebegin", s); else $("more").appendChild(s);
      $("auList").addEventListener("click", function (e) { var b = e.target.closest("[data-au]"); if (b) openAuthor(b.dataset.au); });
    }
    s.hidden = false;
    $("auList").innerHTML = list.map(function (a) {
      return '<button class="cat" type="button" data-au="' + esc(a.id) + '"><b>' + esc(a.name) + "</b><span>" + a.books + (a.books > 1 ? " livres" : " livre") + "</span></button>";
    }).join("");
  });
}

/* Lien « Voir la page de l'auteur » dans la fiche d'un livre */
var _openAuteurs = openBook;
openBook = function (i) {
  _openAuteurs(i);
  var b = BOOKS[i], l = $("dAuPage");
  if (!l) {
    l = document.createElement("button"); l.id = "dAuPage"; l.type = "button"; l.className = "lnk";
    $("dMeta").insertAdjacentElement("afterend", l);
    l.onclick = function () { $("dlg").close(); openAuthor(l.dataset.id); };
  }
  l.hidden = true;
  if (!sb || !b.id) return;
  sb.rpc("book_author_page", { p_book: b.id }).then(function (r) {
    var x = r.data && r.data[0];
    if (!x || !curBook || curBook.id !== b.id) return;
    l.dataset.id = x.id; l.textContent = "Voir la page de l’auteur : " + x.name; l.hidden = false;
  });
};

var auCss = document.createElement("style");
auCss.textContent = ".aupic{float:left;width:84px;height:84px;border-radius:50%;object-fit:cover;margin:0 14px 8px 0}.aubio{white-space:pre-wrap;overflow-wrap:anywhere}" +
  ".aubooks{padding-left:20px;clear:both}.aubooks li{margin:6px 0}#auSec{padding:50px 0}";
document.head.appendChild(auCss);

loadAuthors();
var wantAuthor = new URLSearchParams(location.search).get("auteur");
if (wantAuthor) openAuthor(wantAuthor);
