/* Configuration de SK DIGITAL LIBRARY.
   La clé « publishable » est faite pour être publique : la sécurité repose sur les règles de la base.
   Ne mettez JAMAIS la clé « secret » dans ce fichier. */
var SUPABASE_URL = "https://qzjyrnulcjllfjeobltj.supabase.co";
var SUPABASE_ANON_KEY = "sb_publishable_EfK_dYHtv3TqIGW1Rd88PA_yBwtj3H1";

/* Paiement Premium par mobile money (activé à la main par l'administrateur). */
var PAYMENT = {
  mode: "manual",
  numero: "+243864989190",
  whatsapp: "+243977060272",
  nom: "",
  offres: [{ label: "1 mois", prix: "2 $" }, { label: "1 an", prix: "20 $" }]
};

/* Informations affichées sur la page des mentions légales (legal.html). */
var LEGAL = {
  editeur: "KISEMBO ALYEGERA SK",
  pays: "République démocratique du Congo",
  email: "alyegeraskjacob@gmail.com"
};

/* Réseaux sociaux : collez vos liens complets (https://...). Seuls les champs remplis s'affichent sur le site. */
var SOCIAL = {
  facebook: "",
  instagram: "",
  x: "",
  youtube: "",
  tiktok: "",
  linkedin: "",
  telegram: "",
  whatsapp: "",
  email: ""
};
   
var CAPTCHA_SITEKEY = "0x4AAAAAAG59OlQMs1EDIf27";
