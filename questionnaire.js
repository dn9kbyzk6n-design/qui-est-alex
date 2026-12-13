// Qui est Alex? — questionnaire de la galerie (cellulaire)
import { ecouter, ecrire, esc, codeDepuisUrl } from "./commun.js";
import { CODE_Q, ETUDIANTS, AFFICHES, FUTUR, MOTS_MIN } from "./questionnaire-data.js";
const mots = (s) => (String(s || "").trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

const racine = document.getElementById("app");
const code = codeDepuisUrl() || CODE_Q;
const deux = (n) => String(n).padStart(2, "0");
let moi = localStorage.getItem("qg_etudiant_" + code);
let etat = null, vue = "liste", affiche = 1, toast = "", dernier = "";

ecouter(code, (d) => { etat = d; rendre(); });
rendre();

function g() { return (etat && etat.galerie) || {}; }
function mesRep() { return ((g().rep || {})[moi]) || {}; }
function etudiant() { return ETUDIANTS.find((e) => e.id === moi); }

function rendre(force) {
  const h = html();
  if (!force && h === dernier) return;
  dernier = h; racine.innerHTML = h; apres();
}

function html() {
  if (!etat) return `<div class="attente"><div class="kicker">Qui est Alex?</div><p class="doux">Connexion…</p></div>`;
  if (!moi || !etudiant()) return vueNom();
  if (vue === "affiche") return vueAffiche();
  if (vue === "futur") return vueFutur();
  return vueListe();
}

function vueNom() {
  return `<div class="pile"><div class="kicker">Profession technologue · TP2B</div><h1>Qui est Alex?</h1>
  <p class="doux" style="margin:0">En équipe, avec un seul cellulaire : faites le tour des affiches et notez, pour chacune, les idées les plus pertinentes sur Alex.</p></div>
  <div class="pile"><div style="font-weight:600">Quelle est votre équipe?</div>
  <div class="grille-av">${ETUDIANTS.map((e) => `<button class="choix" data-action="nom" data-id="${e.id}"><span>${esc(e.nom)}</span></button>`).join("")}</div></div>`;
}

function vueListe() {
  const r = mesRep();
  const e = etudiant();
  const autres = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n !== e.affiche);
  const faits = autres.filter((n) => r[n] && (r[n].idees || r[n].reponse)).length;
  const futurOuvert = !!(g().config && g().config.futurOuvert);
  const futurFait = ((g().futur || {})[moi] || {}).idees;
  return `<div class="rangee"><div class="pile" style="gap:2px"><div class="sg" style="font-weight:700;font-size:20px">Bonjour ${esc(e.nom)}!</div>
    <div class="petit doux">Votre affiche : ${deux(e.affiche)}</div></div><span class="espace"></span>
    <button class="btn lien" data-action="changer">Pas votre équipe?</button></div>
  <div class="pile"><div class="rangee petit" style="font-weight:600"><span>Affiches visitées</span><span class="espace"></span><span style="color:var(--jaune)">${faits} / ${autres.length}</span></div>
  <div class="barre"><div style="width:${Math.round(faits / autres.length * 100)}%"></div></div></div>
  ${toast ? `<div class="bandeau" style="background:var(--vert)">${esc(toast)}</div>` : ""}
  <div class="pile">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
    const fait = r[n] && (r[n].idees || r[n].reponse), mienne = n === e.affiche;
    return `<button class="item-q" data-action="ouvrir" data-n="${n}" ${mienne ? 'style="opacity:.7"' : ""}>
      <div class="pile" style="gap:2px;flex-grow:1;min-width:0"><div class="t">Affiche ${deux(n)}${mienne ? " · la vôtre" : ""}</div><div class="q">${esc(AFFICHES[n].theme)}</div></div>
      <span class="badge ${fait ? "ok" : "vide"}">${fait ? "Fait" : mienne ? "Facultatif" : "À faire"}</span></button>`;
  }).join("")}
  <button class="item-q" data-action="futur" ${futurOuvert ? 'style="border:2px solid var(--jaune)"' : 'style="opacity:.6" disabled'}>
    <div class="pile" style="gap:2px;flex-grow:1"><div class="t">Le futur d'Alex</div><div class="q">${futurOuvert ? "C'est le moment : vos idées pour Alex dans 10 ans." : "S'ouvrira après la discussion en classe."}</div></div>
    <span class="badge ${futurFait ? "ok" : "vide"}">${futurFait ? "Fait" : futurOuvert ? "À faire" : "Plus tard"}</span></button></div>`;
}

function vueAffiche() {
  const a = AFFICHES[affiche];
  const auteurs = ETUDIANTS.filter((e) => e.affiche === affiche).map((e) => e.nom).join(", ") || "l'équipe de l'affiche";
  return `<div class="rangee"><button class="btn lien" data-action="retour">← Les affiches</button></div>
  <div class="pile" style="gap:4px"><div class="kicker">Affiche ${deux(affiche)} · ${esc(a.theme)}</div><h2>${esc(a.question)}</h2></div>
  <div class="bandeau" style="text-align:left;display:flex;gap:10px;align-items:flex-start;font-weight:600">
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0E2A4F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path></svg>
    <div><div style="font-size:16px;font-weight:800">Discutez avec les concepteurs de l'affiche!</div>
    <div style="font-size:14px;font-weight:600">Avant d'écrire, allez poser vos questions à <strong>${esc(auteurs)}</strong>.</div></div></div>
  <div class="carte pile">
    <div class="champ"><label for="question">Notre question à ${esc(auteurs)}</label><input id="question" maxlength="200" data-cle="question" data-requis></div>
    <div class="champ"><label for="reponse">Leur réponse</label><textarea id="reponse" rows="4" data-cle="reponse" data-mots data-requis></textarea></div>
  </div>
  <div class="champ"><label for="idees">Les idées les plus pertinentes de l'affiche</label><textarea id="idees" rows="5" data-cle="idees" data-mots placeholder="Ce qui vous semble le plus important ou le plus surprenant, en vos mots."></textarea></div>
  <div class="champ"><label for="pro">Le professionnel rencontré (fonction, milieu)</label><input id="pro" maxlength="120" data-cle="pro" placeholder="Ex. : technologue, petite firme en résidentiel"></div>
  <div class="rangee petit" style="font-weight:600"><span>Mots écrits (réponse + idées)</span><span class="espace"></span><span id="compteur">0 / ${MOTS_MIN}</span></div>
  <div class="barre verte"><div id="barre-mots" style="width:0%"></div></div>
  <button class="btn" data-action="enregistrer" data-cible="requis">Enregistrer</button>
  <p class="petit doux" id="manque" style="margin:0;text-align:center"></p>`;
}

function vueFutur() {
  return `<div class="rangee"><button class="btn lien" data-action="retour">← Les affiches</button></div>
  <div class="pile" style="gap:4px"><div class="kicker">${esc(FUTUR.theme)}</div><h2>${esc(FUTUR.question)}</h2></div>
  <div class="champ"><label for="futur">Vos idées (2 ou 3)</label><textarea id="futur" rows="6" data-cle="futur" data-requis placeholder="Où travaille-t-il? Quel poste? Qu'est-ce qui a changé? Une anecdote?"></textarea></div>
  <button class="btn" data-action="enregistrer-futur" data-cible="requis">Enregistrer</button>`;
}

function cle(k) { return `qg_${code}_${moi}_${vue === "futur" ? "futur" : affiche}_${k}`; }
function apres() {
  racine.querySelectorAll("[data-cle]").forEach((el) => {
    const k = el.dataset.cle;
    let v = localStorage.getItem(cle(k));
    if (v == null) {
      if (k === "futur") v = ((g().futur || {})[moi] || {}).idees || "";
      else v = ((mesRep()[affiche]) || {})[k] || "";
    }
    el.value = v;
    el.addEventListener("input", () => { localStorage.setItem(cle(k), el.value); verifier(); });
  });
  verifier();
}
function verifier() {
  let ok = [...racine.querySelectorAll("[data-requis]")].every((el) => el.value.trim());
  const champsMots = [...racine.querySelectorAll("[data-mots]")];
  if (champsMots.length) {
    const n = champsMots.reduce((t, el) => t + mots(el.value), 0);
    const c = document.getElementById("compteur"), b = document.getElementById("barre-mots"), m = document.getElementById("manque");
    if (c) { c.textContent = n + " / " + MOTS_MIN; c.style.color = n >= MOTS_MIN ? "var(--vert)" : "var(--jaune)"; }
    if (b) b.style.width = Math.min(100, Math.round(n / MOTS_MIN * 100)) + "%";
    const qOk = (document.getElementById("question") || {}).value?.trim();
    if (m) m.textContent = !qOk ? "Notez la question posée aux concepteurs de l'affiche." : n < MOTS_MIN ? `Encore ${MOTS_MIN - n} mots avant de pouvoir enregistrer.` : "";
    if (n < MOTS_MIN) ok = false;
  }
  racine.querySelectorAll('[data-cible="requis"]').forEach((b) => (b.disabled = !ok));
}
const val = (id) => (document.getElementById(id) || {}).value?.trim() || "";

racine.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  try {
    if (a === "nom") { moi = el.dataset.id; localStorage.setItem("qg_etudiant_" + code, moi); rendre(true); }
    else if (a === "changer") { if (confirm("Changer d'équipe? Vos réponses restent enregistrées.")) { moi = null; localStorage.removeItem("qg_etudiant_" + code); rendre(true); } }
    else if (a === "ouvrir") { affiche = parseInt(el.dataset.n, 10); vue = "affiche"; toast = ""; scrollTo(0, 0); rendre(true); }
    else if (a === "futur") { vue = "futur"; toast = ""; scrollTo(0, 0); rendre(true); }
    else if (a === "retour") { vue = "liste"; scrollTo(0, 0); rendre(true); }
    else if (a === "enregistrer") {
      await ecrire(code, `galerie/rep/${moi}/${affiche}`, { pro: val("pro"), idees: val("idees"), question: val("question"), reponse: val("reponse"), t: Date.now() });
      ["pro", "idees", "question", "reponse"].forEach((k) => localStorage.removeItem(cle(k)));
      toast = "Affiche " + deux(affiche) + " enregistrée!"; vue = "liste"; scrollTo(0, 0); rendre(true);
    } else if (a === "enregistrer-futur") {
      await ecrire(code, `galerie/futur/${moi}`, { idees: val("futur"), t: Date.now() });
      localStorage.removeItem(cle("futur"));
      toast = "Vos idées pour le futur d'Alex sont enregistrées!"; vue = "liste"; scrollTo(0, 0); rendre(true);
    }
  } catch (err) {
    console.error(err);
    alert("L'enregistrement n'a pas fonctionné. Vérifiez votre connexion et réessayez.");
  }
});
