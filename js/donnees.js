/* SK DIGITAL LIBRARY – données personnelles : télécharger mes données, supprimer mon compte.
   Ce fichier se charge APRÈS tous les autres. */

function suppressionOk(txt) { return String(txt || "").trim().toUpperCase() === "SUPPRIMER"; }

function fillDonnees() {
  if (!sb || !user || !$("acct") || $("acct").hidden || $("donnees")) return;
  var box = document.createElement("div");
  box.id = "donnees"; box.className = "aform";
  box.innerHTML = '<h3 class="sub">Mes données</h3><p class="note">Vous pouvez télécharger tout ce que nous gardons sur vous, ou supprimer votre compte.</p>' +
    '<button class="btn alt" type="button" id="dExport">Télécharger mes données</button><button class="btn alt danger" type="button" id="dDelete">Supprimer mon compte</button><p class="note" id="dMsg" role="status"></p>';
  var first = $("acct").querySelector(".dact");
  if (first) first.insertAdjacentElement("beforebegin", box); else $("acct").appendChild(box);
  $("dExport").onclick = exportData;
  $("dDelete").onclick = openDelete;
}

function exportData() {
  $("dMsg").textContent = "Préparation…";
  sb.rpc("export_my_data").then(function (r) {
    if (r.error) { $("dMsg").textContent = "Export impossible. Avez-vous lancé le code SQL de cette étape ?"; return; }
    var blob = new Blob([JSON.stringify(r.data, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "mes-donnees-sk-library-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    $("dMsg").textContent = "Fichier téléchargé.";
  });
}

function openDelete() {
  var d = $("delDlg");
  if (!d) {
    d = document.createElement("dialog"); d.id = "delDlg";
    d.innerHTML = '<div class="dbody"><h3>Supprimer mon compte</h3>' +
      '<p>Cette action est <b>définitive</b>. Seront supprimés : votre profil, vos favoris, étagères, historique, marque-pages et avis.</p>' +
      '<p id="delWarn" class="note"></p>' +
      '<form id="delForm" class="aform"><label>Votre mot de passe<input id="delPass" type="password" required autocomplete="current-password"></label>' +
      '<label>Pour confirmer, écrivez SUPPRIMER<input id="delWord" required autocomplete="off"></label><p class="note" id="delMsg" role="status"></p>' +
      '<div class="dact"><button class="btn alt danger" id="delGo" type="submit">Supprimer définitivement</button><button class="btn alt" id="delNo" type="button">Annuler</button></div></form></div>';
    document.body.appendChild(d);
    $("delNo").onclick = function () { d.close(); };
    $("delForm").addEventListener("submit", doDelete);
  }
  var w = [];
  if (typeof isPremium === "function" && isPremium()) w.push("Votre abonnement Premium en cours sera perdu, sans remboursement.");
  w.push("Si vous êtes auteur, vos ouvrages publiés restent dans la bibliothèque (écrivez à " + ((typeof LEGAL !== "undefined" && LEGAL.email) || "l’éditeur") + " pour les retirer) ; vos soumissions non publiées sont supprimées.");
  $("delWarn").textContent = w.join(" ");
  $("delMsg").textContent = ""; $("delPass").value = ""; $("delWord").value = "";
  d.showModal();
}

function doDelete(e) {
  e.preventDefault();
  if (!suppressionOk($("delWord").value)) { $("delMsg").textContent = "Écrivez exactement SUPPRIMER pour confirmer."; return; }
  $("delGo").disabled = true; $("delMsg").textContent = "Vérification…";
  var uid = user.id;
  sb.auth.signInWithPassword({ email: user.email, password: $("delPass").value }).then(function (r) {
    if (r.error) { $("delMsg").textContent = "Mot de passe incorrect."; $("delGo").disabled = false; return Promise.reject(); }
    $("delMsg").textContent = "Suppression en cours…";
    return sb.storage.from("avatars").list(uid);
  }).then(function (l) {
    var files = ((l && l.data) || []).map(function (f) { return uid + "/" + f.name; });
    return files.length ? sb.storage.from("avatars").remove(files) : null;
  }).then(function () {
    return sb.rpc("delete_my_account");
  }).then(function (r) {
    if (r.error) { $("delMsg").textContent = "Suppression impossible : " + r.error.message; $("delGo").disabled = false; return; }
    return sb.auth.signOut({ scope: "local" }).then(function () {
      $("delDlg").close(); $("authDlg").close();
      notify("Votre compte a été supprimé. Merci d’avoir utilisé SK DIGITAL LIBRARY.");
      setTimeout(function () { location.reload(); }, 2500);
    });
  }, function () {});
}

$("authBtn").addEventListener("click", function () { setTimeout(fillDonnees, 50); });
