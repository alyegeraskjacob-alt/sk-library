/* SK DIGITAL LIBRARY – lecteur amélioré : plein écran, barre de progression PDF,
   audio (reculer/avancer 15 s, vitesse, titre et auteur, reprise de lecture).
   Ce fichier se charge APRÈS tous les autres. */

var RATEKEY = "skdl:vitesse", audLast = 0;
function lsGet(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

/* ---------- PDF : plein écran et barre de progression ---------- */
function ensurePdfTools() {
  if (!$("rSeek")) {
    var w = document.createElement("div"); w.className = "rseek";
    w.innerHTML = '<input type="range" id="rSeek" min="1" max="1" value="1" aria-label="Progression de la lecture"><span id="rPct" aria-live="polite"></span>';
    $("pdfBox").insertBefore(w, $("rPage"));
    $("rSeek").addEventListener("input", function () { go(Number(this.value)); });
  }
  if (!$("rFs") && document.fullscreenEnabled) {
    var b = document.createElement("button"); b.id = "rFs"; b.type = "button"; b.className = "btn alt"; b.textContent = "Plein écran";
    $("rBmSel").insertAdjacentElement("afterend", b);
    b.onclick = function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else $("rdDlg").requestFullscreen().catch(function () { setR("Le plein écran n’est pas disponible sur cet appareil."); });
    };
  }
}

var _ui = ui;
ui = function () {
  _ui();
  var s = $("rSeek");
  if (!s || !rTotal) return;
  s.max = rTotal; s.value = rPage;
  $("rPct").textContent = Math.round(rPage / rTotal * 100) + " %";
};

/* ---------- Audio : ±15 s, vitesse, titre, reprise ---------- */
function ensureAudioTools() {
  if ($("aTitle")) return;
  var d = document.createElement("div"); d.id = "audExtra";
  d.innerHTML = '<p id="aTitle" class="atitle"></p><div class="arow2"><button class="btn alt" type="button" id="aBack">−15 s</button><button class="btn alt" type="button" id="aFwd">+15 s</button>' +
    '<label>Vitesse <select id="aRate"><option value="0.75">0,75×</option><option value="1">1×</option><option value="1.25">1,25×</option><option value="1.5">1,5×</option><option value="2">2×</option></select></label></div>';
  $("audBox").insertBefore(d, $("aud"));
  $("aBack").onclick = function () { $("aud").currentTime = Math.max(0, $("aud").currentTime - 15); };
  $("aFwd").onclick = function () { $("aud").currentTime = Math.min($("aud").duration || 1e9, $("aud").currentTime + 15); };
  $("aRate").onchange = function () { lsSet(RATEKEY, this.value); $("aud").defaultPlaybackRate = Number(this.value); $("aud").playbackRate = Number(this.value); };
}

function saveAudio(force) {
  var a = $("aud"), t = Math.floor(a.currentTime || 0);
  if (!sb || !user || !curBook || !curBook.id || !t) return;
  if (!force && Math.abs(t - audLast) < 5) return;
  audLast = t;
  var rec = { user_id: user.id, book_id: curBook.id, audio_position: t, last_read_at: new Date().toISOString() };
  if (a.duration) rec.progress = Math.min(100, Math.round(t / a.duration * 100));
  sb.from("reading_history").upsert(rec, { onConflict: "user_id,book_id" });
}

function audioInit() {
  ensureAudioTools();
  var a = $("aud"), r = lsGet(RATEKEY, "1");
  $("aRate").value = r; $("aTitle").textContent = curBook.t + " · " + curBook.a; audLast = 0;
  a.addEventListener("loadedmetadata", function () {
    a.defaultPlaybackRate = Number(r); a.playbackRate = Number(r);
    if (!sb || !user || !curBook.id) return;
    sb.from("reading_history").select("audio_position").eq("user_id", user.id).eq("book_id", curBook.id).maybeSingle().then(function (x) {
      var p = x.data && x.data.audio_position;
      if (p && p > 5 && p < (a.duration || 0) - 5) { a.currentTime = p; setR("Reprise à " + Math.floor(p / 60) + " min " + (p % 60) + " s."); }
    });
  }, { once: true });
}

var _start = start;
start = function (kind) {
  _start(kind);
  if (!$("rdDlg").open) return;
  if (kind === "aud") audioInit(); else ensurePdfTools();
};

$("aud").addEventListener("timeupdate", function () { saveAudio(false); });
$("aud").addEventListener("pause", function () { saveAudio(true); });
$("rClose").addEventListener("click", function () { saveAudio(true); }, true);
$("rdDlg").addEventListener("cancel", function () { saveAudio(true); });
$("rdDlg").addEventListener("close", function () { if (document.fullscreenElement) document.exitFullscreen(); });
document.addEventListener("fullscreenchange", function () { var b = $("rFs"); if (b) b.textContent = document.fullscreenElement ? "Quitter le plein écran" : "Plein écran"; });

var lecteurCss = document.createElement("style");
lecteurCss.textContent = ".rseek{display:flex;align-items:center;gap:10px;padding:4px 12px}.rseek input{flex:1}" +
  ".arow2{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.atitle{font-weight:700;margin:0 0 10px}" +
  ".reader:fullscreen{width:100%;height:100%;max-width:none;max-height:none;border-radius:0}";
document.head.appendChild(lecteurCss);
