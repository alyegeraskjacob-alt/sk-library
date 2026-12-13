$("subs").addEventListener("click", function (e) {
  var b = e.target.closest("[data-sp]");
  if (!b) return;
  var k = b.dataset.sp;
  if (k === "new") return newShelf();
  if (k.indexOf("acc:") === 0) state.acc = k.slice(4); else state.shelf = k.slice(6);
  draw();
});

/* ---------- Fiche d’un ouvrage ---------- */
function shareHtml(b) {
  var u = encodeURIComponent(bookUrl(b)), t = encodeURIComponent(b.t + " – SK DIGITAL LIBRARY");
  var L = [["WhatsApp", "https://wa.me/?text=" + t + "%20" + u], ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
    ["X", "https://twitter.com/intent/tweet?text=" + t + "&url=" + u], ["Telegram", "https://t.me/share/url?url=" + u + "&text=" + t]];
  return L.map(function (x) { return '<a href="' + x[1] + '" target="_blank" rel="noopener noreferrer">' + x[0] + "</a>"; }).join("") +
    '<button type="button" data-copy>Copier le lien</button>';
}

function openBook(i) {
  var b = BOOKS[i];
  $("dCover").style.cssText = coverCss(b);
  $("dTag").textContent = b.p ? "Premium" : "Gratuit";
  $("dTag").className = "tag" + (b.p ? " p" : "");
  $("dTitle").textContent = b.t;
  $("dMeta").textContent = b.a + " · " + b.c;
  $("dDesc").textContent = b.d;
  $("dExt").hidden = !b.x; if (b.x) $("dExt").href = b.x;
  $("dShare").innerHTML = shareHtml(b);
  $("dShare").dataset.i = i;
  try { history.replaceState(null, "", "?livre=" + encodeURIComponent(bid(b))); } catch (e) {}
  $("dlg").showModal();
}

function shareBook(b) {
  if (navigator.share) { navigator.share({ title: b.t, text: b.t + " – SK DIGITAL LIBRARY", url: bookUrl(b) }).catch(function () {}); return; }
  copyLink(b);
}
function copyLink(b) {
  var u = bookUrl(b);
  if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { notify("Lien copié."); }, function () { prompt("Copiez ce lien :", u); });
  else prompt("Copiez ce lien :", u);
}

$("dShare").addEventListener("click", function (e) {
  if (e.target.closest("[data-copy]")) copyLink(BOOKS[+$("dShare").dataset.i]);
});
$("dClose").onclick = function () { $("dlg").close(); };
$("dlg").addEventListener("click", function (e) { if (e.target === $("dlg")) $("dlg").close(); });
$("dlg").addEventListener("close", function () { try { history.replaceState(null, "", location.pathname); } catch (e) {} });

/* ---------- Grille : ouverture et menu ⋯ ---------- */
$("grid").addEventListener("click", function (e) {
  if (e.target.closest("[data-login]")) { $("authBtn").click(); return; }
  var bk = e.target.closest(".bk");
  if (!bk) return;
  var i = +bk.dataset.i, m = e.target.closest("[data-menu]");
  if (m) return bookMenu(m, i);
  if (e.target.closest("[data-open]")) openBook(i);
});

var popAnchor = null;
function hidePop() { $("pop").hidden = true; popAnchor = null; }
function pop(anchor, html) {
  var p = $("pop");
  if (!p.hidden && popAnchor === anchor) return hidePop();
  p.innerHTML = html; p.hidden = false; popAnchor = anchor;
  var r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px";
  p.style.top = (r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6) + "px";
}

function bookMenu(btn, i) {
  var b = BOOKS[i], f = b.id && FAVS[b.id], a = ' data-i="' + i + '"';
  pop(btn, '<button data-a="open"' + a + ">Voir la fiche</button>" +
    (b.id ? '<button data-a="fav"' + a + ">" + (f ? "Retirer des favoris" : "Ajouter aux favoris") + '</button><button data-a="shelf"' + a + ">Ajouter à une étagère…</button>" : "") +
    '<button data-a="share"' + a + ">Partager</button>");
}

$("pop").addEventListener("click", function (e) {
  var a = e.target.closest("[data-a]");
  if (!a) return;
  var i = +a.dataset.i, b = BOOKS[i], act = a.dataset.a, anchor = popAnchor;
  if (act === "shelf") {
    if (!user) { hidePop(); $("authBtn").click(); return; }
    var h = SHELVES.map(function (s) { return '<button data-a="sh" data-s="' + s.id + '" data-i="' + i + '">' + (s.ids.indexOf(b.id) > -1 ? "✓ " : "") + esc(s.name) + "</button>"; }).join("");
    $("pop").innerHTML = h + '<button data-a="newsh" data-i="' + i + '">+ Nouvelle étagère</button>';
    return;
  }
  hidePop();
  if (act === "open") openBook(i);
  else if (act === "fav") toggleFav(b);
  else if (act === "share") shareBook(b);
  else if (act === "sh") toggleShelf(a.dataset.s, b);
  else if (act === "newsh") newShelf(b);
});

document.addEventListener("click", function (e) { if (!e.target.closest("#pop,[data-menu],#bellBtn")) hidePop(); });
addEventListener("scroll", hidePop, { passive: true });
addEventListener("resize", hidePop);
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { hidePop(); closeDrawer(); } });

$("bellBtn").onclick = function (e) {
  pop(e.currentTarget, '<p class="pophd">Nouveautés</p>' + BOOKS.slice(0, 6).map(function (b) {
    return '<button data-a="open" data-i="' + BOOKS.indexOf(b) + '">' + esc(b.t) + "<small>" + esc(b.a) + "</small></button>";
  }).join(""));
};

/* ---------- Étagères ---------- */
function newShelf(book) {
  if (!user || !sb) { $("authBtn").click(); return; }
  var n = prompt("Nom de la nouvelle étagère :");
  if (!n || !n.trim()) return;
  sb.from("shelves").insert({ user_id: user.id, name: n.trim().slice(0, 40) }).select("id,name").single().then(function (r) {
    if (r.error || !r.data) { notify("Création impossible. Avez-vous lancé phase8_collection.sql ?"); return; }
    SHELVES.push({ id: r.data.id, name: r.data.name, ids: [] });
    if (book && book.id) { toggleShelf(r.data.id, book); return; }
    state.view = "library"; state.shelf = String(r.data.id); draw();
  });
}

function toggleShelf(sid, b) {
  var sh = SHELVES.filter(function (x) { return String(x.id) === String(sid); })[0];
  if (!sh || !b.id) return;
  var has = sh.ids.indexOf(b.id) > -1;
  var q = has ? sb.from("shelf_books").delete().match({ shelf_id: sh.id, book_id: b.id }) : sb.from("shelf_books").insert({ shelf_id: sh.id, book_id: b.id });
  q.then(function (r) {
    if (r.error) { notify("Action impossible."); return; }
    if (has) sh.ids.splice(sh.ids.indexOf(b.id), 1); else sh.ids.push(b.id);
    notify(has ? "Retiré de l’étagère." : "Ajouté à « " + sh.name + " ».");
    draw();
  });
}

$("delShelf").onclick = function () {
  var sh = curShelf();
  if (!sh || !confirm("Supprimer l’étagère « " + sh.name + " » ? Les livres ne sont pas supprimés.")) return;
  sb.from("shelves").delete().eq("id", sh.id).then(function (r) {
    if (r.error) { notify("Suppression impossible."); return; }
    SHELVES.splice(SHELVES.indexOf(sh), 1); state.shelf = "all"; draw();
  });
};

/* ---------- Menu mobile ---------- */
function closeDrawer() { $("drawer").hidden = true; $("scrim").hidden = true; $("menuBtn").setAttribute("aria-expanded", "false"); }
$("menuBtn").onclick = function () { $("drawer").hidden = false; $("scrim").hidden = false; $("menuBtn").setAttribute("aria-expanded", "true"); };
$("scrim").onclick = closeDrawer;
$("drawer").addEventListener("click", function (e) {
  var a = e.target.closest("a, [data-go]");
  if (!a) return;
  closeDrawer();
  var h = a.getAttribute("href") || "";
  if (h.charAt(0) === "#" && $("more").hidden) { state.view = "discover"; draw(); }
  if (a.dataset.go === "premium") $("goPremium").click();
});

/* ---------- Réseaux sociaux (js/config.js) ---------- */
function buildSocial() {
  var S = typeof SOCIAL !== "undefined" ? SOCIAL : {};
  var N = { facebook: "Facebook", instagram: "Instagram", x: "X", youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn", telegram: "Telegram", whatsapp: "WhatsApp" };
  var h = Object.keys(N).filter(function (k) { return /^https:\/\//.test(S[k] || ""); })
    .map(function (k) { return '<a href="' + esc(S[k]) + '" target="_blank" rel="noopener noreferrer">' + N[k] + "</a>"; });
  if (/^[^\s@]+@[^\s@]+$/.test(S.email || "")) h.push('<a href="mailto:' + esc(S.email) + '">E-mail</a>');
  document.querySelectorAll(".social").forEach(function (el) { el.innerHTML = h.join(""); el.hidden = !h.length; });
}

/* ---------- Application installable (Android) ---------- */
var installEvt = null;
addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; $("installBtn").hidden = false; });
$("installBtn").onclick = function () { if (installEvt) { installEvt.prompt(); installEvt = null; $("installBtn").hidden = true; } };
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(function () {});

$("authorCta").onclick = function () { location.href = "auteur.html"; };

/* ---------- Démarrage ---------- */
var params = new URLSearchParams(location.search);
if (params.get("q")) $("q").value = params.get("q");
buildSocial();
loadBooks().then(function () {
  buildChips(); draw();
  var want = params.get("livre");
  if (want) {
    for (var i = 0; i < BOOKS.length; i++) if (bid(BOOKS[i]) === want) { openBook(i); break; }
  }
});
                             
