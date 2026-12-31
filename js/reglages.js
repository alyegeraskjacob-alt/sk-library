/* SK DIGITAL LIBRARY – Réglages : apparence (clair / sombre), taille du texte, langue, vider la mémoire de l'application.
   Ce fichier se charge APRÈS tous les autres, juste avant les fichiers langue-*.js. */

var EN3 = {
  "Apparence": "Appearance", "Automatique (selon votre téléphone)": "Automatic (follows your phone)", "Clair": "Light", "Sombre": "Dark",
  "Taille du texte": "Text size", "Normale": "Normal", "Grande": "Large", "Très grande": "Extra large", "Langue de l’interface": "Interface language",
  "Vider la mémoire de l’application": "Clear the app's stored data", "Utile si le site affiche une ancienne version. Vous restez connecté.": "Useful if the site shows an old version. You stay signed in.",
  "Mémoire vidée. Rechargement…": "Stored data cleared. Reloading…", "Livres similaires": "Similar books", "Continuer la lecture": "Continue reading"
};

var THEME_CSS = ':root[data-theme="light"]{--bg:#fff;--surface:#f3f6fb;--ink:#0d1b3d;--muted:#4a5878;--blue:#123a8f;--navy:#0a1f52;--gold:#c9961a;--line:#d9e1f0;--tint:#e6edfa;--tint-ink:#0a1f52;--coll:#eef1f6;--card:#fff;--nav:#0a1f52;--shadow:0 8px 16px rgba(10,31,82,.28)}' + ':root[data-theme="dark"]{--bg:#081230;--surface:#0e1c45;--ink:#eef2fb;--muted:#a9b6d6;--blue:#7ea2f5;--navy:#2a4cae;--gold:#e3b441;--line:#22346a;--tint:#16275a;--tint-ink:#dbe5ff;--coll:#0b1636;--card:#0e1c45;--nav:#050c20;--shadow:0 8px 16px rgba(0,0,0,.55)}';
var THEMEKEY = "skdl:theme", SIZEKEY = "skdl:taille", SIZES = { s: "100%", m: "112%", l: "125%" };

function lsGet2(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
function lsSet2(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

function applyTheme(v) {
  if (v === "light" || v === "dark") document.documentElement.setAttribute("data-theme", v);
  else document.documentElement.removeAttribute("data-theme");
}
function applySize(v) { document.documentElement.style.fontSize = SIZES[v] || ""; }

(function () {
  var st = document.createElement("style"); st.textContent = THEME_CSS; document.head.appendChild(st);
  applyTheme(lsGet2(THEMEKEY, "auto")); applySize(lsGet2(SIZEKEY, "s"));
})();

function openSettings() {
  var d = $("setDlg");
  if (!d) {
    d = document.createElement("dialog"); d.id = "setDlg";
    d.innerHTML = '<div class="dbody"><h3>Réglages</h3><div class="aform">' +
      '<label>Apparence<select id="sTheme"><option value="auto">Automatique (selon votre téléphone)</option><option value="light">Clair</option><option value="dark">Sombre</option></select></label>' +
      '<label>Taille du texte<select id="sSize"><option value="s">Normale</option><option value="m">Grande</option><option value="l">Très grande</option></select></label>' +
      '<label>Langue de l’interface<select id="sLang"><option value="fr">Français</option><option value="en">English</option></select></label>' +
      '<button class="btn alt" type="button" id="sAcc">Mon compte</button>' +
      '<button class="btn alt" type="button" id="sClear">Vider la mémoire de l’application</button>' +
      '<p class="note">Utile si le site affiche une ancienne version. Vous restez connecté.</p><p class="note" id="sMsg" role="status"></p></div>' +
      '<div class="dact"><button class="btn" id="sClose" type="button">Fermer</button></div></div>';
    document.body.appendChild(d);
    $("sTheme").value = lsGet2(THEMEKEY, "auto"); $("sSize").value = lsGet2(SIZEKEY, "s"); $("sLang").value = UILANG;
    $("sTheme").onchange = function () { lsSet2(THEMEKEY, this.value); applyTheme(this.value); };
    $("sSize").onchange = function () { lsSet2(SIZEKEY, this.value); applySize(this.value); };
    $("sLang").onchange = function () { if (this.value !== UILANG) { lsSet2("skdl:lang", this.value); location.reload(); } };
    $("sAcc").onclick = function () { d.close(); $("authBtn").click(); };
    $("sClose").onclick = function () { d.close(); };
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    $("sClear").onclick = function () {
      $("sMsg").textContent = "Mémoire vidée. Rechargement…";
      var jobs = [];
      if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }));
      Promise.all(jobs).then(function () { setTimeout(function () { location.reload(); }, 800); }, function () { location.reload(); });
    };
  }
  d.showModal();
}

/* Accès aux réglages : onglet du bas, menu ☰, pied de page */
$("setBtn").onclick = openSettings;
(function () {
  var a = document.querySelector('#drawer [data-go2="compte"]');
  if (a) a.insertAdjacentHTML("afterend", '<a href="#catalogue" data-go3="settings">Réglages</a>');
  $("drawer").addEventListener("click", function (e) { if (e.target.closest("[data-go3]")) openSettings(); });
  var f = document.querySelector("footer .flinks");
  if (f) { var l = document.createElement("a"); l.href = "#"; l.textContent = "Réglages"; l.onclick = function (e) { e.preventDefault(); openSettings(); }; f.appendChild(l); }
})();
