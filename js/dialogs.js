/* Fenêtres du site (fiche d’un livre, compte, lecture, paiement).
   Ce fichier doit être chargé AVANT app-1.js. */
document.body.insertAdjacentHTML("beforeend", `
<dialog id="dlg" aria-labelledby="dTitle">
 <div class="dcover" id="dCover"></div>
 <div class="dbody">
  <span class="tag" id="dTag"></span>
  <h3 id="dTitle"></h3>
  <p class="dmeta" id="dMeta"></p>
  <p id="dDesc"></p>
  <p class="note" id="dNote" role="status"></p>
  <div class="dact"><button class="btn" id="dRead" type="button" hidden>Lire</button><button class="btn" id="dListen" type="button" hidden>Écouter</button><a class="btn" id="dExt" hidden target="_blank" rel="noopener noreferrer">Lire gratuitement (source externe)</a><button class="btn alt" id="dFav" type="button" hidden>☆ Ajouter aux favoris</button><button class="btn alt" id="dClose" type="button">Fermer</button></div>
  <div class="share" id="dShare"></div>
  <div class="rev" id="revBox" hidden>
   <h4>Avis des lecteurs <span class="stars" id="revSum"></span></h4>
   <div id="revList"></div>
   <form id="revForm" class="aform" hidden>
    <label>Votre note<select id="revRate"><option value="5">5 sur 5</option><option value="4">4 sur 5</option><option value="3">3 sur 5</option><option value="2">2 sur 5</option><option value="1">1 sur 5</option></select></label>
    <label>Votre avis<textarea id="revText" rows="3" maxlength="1000" required></textarea></label>
    <p class="note" id="revMsg" role="status"></p>
    <div class="dact"><button class="btn" id="revSend" type="submit">Publier mon avis</button><button class="btn alt" id="revDel" type="button" hidden>Supprimer mon avis</button></div>
   </form>
   <p class="note" id="revLogin" hidden>Connectez-vous pour donner votre avis.</p>
  </div>
  <div class="dact"><button class="btn" id="dRead" type="button" hidden>Lire</button><button class="btn" id="dListen" type="button" hidden>Écouter</button><button class="btn alt" id="dFav" type="button" hidden>☆ Ajouter aux favoris</button><button class="btn alt" id="dClose">Fermer</button></div>
 
 </div>
</dialog>

<dialog id="authDlg" aria-labelledby="aTitle">
 <div class="dbody">
  <h3 id="aTitle">Connexion</h3>
  <form id="authForm" class="aform">
   <label id="nameRow" hidden>Nom affiché<input id="aName" autocomplete="name"></label>
   <label>E-mail<input id="aMail" type="email" required autocomplete="email"></label>
   <label>Mot de passe (8 caractères minimum)<input id="aPass" type="password" required minlength="8" autocomplete="current-password"></label>
   <p class="note" id="aMsg" role="status"></p>
   <div class="dact"><button class="btn" id="aGo" type="submit">Se connecter</button><button class="btn alt" id="aSwitch" type="button">Créer un compte</button></div>
   <div class="dact"><button class="btn alt" id="aClose" type="button">Fermer</button></div>
  </form>
  <div id="acct" class="aform" hidden>
   <label>Nom affiché<input id="pName" autocomplete="name"></label>
   <p class="note" id="pMail"></p>
   <p>Offre : <b id="pPlan">Gratuit</b></p>
   <h3 class="sub">Récemment consultés</h3>
   <ul id="hist"></ul>
   <div class="dact"><button class="btn" id="pBuy" type="button">Passer à Premium ou prolonger</button></div>
   <div class="dact"><button class="btn" id="pSave" type="button">Enregistrer</button><button class="btn alt" id="pOut" type="button">Se déconnecter</button></div>
   <div class="dact"><button class="btn alt" id="pClose" type="button">Fermer</button></div>
  </div>
 </div>
</dialog>

<dialog id="rdDlg" class="reader" aria-labelledby="rTitle">
 <div class="rbar"><h3 id="rTitle"></h3><button class="btn alt" id="rClose" type="button">Fermer</button></div>
 <div id="pdfBox">
  <div class="rtools">
   <button class="btn alt" id="rPrev" type="button" aria-label="Page précédente">‹</button>
   <span id="rPos" aria-live="polite"></span>
   <button class="btn alt" id="rNext" type="button" aria-label="Page suivante">›</button>
   <button class="btn alt" id="rZm" type="button" aria-label="Réduire">−</button>
   <button class="btn alt" id="rZp" type="button" aria-label="Agrandir">+</button>
   <button class="btn alt" id="rBm" type="button">Marquer cette page</button>
   <select id="rBmSel" aria-label="Marque-pages"></select>
  </div>
  <div class="rpage" id="rPage"><canvas id="rCanvas"></canvas></div>
 </div>
 <div id="audBox" hidden><audio id="aud" controls preload="none"></audio></div>
 <p class="note" id="rMsg" role="status"></p>
 <div class="rfoot"><button class="btn" id="rDl" type="button" hidden>Télécharger</button></div>
</dialog>

<dialog id="payDlg" aria-labelledby="payTitle">
 <div class="dbody">
  <h3 id="payTitle">Passer à Premium</h3>
  <p class="note" id="payNote" role="status"></p>
  <form id="payForm" class="aform">
   <label>Devise<select id="payCur"></select></label>
   <label>Durée<select id="payPlan"></select></label>
   <p class="note">Carte bancaire, M-Pesa, mobile money ou virement : les moyens proposés dépendent de la devise et de votre pays. Paiement sécurisé par Flutterwave.</p>
   <div class="dact"><button class="btn" id="payGo" type="submit" disabled>Payer</button><button class="btn alt" id="payClose" type="button">Fermer</button></div>
  </form>
 </div>
</dialog>
`);
