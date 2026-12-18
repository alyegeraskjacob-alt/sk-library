/* SK DIGITAL LIBRARY – administration, suite : tableau de bord complet, archivage des ouvrages,
   suspension des comptes, filtre des utilisateurs, paiements et journal des actions.
   Ce fichier se charge APRÈS admin-2.js. */

STATUS.archived = "Archivé";
const KIND = { reader: "Lecteurs", author: "Auteurs", admin: "Administrateurs" };
const dfr = d => d ? new Date(d).toLocaleDateString("fr-FR") : "";
const dtime = d => d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "";

/* ---------- Tableau de bord ---------- */
async function loadStats() {
  const { data, error } = await sb.rpc("admin_stats");
  if (error) { $("t-stats").innerHTML = '<p class="empty">Statistiques indisponibles. Avez-vous lancé le code SQL de la phase 14 ?</p>'; return; }
  const cards = [["Ouvrages publiés", data.published], ["En attente", data.pending], ["Rejetés", data.rejected], ["Archivés", data.archived],
    ["Lecteurs", data.readers], ["Auteurs", data.authors], ["Abonnés Premium", data.premium], ["Favoris", data.favorites], ["Consultations", data.reads]];
  $("t-stats").innerHTML =
    '<div class="stats">' + cards.map(c => `<div class="stat"><b>${c[1]}</b><span>${c[0]}</span></div>`).join("") + "</div>" +
    (data.pending ? `<p><button class="btn" id="goPending" type="button">Valider les ${data.pending} ouvrage(s) en attente</button></p>` : "") +
    "<h3>Les plus consultés</h3>" +
    (data.top.length ? "<ol>" + data.top.map(t => `<li>${esc(t.title)} (${t.reads})</li>`).join("") + "</ol>" : '<p class="empty">Pas encore de consultations.</p>') +
    "<h3>Activité récente</h3>" +
    (data.recent.length ? "<ul>" + data.recent.map(r => `<li>${dtime(r.ts)} : <b>${esc(r.what)}</b> ${esc(r.who)}</li>`).join("") + "</ul>" : '<p class="empty">Aucune activité.</p>');
  const g = $("goPending");
  if (g) g.onclick = () => { $("bFilter").value = "pending"; showTab("books"); };
}

/* ---------- Ouvrages : archivage ---------- */
$("bFilter").insertAdjacentHTML("beforeend", '<option value="archived">Archivés</option>');
$("fStatus").insertAdjacentHTML("beforeend", '<option value="archived">Archivé</option>');
const _drawBooks = drawBooks;
drawBooks = function () {
  _drawBooks();
  document.querySelectorAll('#bList [data-act="edit"]').forEach(e => {
    const b = BOOKS.find(x => x.id === e.dataset.id);
    if (b && b.status === "published") e.insertAdjacentHTML("beforebegin", `<button class="btn alt" type="button" data-arch="${b.id}">Archiver</button>`);
  });
};
$("bFilter").onchange = drawBooks;
$("bList").addEventListener("click", async e => {
  const b = e.target.closest("[data-arch]");
  if (!b || !confirm("Archiver cet ouvrage ? Il disparaît du site mais reste dans la base.")) return;
  const { error } = await sb.from("books").update({ status: "archived" }).eq("id", b.dataset.arch);
  if (error) return toast("Archivage impossible : " + error.message, true);
  toast("Ouvrage archivé."); loadBooks();
});

/* ---------- Utilisateurs : filtre et suspension ---------- */
function filterUsers(list, kind, q) {
  const s = String(q || "").trim().toLowerCase();
  return list.filter(u => (!kind || (kind === "susp" ? u.suspended : u.role === kind)) && (!s || (u.email + " " + (u.display_name || "")).toLowerCase().includes(s)));
}
$("uSearch").removeEventListener("input", drawUsers);
drawUsers = function () {
  const rows = filterUsers(USERS, $("uKind").value, $("uSearch").value);
  $("uList").innerHTML = rows.length ? rows.map(u => `
    <div class="arow" data-uid="${u.id}">
     <div class="info"><b>${esc(u.display_name || "Sans nom")}</b><small>${esc(u.email)} · inscrit le ${dfr(u.created_at)}</small>
      ${u.plan === "premium" ? `<small>Premium ${u.premium_until ? "jusqu’au " + dfr(u.premium_until) : "sans limite"}</small>` : ""}
      ${u.suspended ? '<div class="tags"><span class="tag st-rejected">Suspendu</span></div>' : ""}</div>
     <div class="acts">
      <select class="uRole" aria-label="Rôle"${u.id === me.id ? " disabled" : ""}>${opts(ROLES, u.role)}</select>
      <select class="uPlan" aria-label="Offre">${opts(PLANS, u.plan)}</select>
      <button class="btn alt" type="button" data-grant="1">+1 mois (2 $)</button><button class="btn alt" type="button" data-grant="12">+1 an (20 $)</button>
      ${u.role !== "admin" ? `<button class="btn alt danger" type="button" data-susp="${u.suspended ? 0 : 1}">${u.suspended ? "Réactiver" : "Suspendre"}</button>` : ""}
     </div></div>`).join("") : '<p class="empty">Aucun utilisateur trouvé.</p>';
};
$("uSearch").parentNode.insertAdjacentHTML("beforeend", '<select id="uKind" class="inp" aria-label="Filtrer les utilisateurs"><option value="">Tous</option>' +
  Object.keys(KIND).map(k => `<option value="${k}">${KIND[k]}</option>`).join("") + '<option value="susp">Suspendus</option></select>');
$("uSearch").addEventListener("input", drawUsers);
$("uKind").addEventListener("change", drawUsers);
$("uList").addEventListener("click", async e => {
  const b = e.target.closest("[data-susp]");
  if (!b) return;
  const flag = b.dataset.susp === "1";
  if (!confirm(flag ? "Suspendre ce compte ? Il ne pourra plus se connecter ni publier." : "Réactiver ce compte ?")) return;
  const { error } = await sb.rpc("admin_set_suspended", { uid: b.closest("[data-uid]").dataset.uid, flag });
  if (error) return toast("Action impossible : " + error.message, true);
  toast(flag ? "Compte suspendu." : "Compte réactivé."); loadUsers();
});

/* ---------- Paiements et journal ---------- */
async function loadPay() {
  const { data, error } = await sb.rpc("admin_payments");
  if (error) { $("payList").innerHTML = '<p class="empty">Liste indisponible. Avez-vous lancé le code SQL de la phase 14 ?</p>'; return; }
  const tot = {};
  data.filter(p => p.status === "successful").forEach(p => { tot[p.currency] = (tot[p.currency] || 0) + Number(p.amount); });
  $("payTotal").textContent = Object.keys(tot).length ? "Total encaissé : " + Object.keys(tot).map(c => tot[c] + " " + c).join(", ") : "Aucun paiement pour l’instant.";
  $("payList").innerHTML = data.map(p => `<div class="arow"><div class="info"><b>${esc(p.email || "")}</b>
    <small>${esc(p.display_name || "")} · ${p.months === 12 ? "1 an" : p.months + " mois"} · ${esc(String(p.amount))} ${esc(p.currency)} · ${esc(p.method)}</small>
    <small>${dtime(p.paid_at || p.created_at)}</small></div><div class="tags"><span class="tag ${p.status === "successful" ? "st-published" : p.status === "failed" ? "st-rejected" : "st-pending"}">${p.status === "successful" ? "Payé" : p.status === "failed" ? "Échec" : "En attente"}</span></div></div>`).join("");
}
async function loadLog() {
  const { data, error } = await sb.rpc("admin_audit");
  if (error) { $("logList").innerHTML = '<p class="empty">Journal indisponible. Avez-vous lancé le code SQL de la phase 14 ?</p>'; return; }
  $("logList").innerHTML = data.length ? data.map(l => `<div class="arow"><div class="info"><b>${esc(l.action)}</b> <span>${esc(l.target || "")}</span>
    <small>${dtime(l.logged_at)} · par ${esc(l.actor_email || "système")}</small>
    <small>${esc(Object.entries(l.detail || {}).filter(e => e[1] !== null && e[1] !== "").map(e => e[0] + " : " + e[1]).join(" · "))}</small></div></div>`).join("") : '<p class="empty">Aucune action enregistrée.</p>';
}
const _showTab = showTab;
showTab = function (t) {
  _showTab(t);
  ["pay", "log", "bak"].forEach(x => { $("t-" + x).hidden = x !== t; });
  if (t === "pay") loadPay();
  if (t === "log") loadLog();
};

/* ---------- Sauvegarde ---------- */
$("bkBtn").onclick = async () => {
  $("bkMsg").textContent = "Préparation de la sauvegarde…";
  const { data, error } = await sb.rpc("admin_backup");
  if (error) { $("bkMsg").textContent = "Sauvegarde impossible. Avez-vous lancé le code SQL de la phase 15 ?"; return; }
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "sk-library-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  $("bkMsg").textContent = "Sauvegarde téléchargée (" + Math.round(blob.size / 1024) + " Ko). Gardez-la en lieu sûr.";
};
                                                                                        
