$("bkForm").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("fSave"); btn.disabled = true; toast("Enregistrement en cours…");
  try {
    const rec = {
      title: $("fTitle").value.trim(), author: $("fAuthor").value.trim(), description: $("fDesc").value.trim(),
      category_id: Number($("fCat").value) || null, status: $("fStatus").value,
      is_premium: $("fPrem").checked, downloadable: $("fDl").checked, cover_color: $("fCol").value,
      external_url: $("fUrl").value.trim() || null,
      subtitle: $("fSub").value.trim() || null, publisher: $("fPub").value.trim() || null,
      publication_year: Number($("fYear").value) || null, pages: Number($("fPages").value) || null, isbn: $("fIsbn").value.trim() || null,
      language: $("fLang").value || "fr", original_language: $("fOlg").value || null, is_translation: $("fTr").checked,
      license: $("fLic").value.trim() || null, keywords: $("fKw").value.trim() || null
    };
    if ($("fCover").files[0]) {
      const p = await upload("covers", "img", $("fCover").files[0]);
      rec.cover_url = sb.storage.from("covers").getPublicUrl(p).data.publicUrl;
    }
    if ($("fPdf").files[0]) rec.file_path = await upload("library", "pdf", $("fPdf").files[0]);
    if ($("fAud").files[0]) rec.audio_path = await upload("library", "audio", $("fAud").files[0]);
    const { error } = editId ? await sb.from("books").update(rec).eq("id", editId) : await sb.from("books").insert(rec);
    if (error) throw error;
    $("bkDlg").close(); toast("Ouvrage enregistré."); loadBooks();
  } catch (err) {
    $("fInfo").textContent = "Enregistrement impossible : " + (err.message || err);
    toast("Enregistrement impossible.", true);
  }
  btn.disabled = false;
});
$("fCancel").onclick = () => $("bkDlg").close();

async function delBook(id) {
  const b = BOOKS.find(x => x.id === id);
  if (!b || !confirm("Supprimer définitivement « " + b.title + " » ?")) return;
  const files = [b.file_path, b.audio_path].filter(Boolean);
  if (files.length) await sb.storage.from("library").remove(files);
  const { error } = await sb.from("books").delete().eq("id", id);
  if (error) return toast("Suppression impossible : " + error.message, true);
  toast("Ouvrage supprimé."); loadBooks();
}

/* ---------- Catégories ---------- */
async function loadCats() {
  const { data } = await sb.from("categories").select("*").order("name");
  CATS = data || [];
  const l = await sb.from("languages").select("*").order("sort");
  LANGS = l.data || [];
}

function renderCats() {
  $("cList").innerHTML = CATS.map(c => `
    <div class="arow"><div class="info"><b>${esc(c.name)}</b></div>
     <div class="acts"><button class="btn alt" data-act="ren" data-id="${c.id}">Renommer</button>
     <button class="btn alt danger" data-act="del" data-id="${c.id}">Supprimer</button></div></div>`).join("") || '<p class="empty">Aucune catégorie.</p>';
}

$("catForm").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.from("categories").insert({ name: $("cName").value.trim() });
  if (error) return toast("Ajout impossible : " + error.message, true);
  $("cName").value = ""; await loadCats(); renderCats(); toast("Catégorie ajoutée.");
});

$("cList").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const c = CATS.find(x => x.id === Number(b.dataset.id));
  if (b.dataset.act === "ren") {
    const n = prompt("Nouveau nom de la catégorie :", c.name);
    if (!n || !n.trim()) return;
    const { error } = await sb.from("categories").update({ name: n.trim() }).eq("id", c.id);
    if (error) return toast("Modification impossible : " + error.message, true);
  } else {
    if (!confirm("Supprimer la catégorie « " + c.name + " » ?")) return;
    const { error } = await sb.from("categories").delete().eq("id", c.id);
    if (error) return toast("Suppression impossible : une catégorie utilisée par des ouvrages ne peut pas être supprimée.", true);
  }
  await loadCats(); renderCats(); toast("Catégories mises à jour.");
});

/* ---------- Utilisateurs ---------- */
async function loadUsers() {
  const { data, error } = await sb.rpc("admin_list_users");
  if (error) { $("uList").innerHTML = '<p class="empty">Liste indisponible. Avez-vous lancé phase5_admin.sql ?</p>'; return; }
  USERS = data; drawUsers();
}

const opts = (obj, cur) => Object.keys(obj).map(k => `<option value="${k}"${k === cur ? " selected" : ""}>${obj[k]}</option>`).join("");

function drawUsers() {
  const s = $("uSearch").value.trim().toLowerCase();
  const rows = USERS.filter(u => !s || (u.email + " " + (u.display_name || "")).toLowerCase().includes(s));
  $("uList").innerHTML = rows.length ? rows.map(u => `
    <div class="arow" data-uid="${u.id}">
     <div class="info"><b>${esc(u.display_name || "Sans nom")}</b><small>${esc(u.email)} · inscrit le ${new Date(u.created_at).toLocaleDateString("fr-FR")}</small>${u.plan === "premium" ? `<small>Premium ${u.premium_until ? "jusqu’au " + new Date(u.premium_until).toLocaleDateString("fr-FR") : "sans limite"}</small>` : ""}</div>
     <div class="acts">
      <select class="uRole" aria-label="Rôle"${u.id === me.id ? " disabled" : ""}>${opts(ROLES, u.role)}</select>
      <select class="uPlan" aria-label="Offre">${opts(PLANS, u.plan)}</select>
      <button class="btn alt" type="button" data-grant="1">+1 mois (2 $)</button><button class="btn alt" type="button" data-grant="12">+1 an (20 $)</button>
     </div></div>`).join("") : '<p class="empty">Aucun utilisateur trouvé.</p>';
}

$("uSearch").addEventListener("input", drawUsers);
$("uList").addEventListener("change", async e => {
  const row = e.target.closest("[data-uid]");
  if (!row) return;
  const role = row.querySelector(".uRole").value, plan = row.querySelector(".uPlan").value;
  const { error } = await sb.rpc("admin_set_user", { uid: row.dataset.uid, new_role: role, new_plan: plan });
  if (error) { toast("Modification impossible : " + error.message, true); return loadUsers(); }
  const u = USERS.find(x => x.id === row.dataset.uid);
  if (u) { u.role = role; u.plan = plan; }
  toast("Utilisateur mis à jour.");
});

/* ---------- Avis : modération et signalements ---------- */
let REVS = [];

async function loadRevs() {
  const { data, error } = await sb.rpc("admin_reviews");
  if (error) { $("rvList").innerHTML = '<p class="empty">Avis indisponibles. Avez-vous lancé phase7_auteurs_avis.sql ?</p>'; return; }
  REVS = data; drawRevs();
}

function drawRevs() {
  const f = $("rvFilter").value;
  const rows = REVS.filter(r => f === "flag" ? r.reports > 0 : f === "hidden" ? r.status === "hidden" : true);
  $("rvList").innerHTML = rows.length ? rows.map(r => `
    <div class="arow"><div class="info">
     <b>${esc(r.book_title)}</b>
     <small>${esc(r.display_name || "Lecteur")} · ${esc(r.email)} · ${r.rating}/5 · ${new Date(r.created_at).toLocaleDateString("fr-FR")}</small>
     <span>${esc(r.comment)}</span>
     <div class="tags">${r.status === "hidden" ? '<span class="tag st-rejected">Masqué</span>' : '<span class="tag st-published">Visible</span>'}${r.reports ? `<span class="tag st-pending">${r.reports} signalement(s)</span>` : ""}</div>
     ${r.reasons ? `<small>Motifs : ${esc(r.reasons)}</small>` : ""}</div>
     <div class="acts">
      ${r.status === "visible" ? `<button class="btn alt" data-act="hide" data-id="${r.id}">Masquer</button>` : `<button class="btn" data-act="show" data-id="${r.id}">Rétablir</button>`}
      ${r.reports ? `<button class="btn alt" data-act="ignore" data-id="${r.id}">Ignorer les signalements</button>` : ""}
      <button class="btn alt danger" data-act="del" data-id="${r.id}">Supprimer</button>
     </div></div>`).join("") : '<p class="empty">Aucun avis dans cette liste.</p>';
}

$("rvFilter").onchange = drawRevs;
$("rvList").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const id = b.dataset.id, act = b.dataset.act;
  let error;
  if (act === "hide" || act === "show") ({ error } = await sb.from("reviews").update({ status: act === "hide" ? "hidden" : "visible" }).eq("id", id));
  else if (act === "ignore") ({ error } = await sb.from("review_reports").delete().eq("review_id", id));
  else { if (!confirm("Supprimer définitivement cet avis ?")) return; ({ error } = await sb.from("reviews").delete().eq("id", id)); }
  if (error) return toast("Action impossible : " + error.message, true);
  toast("Avis mis à jour."); loadRevs();
});

$("uList").addEventListener("click", async e => {
  const b = e.target.closest("[data-grant]");
  if (!b) return;
  const row = b.closest("[data-uid]"), months = Number(b.dataset.grant), amount = months === 12 ? 20 : 2;
  if (!confirm("Activer " + (months === 12 ? "1 an" : "1 mois") + " de Premium (" + amount + " $) pour ce lecteur ?")) return;
  const { error } = await sb.rpc("admin_grant_premium", { uid: row.dataset.uid, months, amount });
  if (error) return toast("Activation impossible : " + error.message, true);
  toast("Premium activé."); loadUsers();
});

/* ---------- Langues ---------- */
function renderLangs() {
  $("lList").innerHTML = LANGS.map(l => `<div class="arow"><div class="info"><b>${esc(l.name)}</b><small>${esc(l.code)}</small></div></div>`).join("") || '<p class="empty">Aucune langue.</p>';
}
$("langForm").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.from("languages").insert({ code: $("lCode").value.trim().toLowerCase(), name: $("lName").value.trim(), sort: LANGS.length + 1 });
  if (error) return toast("Ajout impossible : " + error.message, true);
  $("lCode").value = ""; $("lName").value = ""; await loadCats(); renderLangs(); toast("Langue ajoutée.");
});
                                                                 
