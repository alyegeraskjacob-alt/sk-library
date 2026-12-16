/* SK DIGITAL LIBRARY – espace lecteur : mot de passe oublié, langue préférée, photo, historique des paiements,
   livres en cours avec progression, navigation « Livres audio » et « Mon compte ».
   Ce fichier se charge APRÈS tous les autres. */

var PROG = {};

/* ---------- Mot de passe oublié ---------- */
var _setMode = setMode;
setMode = function (m) { _setMode(m); var f = $("aForgot"); if (f) f.hidden = m !== "login"; };
(function () {
  var b = document.createElement("button");
  b.id = "aForgot"; b.type = "button"; b.className = "lnk"; b.textContent = "Mot de passe oublié ?";
  $("aMsg").insertAdjacentElement("beforebegin", b);
  b.onclick = function () {
    if (!sb) return;
    var mail = $("aMail").value.trim();
    if (!mail) { setMsg("Écrivez d’abord votre e-mail dans la case ci-dessus."); return; }
    sb.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname }).then(function (r) {
      setMsg(r.error ? "Envoi impossible pour le moment. Réessayez plus tard." : "Si ce compte existe, un e-mail avec un lien vient d’être envoyé. Pensez à regarder les spams.");
    });
  };
})();

function openPw() {
  var d = $("pwDlg");
  if (!d) {
    d = document.createElement("dialog"); d.id = "pwDlg";
    d.innerHTML = '<div class="dbody"><h3>Nouveau mot de passe</h3><form id="pwForm" class="aform"><label>Nouveau mot de passe (8 caractères minimum)<input id="pw1" type="password" minlength="8" required autocomplete="new-password"></label>' +
      '<label>Confirmez<input id="pw2" type="password" minlength="8" required autocomplete="new-password"></label><p class="note" id="pwMsg" role="status"></p><div class="dact"><button class="btn" type="submit">Enregistrer</button></div></form></div>';
    document.body.appendChild(d);
    $("pwForm").addEventListener("submit", function (e) {
      e.preventDefault();
      if ($("pw1").value !== $("pw2").value) { $("pwMsg").textContent = "Les deux mots de passe ne sont pas identiques."; return; }
      sb.auth.updateUser({ password: $("pw1").value }).then(function (r) {
        if (r.error) { $("pwMsg").textContent = "Impossible de changer le mot de passe. Demandez un nouveau lien."; return; }
        $("pwDlg").close(); notify("Mot de passe modifié. Vous êtes connecté.");
      });
    });
  }
  d.showModal();
}

/* ---------- Photo, langue préférée, paiements ---------- */
function fmtMonths(n) { return n === 1 ? "1 mois" : n === 12 ? "1 an" : n % 12 === 0 ? n / 12 + " ans" : n + " mois"; }

function showAvatar(url) {
  var b = $("authBtn"), i = b.querySelector("img.av");
  if (!url) { if (i) i.remove(); return; }
  if (!i) { i = document.createElement("img"); i.className = "av"; i.alt = ""; b.appendChild(i); }
  i.src = url;
}

function fillCompte() {
  if (!sb || !user || !$("acct") || $("acct").hidden) return;
  var box = $("compte2");
  if (!box) {
    box = document.createElement("div"); box.id = "compte2"; box.className = "aform";
    box.innerHTML = '<p class="note" id="cSince"></p><label>Langue préférée<select id="cLang"></select></label>' +
      '<label>Photo de profil (facultative, 1 Mo maximum)<input type="file" id="cPhoto" accept="image/jpeg,image/png,image/webp"></label>' +
      '<button class="btn alt" type="button" id="cSave">Enregistrer mes préférences</button><p class="note" id="cMsg" role="status"></p>' +
      '<h3 class="sub">Mes paiements Premium</h3><ul id="cPay"></ul>';
    $("hist").insertAdjacentElement("afterend", box);
    $("cSave").onclick = saveCompte;
  }
  $("cLang").innerHTML = '<option value="">Toutes les langues</option>' + Object.keys(LANGS).map(function (c) { return '<option value="' + esc(c) + '">' + esc(LANGS[c]) + "</option>"; }).join("");
  sb.from("profiles").select("preferred_language,created_at").eq("id", user.id).maybeSingle().then(function (r) {
    if (!r.data) return;
    $("cLang").value = r.data.preferred_language || "";
    $("cSince").textContent = "Membre depuis le " + new Date(r.data.created_at).toLocaleDateString("fr-FR") + ".";
  });
  sb.from("payments").select("created_at,months,amount,currency").eq("user_id", user.id).eq("status", "successful").order("created_at", { ascending: false }).then(function (r) {
    var rows = r.data || [];
    $("cPay").innerHTML = rows.length ? rows.map(function (p) {
      return "<li>" + new Date(p.created_at).toLocaleDateString("fr-FR") + " : " + fmtMonths(p.months) + ", " + esc(Number(p.amount)) + " " + esc(p.currency) + "</li>";
    }).join("") : "<li>Aucun paiement pour l’instant.</li>";
  });
}

function saveCompte() {
  var f = $("cPhoto").files[0], upd = { preferred_language: $("cLang").value || null };
  function done(url) {
    if (url) upd.avatar_url = url;
    sb.from("profiles").update(upd).eq("id", user.id).then(function (r) {
      $("cMsg").textContent = r.error ? "Enregistrement impossible. Avez-vous lancé le code SQL de cette étape ?" : "Préférences enregistrées.";
      if (r.error) return;
      state.lang = upd.preferred_language || ""; if (url) showAvatar(url); draw();
    });
  }
  if (!f) return done("");
  if (f.size > 1048576) { $("cMsg").textContent = "La photo doit faire moins de 1 Mo."; return; }
  var ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg", path = user.id + "/avatar." + ext;
  sb.storage.from("avatars").upload(path, f, { upsert: true, contentType: f.type }).then(function (r) {
    if (r.error) { $("cMsg").textContent = "Envoi de la photo impossible."; return; }
    done(sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now());
  });
}
$("authBtn").addEventListener("click", function () { setTimeout(fillCompte, 0); });

function loadCompte(u) {
  if (!u) { PROG = {}; showAvatar(""); return; }
  sb.from("profiles").select("avatar_url,preferred_language").eq("id", u.id).maybeSingle().then(function (r) {
    if (!r.data) return;
    showAvatar(r.data.avatar_url);
    if (r.data.preferred_language && !loadCompte.done) { state.lang = r.data.preferred_language; loadCompte.done = true; draw(); }
  });
  sb.from("reading_history").select("book_id,progress,audio_position").eq("user_id", u.id).then(function (r) {
    PROG = {};
    (r.data || []).forEach(function (x) { PROG[x.book_id] = { p: x.progress || 0, a: x.audio_position || 0 }; });
    draw();
  });
}
if (sb) sb.auth.onAuthStateChange(function (ev, s) {
  if (ev === "PASSWORD_RECOVERY") setTimeout(openPw, 0);
  setTimeout(function () { loadCompte(s && s.user); }, 0);
});

/* ---------- Livres en cours et progression ---------- */
function inProgress(b) { var x = PROG[b.id]; return !!x && x.p < 98 && (x.p > 0 || x.a > 5); }

var _pool = pool;
pool = function () {
  if (state.view === "library" && String(state.shelf) === "progress") return BOOKS.filter(inProgress);
  return _pool();
};

var _extra = extraSubs;
extraSubs = function (base) {
  _extra(base);
  var r = document.querySelector('[data-sp="shelf:recent"]');
  if (state.view !== "library" || !user || !r) return;
  var n = BOOKS.filter(inProgress).length, on = String(state.shelf) === "progress";
  r.insertAdjacentHTML("afterend", '<button class="sp" type="button" data-sp="shelf:progress" aria-pressed="' + on + '">En cours<i>' + n + "</i></button>");
};

var _card = card;
card = function (b) {
  var h = _card(b), x = PROG[b.id];
  if (!x || !(x.p > 0)) return h;
  var p = Math.min(100, Number(x.p));
  return h.replace('<button class="ttl"', '<span class="pbar" role="img" aria-label="' + p + ' % lu" style="--p:' + p + '%"></span><button class="ttl"');
};

/* ---------- Navigation : Livres audio, Mon compte ---------- */
(function () {
  var d = $("drawer"), first = d.querySelector('a[href="#catalogue"]');
  if (first) first.insertAdjacentHTML("afterend", '<a href="#catalogue" data-go2="audio">Livres audio</a><a href="#catalogue" data-go2="compte">Mon compte</a>');
  var v = document.createElement("button");
  v.type = "button"; v.id = "vAud"; v.textContent = "Livres audio"; document.querySelector(".vtabs").appendChild(v);
  function go2(w) {
    if (w === "audio") { state.view = "discover"; state.cat = "Livres audio"; buildChips(); draw(); $("catalogue").scrollIntoView(); }
    else $("authBtn").click();
  }
  v.onclick = function () { go2("audio"); };
  d.addEventListener("click", function (e) { var a = e.target.closest("[data-go2]"); if (a) go2(a.dataset.go2); });
})();

var compteCss = document.createElement("style");
compteCss.textContent = "#authBtn{position:relative;overflow:hidden}#authBtn .av{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}" +
  ".pbar{display:block;height:5px;border-radius:3px;background:var(--line);overflow:hidden;margin:2px 0}.pbar::after{content:'';display:block;height:100%;width:var(--p);background:var(--gold)}" +
  ".lib.list .pbar{display:none}#cPay{margin:0;padding-left:20px;color:var(--muted);font-size:.9rem}";
document.head.appendChild(compteCss);
      
