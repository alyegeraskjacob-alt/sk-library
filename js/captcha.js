/* SK DIGITAL LIBRARY – protection anti-robots (Cloudflare Turnstile).
   Tant que CAPTCHA_SITEKEY est vide dans config.js, ce fichier ne fait rien.
   Il ajoute la vérification à l'inscription, à la connexion et au mot de passe oublié. */

var CF = { id: null, box: null };

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  return new Promise(function (ok, ko) {
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.onload = ok; s.onerror = function () { ko(new Error("captcha")); };
    document.head.appendChild(s);
  });
}

/* Renvoie un jeton de vérification, ou "" si la protection n'est pas configurée */
function captchaToken() {
  if (typeof CAPTCHA_SITEKEY === "undefined" || !CAPTCHA_SITEKEY) return Promise.resolve("");
  return loadTurnstile().then(function () {
    return new Promise(function (ok, ko) {
      var host = document.querySelector("dialog[open]") || document.body;
      if (!CF.box) { CF.box = document.createElement("div"); CF.box.style.cssText = "display:flex;justify-content:center;margin:8px 0"; }
      host.appendChild(CF.box);
      if (CF.id !== null) { try { turnstile.remove(CF.id); } catch (e) {} CF.box.innerHTML = ""; }
      CF.id = turnstile.render(CF.box, {
        sitekey: CAPTCHA_SITEKEY, appearance: "interaction-only",
        callback: function (t) { ok(t); },
        "error-callback": function () { ko(new Error("captcha")); },
        "timeout-callback": function () { ko(new Error("captcha")); }
      });
    });
  });
}

var CAPTCHA_FAIL = { data: { user: null, session: null }, error: { message: "La vérification anti-robot a échoué. Réessayez." } };

function patchCaptcha(client) {
  if (!client || !client.auth || client.auth.__captcha) return;
  client.auth.__captcha = true;
  ["signUp", "signInWithPassword"].forEach(function (m) {
    var f = client.auth[m].bind(client.auth);
    client.auth[m] = function (cred) {
      return captchaToken().then(function (t) {
        if (t) cred = Object.assign({}, cred, { options: Object.assign({}, cred && cred.options, { captchaToken: t }) });
        return f(cred);
      }, function () { return CAPTCHA_FAIL; });
    };
  });
  var r = client.auth.resetPasswordForEmail.bind(client.auth);
  client.auth.resetPasswordForEmail = function (email, opts) {
    return captchaToken().then(function (t) {
      return r(email, t ? Object.assign({}, opts, { captchaToken: t }) : opts);
    }, function () { return CAPTCHA_FAIL; });
  };
}

if (typeof sb !== "undefined") patchCaptcha(sb);
