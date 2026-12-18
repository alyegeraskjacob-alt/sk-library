/* SK DIGITAL LIBRARY – performances : le lecteur PDF ne se charge que si on ouvre un PDF,
   message en cas de perte de connexion. Ce fichier se charge APRÈS tous les autres. */

var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
var PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
var pdfLoading = null;

function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve();
  if (!pdfLoading) {
    pdfLoading = new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = PDFJS;
      s.onload = function () { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; ok(); };
      s.onerror = function () { pdfLoading = null; ko(); };
      document.head.appendChild(s);
    });
  }
  return pdfLoading;
}

var _openPdf = openPdf;
openPdf = function (b, url) {
  loadPdfJs().then(function () { _openPdf(b, url); }, function () {
    setR("Le lecteur PDF n’a pas pu se charger. Vérifiez votre connexion et réessayez.");
  });
};

addEventListener("offline", function () { notify("Vous êtes hors connexion : certaines fonctions sont indisponibles."); });
addEventListener("online", function () { notify("Connexion rétablie."); });
