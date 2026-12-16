/* SK DIGITAL LIBRARY – Phase 5 : administration
   Tableau de bord, ouvrages (ajout, modification, validation, retrait), catégories, utilisateurs.
   Les droits sont contrôlés par Supabase (rôle "admin" + règles RLS), pas seulement par cette page. */

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const STATUS = { pending: "En attente", published: "Publié", rejected: "Rejeté" };
const ROLES = { reader: "Lecteur", author: "Auteur", admin: "Administrateur" };
const PLANS = { free: "Gratuit", premium: "Premium" };

let sb = null, me = null, CATS = [], LANGS = [], BOOKS = [], USERS = [], editId = null;

function toast(t, bad) {
  const n = $("toast");
  n.textContent = t; n.className = "toast" + (bad ? " bad" : "");
  clearTimeout(toast.t); toast.t = setTimeout(() => { n.textContent = ""; }, 6000);
}

if (window.supabase && typeof SUPABASE_URL !== "undefined" && SUPABASE_URL && SUPABASE_ANON_KEY) {
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} else {
  $("gMsg").textContent = "Renseignez js/config.js pour utiliser l’administration.";
}

/* ---------- Connexion ---------- */
async function enter(u) {
  const { data: p } = await sb.from("profiles").select("role,display_name").eq("id", u.id).maybeSingle();
  $("out").hidden = false;
  if (!p || p.role !== "admin") {
    $("gMsg").textContent = "Ce compte n’a pas les droits d’administration.";
    return;
  }
  me = u;
  $("me").textContent = p.display_name || u.email;
  $("gate").hidden = true; $("app").hidden = false;
  await loadCats();
  showTab("stats");
}

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!sb) return;
  $("gMsg").textContent = "Un instant…";
  const { data, error } = await sb.auth.signInWithPassword({ email: $("lMail").value.trim(), password: $("lPass").value });
  if (error) { $("gMsg").textContent = "E-mail ou mot de passe incorrect."; return; }
  $("gMsg").textContent = "";
  enter(data.user);
});

$("out").onclick = async () => { await sb.auth.signOut(); location.reload(); };

if (sb) sb.auth.getSession().then(r => { if (r.data.session) enter(r.data.session.user); });

/* ---------- Onglets ---------- */
function showTab(t) {
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === t));
  ["stats", "books", "cats", "users", "revs"].forEach(x => { $("t-" + x).hidden = x !== t; });
  if (t === "stats") loadStats();
  if (t === "books") loadBooks();
  if (t === "cats") { renderCats(); renderLangs(); }
  if (t === "users") loadUsers();
  if (t === "revs") loadRevs();
}
document.querySelector(".tabs").addEventListener("click", e => {
  const b = e.target.closest("button[data-tab]");
  if (b) showTab(b.dataset.tab);
});

/* ---------- Tableau de bord ---------- */
async function loadStats() {
  const { data, error } = await sb.rpc("admin_stats");
  if (error) { $("t-stats").innerHTML = '<p class="empty">Statistiques indisponibles. Avez-vous lancé phase5_admin.sql ?</p>'; return; }
  const cards = [["Ouvrages publiés", data.published], ["En attente", data.pending], ["Rejetés", data.rejected],
    ["Utilisateurs", data.users], ["Comptes Premium", data.premium], ["Favoris", data.favorites], ["Consultations", data.reads]];
  $("t-stats").innerHTML =
    '<div class="stats">' + cards.map(c => `<div class="stat"><b>${c[1]}</b><span>${c[0]}</span></div>`).join("") + "</div>" +
    (data.pending ? '<p><button class="btn" id="goPending" type="button">Valider les ' + data.pending + " ouvrage(s) en attente</button></p>" : "") +
    "<h3>Les plus consultés</h3>" +
    (data.top.length ? "<ol>" + data.top.map(t => `<li>${esc(t.title)} (${t.reads})</li>`).join("") + "</ol>" : '<p class="empty">Pas encore de consultations.</p>');
  const g = $("goPending");
  if (g) g.onclick = () => { $("bFilter").value = "pending"; showTab("books"); };
}

/* ---------- Ouvrages ---------- */
async function loadBooks() {
  const { data, error } = await sb.from("books").select("*, categories(name)").order("created_at", { ascending: false });
  if (error) { toast("Chargement impossible : " + error.message, true); return; }
  BOOKS = data; drawBooks();
}

function drawBooks() {
  const f = $("bFilter").value, rows = BOOKS.filter(b => !f || b.status === f);
  $("bList").innerHTML = rows.length ? rows.map(b => `
    <div class="arow">
     <div class="info"><b>${esc(b.title)}</b><small>${esc(b.author)} · ${esc(b.categories ? b.categories.name : "Sans catégorie")}</small>
      <div class="tags"><span class="tag st-${b.status}">${STATUS[b.status]}</span>${b.is_premium ? '<span class="tag p">Premium</span>' : ""}${b.submitted_by ? '<span class="tag">Soumis par un auteur</span>' : ""}${b.file_path ? '<span class="tag">PDF</span>' : ""}${b.audio_path ? '<span class="tag">Audio</span>' : ""}</div></div>
     <div class="acts">
      ${b.status !== "published" ? `<button class="btn" data-act="publish" data-id="${b.id}">Publier</button>` : ""}
      ${b.status === "pending" ? `<button class="btn alt" data-act="reject" data-id="${b.id}">Rejeter</button>` : ""}
      ${b.status === "published" ? `<button class="btn alt" data-act="reject" data-id="${b.id}">Retirer</button>` : ""}
      <button class="btn alt" data-act="edit" data-id="${b.id}">Modifier</button>
      <button class="btn alt danger" data-act="del" data-id="${b.id}">Supprimer</button>
     </div></div>`).join("") : '<p class="empty">Aucun ouvrage dans cette liste.</p>';
}

$("bFilter").onchange = drawBooks;
$("bAdd").onclick = () => openBook(null);

$("bList").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const id = b.dataset.id, act = b.dataset.act;
  if (act === "edit") return openBook(id);
  if (act === "del") return delBook(id);
  const status = act === "publish" ? "published" : "rejected";
  const { error } = await sb.from("books").update({ status }).eq("id", id);
  if (error) return toast("Action impossible : " + error.message, true);
  toast(status === "published" ? "Ouvrage publié." : "Ouvrage retiré de la bibliothèque.");
  loadBooks();
});

function openBook(id) {
  editId = id;
  const b = BOOKS.find(x => x.id === id) || {};
  $("bkTitle").textContent = id ? "Modifier l’ouvrage" : "Ajouter un ouvrage";
  $("fTitle").value = b.title || ""; $("fAuthor").value = b.author || ""; $("fDesc").value = b.description || "";
  $("fCat").innerHTML = '<option value="">Sans catégorie</option>' + CATS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  $("fCat").value = b.category_id || "";
  $("fStatus").value = b.status || "pending";
  $("fPrem").checked = !!b.is_premium; $("fDl").checked = !!b.downloadable;
  $("fCol").value = b.cover_color || "#123a8f"; $("fUrl").value = b.external_url || "";
  const lo = '<option value="">—</option>' + LANGS.map(l => `<option value="${esc(l.code)}">${esc(l.name)}</option>`).join("");
  $("fLang").innerHTML = lo; $("fOlg").innerHTML = lo; $("fLang").value = b.language || "fr"; $("fOlg").value = b.original_language || "";
  $("fSub").value = b.subtitle || ""; $("fPub").value = b.publisher || ""; $("fYear").value = b.publication_year || ""; $("fPages").value = b.pages || "";
  $("fIsbn").value = b.isbn || ""; $("fTr").checked = !!b.is_translation; $("fLic").value = b.license || ""; $("fKw").value = b.keywords || "";
  ["fCover", "fPdf", "fAud"].forEach(k => { $(k).value = ""; });
  $("fInfo").textContent = id ? "Fichiers actuels : " + [b.cover_url && "couverture", b.file_path && "PDF", b.audio_path && "audio"].filter(Boolean).join(", ") +
    ". Choisir un nouveau fichier remplace l’ancien." : "Taille maximale par fichier : 50 Mo (offre gratuite Supabase).";
  $("bkDlg").showModal();
}

async function upload(bucket, folder, file) {
  const clean = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.\-]+/g, "-");
  const path = folder + "/" + Date.now() + "-" + clean;
  const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return path;
                                                                        }
                                
