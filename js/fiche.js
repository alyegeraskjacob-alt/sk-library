/* SK DIGITAL LIBRARY – fiche détaillée d'un ouvrage : sous-titre, éditeur, langue, année, pages, ISBN,
   format, source, licence, traduction, bouton Télécharger et données structurées pour Google.
   Ce fichier se charge APRÈS tous les autres. */

var _openFiche = openBook;
openBook = function (i) { _openFiche(i); fiche(BOOKS[i]); };

function ficheHost(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }

function ficheRows(b) {
  var L = typeof LANGS !== "undefined" ? LANGS : {};
  var fm = [b.f && "PDF", (b.au || b.c === "Livres audio") && "Audio", b.x && "Lien externe"].filter(Boolean).join(", ") || "Bientôt disponible";
  var src = b.x ? ficheHost(b.x) : (b.f || b.au ? "SK DIGITAL LIBRARY" : "");
  var rows = [["Auteur", b.a], ["Éditeur", b.pub], ["Langue", L[b.lg || "fr"] || b.lg], ["Catégorie", b.c],
    ["Année", b.yr || ""], ["Pages", b.pg || ""], ["ISBN", b.isbn],
    ["Édition", b.tr ? "Traduction" + (b.olg ? " (langue originale : " + (L[b.olg] || b.olg) + ")" : "") : "Édition originale"],
    ["Format", fm], ["Source", src], ["Licence", b.lic || "Non précisée"], ["Accès", b.p ? "Premium" : "Gratuit"]];
  return rows.filter(function (r) { return r[1]; });
}

function ficheLd(b) {
  var s = $("ldBook");
  if (!s) { s = document.createElement("script"); s.type = "application/ld+json"; s.id = "ldBook"; document.head.appendChild(s); }
  var o = { "@context": "https://schema.org", "@type": "Book", name: b.t, author: { "@type": "Person", name: b.a }, inLanguage: b.lg || "fr", url: bookUrl(b) };
  if (b.d) o.description = b.d;
  if (b.st) o.alternativeName = b.st;
  if (b.pub) o.publisher = b.pub;
  if (b.yr) o.datePublished = String(b.yr);
  if (b.pg) o.numberOfPages = b.pg;
  if (b.isbn) o.isbn = b.isbn;
  if (b.lic) o.license = b.lic;
  s.textContent = JSON.stringify(o);
}

var SEO0 = { title: document.title, desc: (document.querySelector('meta[name="description"]') || {}).content || "", canon: (document.querySelector('link[rel="canonical"]') || {}).href || "" };
function ficheSeo(b) {
  document.title = b.t + (b.a ? " – " + b.a : "") + " – SK DIGITAL LIBRARY";
  var m = document.querySelector('meta[name="description"]'), c = document.querySelector('link[rel="canonical"]');
  if (m) m.setAttribute("content", (b.d || (b.t + " de " + b.a)).slice(0, 160));
  if (c && b.id) c.setAttribute("href", bookUrl(b));
}
function ficheSeoReset() {
  document.title = SEO0.title;
  var m = document.querySelector('meta[name="description"]'), c = document.querySelector('link[rel="canonical"]');
  if (m) m.setAttribute("content", SEO0.desc);
  if (c && SEO0.canon) c.setAttribute("href", SEO0.canon);
}

function fiche(b) {
  ficheSeo(b);
  if (!$("dSub")) { var s = document.createElement("p"); s.id = "dSub"; s.className = "dmeta"; $("dTitle").insertAdjacentElement("afterend", s); }
  $("dSub").textContent = b.st || ""; $("dSub").hidden = !b.st;
  if (!$("dInfo")) { var dl = document.createElement("dl"); dl.id = "dInfo"; dl.className = "dinfo"; $("dDesc").insertAdjacentElement("afterend", dl); }
  $("dInfo").innerHTML = ficheRows(b).map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") +
    '<dt>Conditions</dt><dd><a href="legal.html#conditions" target="_blank" rel="noopener noreferrer">Conditions d’utilisation</a></dd>';
  var d = $("dDl");
  if (!d) {
    d = document.createElement("button"); d.id = "dDl"; d.type = "button"; d.className = "btn alt"; d.textContent = "Télécharger";
    $("dClose").insertAdjacentElement("beforebegin", d); d.onclick = ficheTelecharger;
  }
  d.hidden = !(b.dl && (b.f || b.au));
  ficheLd(b);
}

function ficheTelecharger() {
  var b = curBook;
  if (!b) return;
  var a = access(b);
  if (a !== "ok") { $("dNote").textContent = accessMsg(a); return; }
  var path = b.f || b.au, ext = (path.split(".").pop() || "pdf").toLowerCase();
  var name = b.t.replace(/[^\w\u00C0-\u024F]+/g, "-").replace(/^-|-$/g, "") + "." + ext;
  signed(path, { download: name }).then(function (url) {
    var l = document.createElement("a");
    l.href = url; l.download = name; document.body.appendChild(l); l.click(); l.remove();
  }).catch(function () { $("dNote").textContent = "Téléchargement impossible. Réessayez plus tard."; });
}

$("dlg").addEventListener("close", function () { var s = $("ldBook"); if (s) s.remove(); ficheSeoReset(); });

var ficheCss = document.createElement("style");
ficheCss.textContent = ".dinfo{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:.88rem;margin:4px 0}" +
  ".dinfo dt{color:var(--muted)}.dinfo dd{margin:0;overflow-wrap:anywhere}#dSub{font-style:italic;margin:-6px 0 0}";
document.head.appendChild(ficheCss);
