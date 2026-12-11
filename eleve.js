// Qui est Alex? — application du binôme (cellulaire)
import {
  ecouter, ecrire, maj, QUESTIONS, NB_Q, AFFICHES, AVATARS, CATEGORIES, LETTRES,
  avatarHtml, esc, nomsBinome, porteur, ordreReponses, codeDepuisUrl
} from "./commun.js";

const racine = document.getElementById("app");
const deux = (n) => String(n).padStart(2, "0");

let session = null;
try { session = JSON.parse(localStorage.getItem("qa_session") || "null"); } catch (e) { session = null; }
const codeUrl = codeDepuisUrl();
if (session && codeUrl && session.code !== codeUrl) session = null;

let code = codeUrl || (session && session.code) || "";
let etat = null;          // données de la partie
let desabonner = null;
let dernierHtml = "";
let toast = "";
const ui = { vue: "liste", q: 0, etape: 1, ouvert: null, lus: {}, choix: {}, choixUne: {}, avatar: null };

function sauverSession() { localStorage.setItem("qa_session", JSON.stringify(session)); }
function cleBrouillon(q, k) { return `qa_${code}_${session.b}_${q}_${k}`; }

function brancher(c) {
  if (desabonner) desabonner();
  code = c; etat = null;
  desabonner = ecouter(code, (d) => { etat = d; rendre(); });
  rendre();
}

// ---------- Rendu ----------
function rendre(force) {
  surveiller();
  const html = vue();
  if (!force && html === dernierHtml) return;
  dernierHtml = html;
  racine.innerHTML = html;
  apresRendu();
}

function vue() {
  if (!code) return vueCode();
  if (!etat) return `<div class="attente"><div class="kicker">Qui est Alex?</div><p class="doux">Connexion à la partie ${esc(code)}…</p></div>`;
  if (!etat.config) return vueCode("Aucune partie ne porte le code « " + code + " ». Vérifiez le code au tableau.");
  const binomes = etat.config.binomes || {};
  if (!session || session.code !== code || !binomes[session.b]) return vueBinomes();
  const eq = (etat.equipes || {})[session.b];
  if (!eq || !eq.nom || eq.avatar == null) return vuePion();
  const phase = etat.config.phase || "accueil";
  let corps;
  if (phase === "redaction") corps = ui.vue === "question" ? vueQuestion(ui.q) : vueListe();
  else if (phase === "vote") corps = vueVote(etat.config.voteIndex || 0);
  else if (phase === "podium") corps = vueAttente("Regardez le grand écran!", "Le podium des meilleurs enquêteurs est dévoilé.");
  else corps = vueAttente("Vous êtes prêts!", "La partie va bientôt commencer. Gardez vos notes à portée de main.");
  return bandeau() + corps;
}

function bandeau() {
  const m = etat.config.message;
  if (!m || !m.texte || Date.now() - (m.t || 0) > 10 * 60 * 1000) return "";
  return `<div class="bandeau" role="status">${esc(m.texte)}</div>`;
}

function enTete() {
  const eq = etat.equipes[session.b];
  const b = etat.config.binomes[session.b];
  return `<div class="rangee">${avatarHtml(eq.avatar, 36)}<div class="pile" style="gap:2px"><div class="sg" style="font-weight:700;font-size:18px">${esc(eq.nom)}</div><div class="petit doux">${esc(nomsBinome(b))}</div></div></div>`;
}

function vueCode(erreur) {
  return `<div class="pile"><div class="kicker">Profession technologue · TP2B</div><h1>Qui est Alex?</h1>
  <p class="doux" style="margin:0">Reconstituez la vie d'Alex à deux, une affiche impaire et une affiche paire à la fois.</p></div>
  ${erreur ? `<div class="bandeau" style="background:#E5484D;color:#fff">${esc(erreur)}</div>` : ""}
  <form class="pile" data-form="code">
    <div class="champ"><label for="code">Code de la partie</label>
    <input id="code" name="code" autocomplete="off" autocapitalize="characters" value="${esc(code)}" style="font-family:'Space Grotesk',sans-serif;font-size:20px;letter-spacing:.12em;border:2px solid var(--jaune)"></div>
    <button class="btn" type="submit">Continuer</button>
  </form>`;
}

function vueBinomes() {
  const binomes = etat.config.binomes || {};
  const ids = Object.keys(binomes).sort((x, y) => parseInt(x.slice(1)) - parseInt(y.slice(1)));
  return `<div class="pile"><div class="kicker">Partie ${esc(code)}</div><h1>Qui est Alex?</h1></div>
  <div class="pile"><div style="font-weight:600">Choisissez votre binôme</div>
  ${ids.map((id) => `<button class="choix" data-action="binome" data-id="${id}"><span class="num">${id.slice(1)}</span><span>${esc(nomsBinome(binomes[id]))}</span></button>`).join("")}
  </div>
  <button class="btn lien" data-action="changer-code">Changer de code de partie</button>`;
}

function vuePion() {
  const eqs = etat.equipes || {};
  const pris = {};
  Object.keys(eqs).forEach((id) => { if (id !== session.b && eqs[id] && eqs[id].avatar != null) pris[eqs[id].avatar] = true; });
  const b = etat.config.binomes[session.b];
  const actuel = ui.avatar;
  return `<div class="pile"><div class="kicker">Binôme ${session.b.slice(1)} · ${esc(nomsBinome(b))}</div><h1>Votre équipe</h1></div>
  <div class="champ"><label for="nom">Nom d'équipe</label><input id="nom" maxlength="30" autocomplete="off" data-brouillon="nom-equipe">
  <div class="petit doux">Il restera secret jusqu'au podium.</div></div>
  <div class="pile"><div style="font-weight:600">Choisissez votre avatar</div>
  <div class="grille-av">${AVATARS.map((a, i) => {
    const p = pris[i];
    return `<button class="choix ${actuel === i ? "actif" : ""} ${p ? "pris" : ""}" ${p ? "disabled" : ""} data-action="avatar" data-i="${i}">${avatarHtml(i, 32, p ? "eteint" : "")}<span>${esc(a.nom)}${p ? "<br><span class='petit'>Déjà pris</span>" : ""}</span></button>`;
  }).join("")}</div></div>
  <div class="espace"></div>
  <button class="btn" data-action="valider-equipe">C'est parti!</button>
  <button class="btn lien" data-action="changer-binome">Ce n'est pas notre binôme</button>`;
}

function vueAttente(titre, texte) {
  return enTete() + `<div class="attente"><div class="sg" style="font-size:24px;font-weight:700">${esc(titre)}</div><p class="doux" style="margin:0">${esc(texte)}</p></div>
  <div class="espace"></div><button class="btn lien" data-action="changer-binome">Changer de binôme</button>`;
}

function statut(q) {
  const r = ((etat.reponses || {})[q] || {})[session.b];
  if (r && r.envoye) return "ok";
  if (r) return "cours";
  return "vide";
}

function vueListe() {
  const faits = QUESTIONS.filter((x) => statut(x.i) === "ok").length;
  return enTete() + `
  <div class="pile"><div class="rangee petit" style="font-weight:600"><span>Questions résolues</span><span class="espace"></span><span style="color:var(--jaune)">${faits} / ${NB_Q}</span></div>
  <div class="barre"><div style="width:${Math.round(faits / NB_Q * 100)}%"></div></div></div>
  ${toast ? `<div class="bandeau" style="background:var(--vert)">${esc(toast)}</div>` : ""}
  <div class="pile">${QUESTIONS.map((x) => {
    const s = statut(x.i);
    return `<button class="item-q" data-action="ouvrir-q" data-q="${x.i}" ${x.une ? 'style="border:2px solid var(--jaune)"' : ""}>
      <div class="pile" style="gap:3px;flex-grow:1;min-width:0"><div class="t">${esc(x.titre)}</div><div class="q">${esc(x.question)}</div></div>
      <span class="badge ${s}">${s === "ok" ? "Envoyé" : s === "cours" ? "En cours" : "À faire"}</span></button>`;
  }).join("")}</div>
  <p class="petit doux" style="text-align:center;margin:0">Répondez dans l'ordre que vous voulez. Vous pouvez modifier une réponse envoyée jusqu'à la fin de la rédaction.</p>`;
}

function vueQuestion(q) {
  const x = QUESTIONS[q];
  if (x.une) return vueUne();
  const b = etat.config.binomes[session.b];
  const rep = ((etat.reponses || {})[q] || {})[session.b] || {};
  const objet = (etat.config.objets || [])[q] || "";
  const haut = `<div class="rangee"><button class="btn lien" data-action="retour">← Les questions</button><span class="espace"></span>
    <span class="badge cours">${ui.etape === 1 ? "Étape 1 / 3" : "Étapes 2 et 3 / 3"}</span></div>
    <div class="pile" style="gap:4px"><div class="kicker">${esc(x.titre)}</div><h2>${esc(x.question)}</h2></div>`;
  if (ui.etape === 1) {
    const bloc = (aff, cle) => `<div class="carte pile">
      <div class="sg" style="font-weight:700">Affiche ${deux(aff)} · ${esc(AFFICHES[aff])}</div>
      <div class="petit" style="color:var(--jaune);font-weight:600">Apportée par ${esc(porteur(b, aff))}</div>
      <div class="champ"><label for="${cle}1" class="petit doux" style="font-weight:500">Information 1</label><textarea id="${cle}1" rows="1" class="auto" data-brouillon="${cle}1" data-requis></textarea></div>
      <div class="champ"><label for="${cle}2" class="petit doux" style="font-weight:500">Information 2</label><textarea id="${cle}2" rows="1" class="auto" data-brouillon="${cle}2" data-requis></textarea></div></div>`;
    return haut + `<p class="petit doux" style="margin:0">Mettez vos notes en commun : chacun entre 2 informations de l'affiche qu'il a étudiée.</p>
      ${bloc(x.a, "a")}${bloc(x.b, "b")}
      <p class="petit doux" style="text-align:center;margin:0">Les 4 cases doivent être remplies pour dévoiler l'objet surprise.</p>
      <button class="btn" data-action="devoiler" data-cible="requis">Dévoiler l'objet surprise</button>`;
  }
  const infos = rep.infos || {};
  const puces = ["a1", "a2", "b1", "b2"].map((k) => `<span class="puce">${k[0] === "a" ? deux(x.a) : deux(x.b)} · ${esc(infos[k] || "")}</span>`).join("");
  return haut + `
    <div class="objet"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#0E2A4F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="1"></rect><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1s6 1 6 1zM12 8c2-4 6-4 6-1s-6 1-6 1z"></path></svg>
    <div><div class="kicker" style="color:var(--navy)">Objet surprise</div><div class="nom">${esc(objet)}</div></div></div>
    <div class="rangee" style="flex-wrap:wrap;gap:6px">${puces}</div>
    <div class="champ"><label for="titre">Titre de l'épisode</label><input id="titre" maxlength="60" data-brouillon="titre" data-requis>
    <div class="petit doux">Pas de nom d'équipe ni d'indice : le vote est anonyme.</div></div>
    <div class="champ"><label for="recit">Votre récit (3 à 5 phrases)</label><textarea id="recit" rows="7" data-brouillon="recit" data-requis></textarea>
    <div class="petit doux">Utilisez les informations des deux affiches <strong>et</strong> l'objet surprise.</div></div>
    ${rep.envoye ? `<div class="petit" style="color:var(--vert);font-weight:600;text-align:center">Déjà envoyé. Vous pouvez encore le modifier.</div>` : ""}
    <button class="btn" data-action="envoyer" data-cible="requis">${rep.envoye ? "Envoyer la nouvelle version" : "Envoyer notre récit"}</button>
    <button class="btn lien" data-action="etape1">← Modifier nos informations</button>`;
}

function vueUne() {
  const rep = ((etat.reponses || {})[8] || {})[session.b] || {};
  return `<div class="rangee"><button class="btn lien" data-action="retour">← Les questions</button><span class="espace"></span><span class="badge cours">Question 10</span></div>
  <div class="pile" style="gap:2px"><h2>2036 : Alex fait la une du journal. Pourquoi?</h2><div class="petit doux">Remplissez les zones pointillées. Vous pouvez puiser dans toutes les affiches.</div></div>
  <div class="journal">
    <div class="tete"><div class="oreille">MÉTÉO<br>Ensoleillé<br>Max. 4 °C</div><div class="nom-journal">Le Quotidien du Bâtiment</div><div class="oreille">« Toute la construction, chaque matin »</div></div>
    <div class="folio"><span>VOL. XXVI</span><span>MONTRÉAL, 2 DÉCEMBRE 2036</span><span>2,50 $</span></div>
    <label class="lbl" for="u-titre">GROS TITRE (10 MOTS MAXIMUM)</label>
    <textarea id="u-titre" rows="2" class="gros-titre" maxlength="90" data-brouillon="titre" data-requis></textarea>
    <label class="lbl" for="u-sous">SOUS-TITRE</label>
    <input id="u-sous" class="sous-titre" maxlength="120" data-brouillon="sous">
    <div class="signature">PAR NOTRE CORRESPONDANT</div>
    <div class="photo">Photo imaginée</div>
    <label class="lbl" for="u-legende">LÉGENDE DE LA PHOTO</label>
    <textarea id="u-legende" rows="2" class="legende" maxlength="160" data-brouillon="legende"></textarea>
    <label class="lbl" for="u-article">ARTICLE (3 OU 4 PHRASES)</label>
    <textarea id="u-article" rows="7" class="article" data-brouillon="article" data-requis></textarea>
  </div>
  ${rep.envoye ? `<div class="petit" style="color:var(--vert);font-weight:600;text-align:center">Déjà envoyée. Vous pouvez encore la modifier.</div>` : ""}
  <button class="btn" data-action="envoyer-une" data-cible="requis">${rep.envoye ? "Envoyer la nouvelle version" : "Envoyer notre Une"}</button>`;
}

function vueVote(q) {
  const x = QUESTIONS[q];
  const ordre = ordreReponses(code, etat, q);
  const reps = (etat.reponses || {})[q] || {};
  const dejaVote = ((etat.votes || {})[q] || {})[session.b];
  const tete = `<div class="pile" style="gap:4px"><div class="kicker">Vote ${q + 1} / ${NB_Q} · ${esc(x.titre)}${x.une ? "" : " · " + esc((etat.config.objets || [])[q] || "")}</div>
    <h2>${x.une ? "Votez dans les 3 catégories" : "Lisez chaque réponse, puis choisissez le meilleur lien."}</h2></div>`;
  if (dejaVote) return enTete() + tete + `<div class="attente"><div class="sg" style="font-size:22px;font-weight:700;color:var(--vert)">Vote enregistré ✓</div><p class="doux" style="margin:0">Attendez la question suivante.</p></div>`;
  const autres = ordre.filter((id) => id !== session.b);
  if (!autres.length) return enTete() + tete + `<div class="attente"><p class="doux">Aucune autre réponse à lire pour cette question.</p></div>`;
  const lus = autres.filter((id) => ui.lus[q + ":" + id]).length;
  const tousLus = lus === autres.length;
  const cartes = ordre.map((id, k) => {
    const r = reps[id], l = LETTRES[k];
    if (id === session.b) return `<div class="rep mienne"><button disabled><span class="lettre" style="color:#7E95B8">${l}</span><span style="flex-grow:1;font-weight:600">${esc(r.titre)}</span><span class="petit">Votre réponse</span></button></div>`;
    const ouvert = ui.ouvert === id, lu = ui.lus[q + ":" + id];
    const choisi = !x.une && ui.choix[q] === id;
    let corps = "";
    if (ouvert) {
      if (x.une) corps = `<div class="corps"><div class="journal" style="padding:10px"><div class="nom-journal" style="font-family:'UnifrakturMaguntia',serif;text-align:center;font-size:20px">Le Quotidien du Bâtiment</div>
        <div class="lu-titre">${esc(r.titre)}</div>${r.sous ? `<div class="sous-titre">${esc(r.sous)}</div>` : ""}
        ${r.legende ? `<div class="legende">Photo : ${esc(r.legende)}</div>` : ""}<div class="lu-article">${esc(r.article)}</div></div></div>`;
      else {
        const inf = r.infos || {};
        corps = `<div class="corps"><p style="margin:0">${esc(r.recit)}</p><div class="petit doux">Infos utilisées : ${["a1", "a2", "b1", "b2"].map((kk) => esc(inf[kk] || "")).join(" · ")}</div>
        <button class="btn ${choisi ? "" : "secondaire"}" data-action="choisir" data-id="${id}">${choisi ? "Choisie ✓" : "Choisir cette réponse"}</button></div>`;
      }
    }
    return `<div class="rep ${ouvert ? "ouvert" : lu ? "lu" : ""}"><button data-action="ouvrir-rep" data-id="${id}" aria-expanded="${ouvert}">
      <span class="lettre">${l}</span><span style="flex-grow:1;font-weight:600">${esc(r.titre)}</span>
      <span class="petit" style="font-weight:700">${choisi ? "Choisie" : lu ? "Lu ✓" : "À lire"}</span><span aria-hidden="true">${ouvert ? "▴" : "▾"}</span></button>${corps}</div>`;
  }).join("");
  const progres = `<div class="rangee"><div class="barre verte espace"><div style="width:${Math.round(lus / autres.length * 100)}%"></div></div><span class="petit" style="font-weight:700">Textes lus : ${lus} / ${autres.length}</span></div>`;
  let pied;
  if (x.une) {
    const cats = CATEGORIES.map((c) => `<div class="carte pile"><div class="rangee"><div class="sg" style="font-weight:700;font-size:17px">${c.nom}</div><span class="espace"></span>
      <span class="petit" style="color:var(--jaune);font-weight:600">${ui.choixUne[c.id] ? "Réponse " + LETTRES[ordre.indexOf(ui.choixUne[c.id])] : ""}</span></div>
      <div class="lettres" style="grid-template-columns:repeat(${Math.min(ordre.length, 7)},minmax(0,1fr))">${ordre.map((id, k) => `<button ${id === session.b || !tousLus ? "disabled" : ""} class="${ui.choixUne[c.id] === id ? "actif" : ""}" data-action="choisir-cat" data-cat="${c.id}" data-id="${id}" aria-label="${id === session.b ? "Votre réponse" : "Réponse " + LETTRES[k]}">${LETTRES[k]}</button>`).join("")}</div></div>`).join("");
    const pret = tousLus && CATEGORIES.every((c) => ui.choixUne[c.id]);
    pied = `${tousLus ? "" : `<p class="petit doux" style="text-align:center;margin:0">Ouvrez toutes les Unes pour débloquer le vote.</p>`}${cats}
      <button class="btn" data-action="voter-une" ${pret ? "" : "disabled"}>Envoyer mes 3 votes</button>`;
  } else {
    const c = ui.choix[q];
    const pret = tousLus && c;
    pied = `<p class="petit doux" style="text-align:center;margin:0">${tousLus ? (c ? "" : "Choisissez une réponse en l'ouvrant.") : `Ouvrez les ${autres.length} réponses des autres binômes pour débloquer le vote.`}</p>
      <button class="btn" data-action="voter" ${pret ? "" : "disabled"}>${pret ? "Voter pour " + LETTRES[ordre.indexOf(c)] : tousLus ? "Choisissez une réponse" : `Voter (encore ${autres.length - lus} à lire)`}</button>`;
  }
  return tete + progres + `<div class="pile">${cartes}</div>` + pied;
}

// ---------- Après rendu : brouillons et validations ----------
function apresRendu() {
  racine.querySelectorAll("[data-brouillon]").forEach((el) => {
    const q = el.dataset.brouillon === "nom-equipe" ? "eq" : ui.q;
    const k = el.dataset.brouillon;
    let v = session && session.b ? localStorage.getItem(cleBrouillon(q, k)) : null;
    if (v == null) v = valeurServeur(q, k);
    el.value = v || "";
    const ajuster = () => { if (el.classList.contains("auto")) { el.style.height = "auto"; el.style.height = el.scrollHeight + 2 + "px"; } };
    ajuster();
    el.addEventListener("input", () => { localStorage.setItem(cleBrouillon(q, k), el.value); ajuster(); verifier(); });
  });
  verifier();
}
function valeurServeur(q, k) {
  if (q === "eq") { const eq = (etat.equipes || {})[session.b]; return eq ? eq.nom : ""; }
  const r = ((etat.reponses || {})[q] || {})[session.b] || {};
  if (/^[ab][12]$/.test(k)) return (r.infos || {})[k] || "";
  return r[k] || "";
}
function verifier() {
  const requis = [...racine.querySelectorAll("[data-requis]")];
  const ok = requis.every((el) => el.value.trim().length > 0);
  racine.querySelectorAll('[data-cible="requis"]').forEach((bt) => (bt.disabled = !ok));
}
function valeur(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; }
function viderBrouillons(q, cles) { cles.forEach((k) => localStorage.removeItem(cleBrouillon(q, k))); }

// ---------- Actions ----------
racine.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.dataset.form === "code") {
    const c = valeur("code").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!c) return;
    history.replaceState(null, "", "?p=" + c);
    brancher(c);
  }
});

racine.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  try {
    if (a === "binome") {
      session = { code, b: el.dataset.id }; sauverSession();
      const eq = (etat.equipes || {})[session.b];
      ui.avatar = eq && eq.avatar != null ? eq.avatar : null;
      rendre(true);
    } else if (a === "changer-binome") {
      if (!confirmer("Changer de binôme? Vos réponses restent enregistrées.")) return;
      session = null; localStorage.removeItem("qa_session"); rendre(true);
    } else if (a === "changer-code") {
      session = null; localStorage.removeItem("qa_session"); if (desabonner) desabonner(); code = ""; etat = null; history.replaceState(null, "", location.pathname); rendre(true);
    } else if (a === "avatar") {
      ui.avatar = parseInt(el.dataset.i, 10); rendre(true);
    } else if (a === "valider-equipe") {
      const nom = valeur("nom");
      if (!nom) { alerter("Donnez un nom à votre équipe."); return; }
      if (ui.avatar == null) { alerter("Choisissez un avatar."); return; }
      const eqs = etat.equipes || {};
      if (Object.keys(eqs).some((id) => id !== session.b && eqs[id] && eqs[id].avatar === ui.avatar)) { alerter("Cet avatar vient d'être pris. Choisissez-en un autre."); return; }
      await ecrire(code, "equipes/" + session.b, { nom, avatar: ui.avatar, t: Date.now() });
    } else if (a === "ouvrir-q") {
      ui.vue = "question"; ui.q = parseInt(el.dataset.q, 10); toast = "";
      const r = ((etat.reponses || {})[ui.q] || {})[session.b];
      ui.etape = r && r.infos && ["a1", "a2", "b1", "b2"].every((k) => r.infos[k]) ? 2 : 1;
      window.scrollTo(0, 0); rendre(true);
    } else if (a === "retour") {
      ui.vue = "liste"; window.scrollTo(0, 0); rendre(true);
    } else if (a === "etape1") {
      ui.etape = 1; rendre(true);
    } else if (a === "devoiler") {
      const infos = {}; ["a1", "a2", "b1", "b2"].forEach((k) => (infos[k] = valeur(k)));
      await maj(code, `reponses/${ui.q}/${session.b}`, { infos, t: Date.now() });
      ui.etape = 2; window.scrollTo(0, 0); rendre(true);
    } else if (a === "envoyer") {
      await maj(code, `reponses/${ui.q}/${session.b}`, { titre: valeur("titre"), recit: valeur("recit"), envoye: true, t: Date.now() });
      viderBrouillons(ui.q, ["a1", "a2", "b1", "b2", "titre", "recit"]);
      toast = QUESTIONS[ui.q].titre + " envoyé!"; ui.vue = "liste"; window.scrollTo(0, 0); rendre(true);
    } else if (a === "envoyer-une") {
      await ecrire(code, `reponses/8/${session.b}`, { titre: valeur("u-titre"), sous: valeur("u-sous"), legende: valeur("u-legende"), article: valeur("u-article"), envoye: true, t: Date.now() });
      viderBrouillons(8, ["titre", "sous", "legende", "article"]);
      toast = "Votre Une est envoyée!"; ui.vue = "liste"; window.scrollTo(0, 0); rendre(true);
    } else if (a === "ouvrir-rep") {
      const id = el.dataset.id, q = etat.config.voteIndex || 0;
      ui.lus[q + ":" + id] = true;
      ui.ouvert = ui.ouvert === id ? null : id; rendre(true);
    } else if (a === "choisir") {
      ui.choix[etat.config.voteIndex || 0] = el.dataset.id; rendre(true);
    } else if (a === "choisir-cat") {
      ui.choixUne[el.dataset.cat] = el.dataset.id; rendre(true);
    } else if (a === "voter") {
      const q = etat.config.voteIndex || 0;
      await ecrire(code, `votes/${q}/${session.b}`, ui.choix[q]); ui.ouvert = null; window.scrollTo(0, 0);
    } else if (a === "voter-une") {
      await ecrire(code, `votes/8/${session.b}`, { ...ui.choixUne }); ui.ouvert = null; window.scrollTo(0, 0);
    }
  } catch (err) {
    console.error(err);
    alerter("Oups, l'envoi n'a pas fonctionné. Vérifiez votre connexion et réessayez.");
  }
});

function alerter(t) { const d = document.createElement("div"); d.className = "bandeau"; d.style.cssText = "position:fixed;left:12px;right:12px;bottom:16px;z-index:9;background:#E5484D;color:#fff"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function confirmer(t) { return window.confirm(t); }

// Quand la phase change, on revient à la liste
let phasePrec = null, votePrec = null;
function surveiller() {
  if (!etat || !etat.config) return;
  if (etat.config.phase !== phasePrec) { phasePrec = etat.config.phase; ui.vue = "liste"; ui.ouvert = null; }
  if (etat.config.voteIndex !== votePrec) { votePrec = etat.config.voteIndex; ui.ouvert = null; }
}

if (code) brancher(code); else rendre(true);
