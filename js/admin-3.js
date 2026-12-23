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
  ["pay", "log", "bak", "imp", "map"].forEach(x => { $("t-" + x).hidden = x !== t; });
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

/* ---------- Import en masse (CSV) ---------- */
const COLORS = ["#123a8f", "#6b1f2e", "#0b6b5c", "#a2531a", "#3b3f8f", "#7a2f5a", "#1d4f7a", "#0a1f52"];
const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

function parseCsv(text) {
  const t = String(text).replace(/^\uFEFF/, "").replace(/\r/g, "");
  const first = t.split("\n")[0] || "", d = first.split(";").length >= first.split(",").length ? ";" : ",";
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  const head = (rows.shift() || []).map(fold);
  return rows.filter(r => r.some(x => x.trim())).map(r => { const o = {}; head.forEach((h, i) => { o[h] = (r[i] || "").trim(); }); return o; });
}

function checkRows(list, cats, langs, existing) {
  const cat = {}; cats.forEach(c => { cat[fold(c.name)] = c.id; });
  const lg = {}; langs.forEach(l => { lg[fold(l.code)] = l.code; lg[fold(l.name)] = l.code; });
  const seen = new Set(existing.map(b => fold(b.title) + "|" + fold(b.author)));
  const ok = [], skip = [], bad = [];
  list.forEach((r, i) => {
    const n = i + 2, key = fold(r.titre) + "|" + fold(r.auteur), lang = fold(r.langue || "français");
    if (!r.titre || !r.auteur) return bad.push("ligne " + n + " : titre ou auteur manquant");
    if (!(fold(r.categorie) in cat)) return bad.push("ligne " + n + " : catégorie inconnue « " + r.categorie + " »");
    if (!(lang in lg)) return bad.push("ligne " + n + " : langue inconnue « " + r.langue + " »");
    if (r.lien && !/^https:\/\//i.test(r.lien)) return bad.push("ligne " + n + " : le lien doit commencer par https://");
    if (seen.has(key)) return skip.push(r.titre);
    seen.add(key);
    ok.push({ title: r.titre, author: r.auteur, description: r.resume || null, category_id: cat[fold(r.categorie)], language: lg[lang],
      publication_year: Number(r.annee) || null, license: r.licence || null, external_url: r.lien || null, keywords: r.mots_cles || null,
      publisher: r.editeur || null, is_premium: fold(r.premium) === "oui", cover_color: COLORS[cat[fold(r.categorie)] % COLORS.length] });
  });
  return { ok, skip, bad };
}

let IMP = null;
$("impFile").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader(); r.onload = () => { $("impText").value = r.result; }; r.readAsText(f, "utf-8");
};
$("impCheck").onclick = async () => {
  $("impGo").hidden = true; $("impMsg").textContent = ""; IMP = null;
  await loadBooks();
  IMP = checkRows(parseCsv($("impText").value), CATS, LANGS, BOOKS);
  const n = IMP.ok.length;
  $("impPrev").innerHTML = `<p><b>${n}</b> livre(s) prêts à importer, <b>${IMP.skip.length}</b> déjà présents (ignorés), <b>${IMP.bad.length}</b> en erreur.</p>` +
    (IMP.bad.length ? "<ul>" + IMP.bad.slice(0, 15).map(x => `<li>${esc(x)}</li>`).join("") + "</ul>" : "") +
    (n ? "<p>Exemples :</p><ul>" + IMP.ok.slice(0, 5).map(b => `<li>${esc(b.title)} · ${esc(b.author)}</li>`).join("") + "</ul>" : "");
  $("impGo").hidden = !n;
};
$("impGo").onclick = async () => {
  if (!IMP || !IMP.ok.length || !confirm("Importer " + IMP.ok.length + " livre(s) ?")) return;
  const status = $("impStatus").value; let done = 0;
  for (let i = 0; i < IMP.ok.length; i += 40) {
    const batch = IMP.ok.slice(i, i + 40).map(b => ({ ...b, status }));
    const { error } = await sb.from("books").insert(batch);
    if (error) { $("impMsg").textContent = done + " importé(s), puis erreur : " + error.message; return; }
    done += batch.length; $("impMsg").textContent = done + " / " + IMP.ok.length + " importés…";
  }
  $("impMsg").textContent = done + " livre(s) importé(s). Retrouvez-les dans l’onglet Ouvrages.";
  $("impGo").hidden = true; IMP = null; loadBooks();
};

/* ---------- Plan du site (sitemap.xml) ---------- */
function buildSitemap(base, books, authors) {
  const x = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const u = (loc, mod, pr) => `  <url><loc>${x(loc)}</loc>${mod ? "<lastmod>" + String(mod).slice(0, 10) + "</lastmod>" : ""}<priority>${pr}</priority></url>`;
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    u(base, "", "1.0"), u(base + "auteur.html", "", "0.5"), u(base + "legal.html", "", "0.3"),
    ...books.map(b => u(base + "?livre=" + encodeURIComponent(b.id), b.created_at, "0.8")),
    ...authors.map(a => u(base + "?auteur=" + encodeURIComponent(a.id), "", "0.6")), "</urlset>", ""].join("\n");
}
$("mapBtn").onclick = async () => {
  $("mapMsg").textContent = "Préparation…";
  const base = location.origin + location.pathname.replace(/[^/]*$/, "");
  const [b, a] = await Promise.all([sb.from("books").select("id,created_at").eq("status", "published").order("created_at", { ascending: false }), sb.rpc("public_authors")]);
  if (b.error) { $("mapMsg").textContent = "Impossible de lire les livres : " + b.error.message; return; }
  const xml = buildSitemap(base, b.data || [], a.data || []);
  $("mapText").value = xml; $("mapText").hidden = false; $("mapCopy").hidden = false;
  $("mapGh").href = "https://github.com/alyegeraskjacob-alt/sk-library/edit/main/sitemap.xml"; $("mapGh").hidden = false;
  $("mapMsg").textContent = (b.data || []).length + " livre(s) et " + (a.data || []).length + " page(s) d’auteur dans le plan. Copiez, ouvrez sitemap.xml sur GitHub, remplacez tout le texte, puis Commit changes.";
};
$("mapCopy").onclick = () => {
  const t = $("mapText"); t.select();
  (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => { $("mapMsg").textContent = "Copié."; }, () => { try { document.execCommand("copy"); $("mapMsg").textContent = "Copié."; } catch (e) { $("mapMsg").textContent = "Sélectionnez le texte et copiez-le à la main."; } });
};
