// Qui est Alex? — écran projeté
import {
  ecouter, QUESTIONS, NB_Q, AVATARS, CATEGORIES, LETTRES, CODE_DEFAUT,
  avatarHtml, esc, nomsBinome, idsBinomes, ordreReponses, calculerPoints, codeDepuisUrl, adresseEleve
} from "./commun.js";

const racine = document.getElementById("app");
const code = codeDepuisUrl() || localStorage.getItem("qa_console_code") || CODE_DEFAUT;
let etat = null, dernier = "";

ecouter(code, (d) => { etat = d; rendre(); });
setInterval(rendre, 20000); // fait disparaître les messages expirés

function rendre() {
  const h = vue();
  if (h === dernier) return;
  dernier = h; racine.innerHTML = h;
}

function bandeau() {
  const m = etat.config.message;
  if (!m || !m.texte || Date.now() - (m.t || 0) > 10 * 60 * 1000) return "";
  return `<div class="bandeau-ecran">${esc(m.texte)}</div>`;
}

function vue() {
  if (!etat) return `<p class="doux">Connexion…</p>`;
  if (!etat.config) return `<h1 class="sg" style="font-size:4vw">Partie ${esc(code)} introuvable</h1><p class="doux" style="font-size:1.6vw">Créez-la d'abord dans la console.</p>`;
  const phase = etat.config.phase || "accueil";
  if (phase === "vote") return bandeau() + ((etat.config.voteIndex || 0) === 8 ? vueVoteUne() : vueVote(etat.config.voteIndex || 0));
  if (phase === "podium") return vuePodium();
  return bandeau() + vueAccueil(phase);
}

function vueAccueil(phase) {
  const url = adresseEleve(code);
  const ids = idsBinomes(etat);
  const eqs = etat.equipes || {};
  const connectes = ids.filter((id) => eqs[id]);
  const qr = "https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=12&data=" + encodeURIComponent(url);
  let bas;
  if (phase === "redaction") {
    let env = 0; ids.forEach((id) => QUESTIONS.forEach((x) => { const r = ((etat.reponses || {})[x.i] || {})[id]; if (r && r.envoye) env++; }));
    const tot = ids.length * NB_Q;
    bas = `<div class="participation"><div class="rangee" style="justify-content:space-between"><div style="font-size:1.8vw;font-weight:600">Rédaction en cours : on reste assis, avec ses notes seulement</div>
      <div class="sg" style="font-size:2.6vw;font-weight:700;color:var(--vert)">${env} / ${tot}</div></div>
      <div class="barre verte"><div style="width:${tot ? Math.round(env / tot * 100) : 0}%"></div></div></div>`;
  } else {
    bas = `<div class="pile" style="gap:1vw"><div style="font-size:1.7vw;font-weight:600">${connectes.length} équipe(s) sur ${ids.length} en jeu</div>
      <div style="display:grid;grid-template-columns:repeat(${Math.max(ids.length, 1)},minmax(0,1fr));gap:1.2vw">${ids.map((id) => {
        const eq = eqs[id];
        return eq ? `<div class="carte" style="display:flex;flex-direction:column;align-items:center;gap:.8vw;padding:1.2vw .4vw">${avatarHtml(eq.avatar, Math.round(innerWidth * 0.055))}<div style="font-size:1.1vw;font-weight:600;text-align:center">${esc(AVATARS[eq.avatar].nom)}</div></div>`
          : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8vw;padding:1.2vw .4vw;border-radius:14px;border:2px dashed rgba(255,255,255,.25);color:var(--doux);font-size:1.1vw">En attente…</div>`;
      }).join("")}</div></div>`;
  }
  return `<div class="rangee" style="gap:5vw;align-items:center;flex-grow:1">
    <div class="pile" style="gap:2vw;flex-grow:1">
      <div class="kick">PROFESSION TECHNOLOGUE · TP2B</div>
      <h1 style="font-size:7.5vw">Qui est<br>Alex?</h1>
      <ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1vw;font-size:1.9vw">
        <li><span class="sg" style="color:var(--jaune);font-weight:700">1.</span> Un cellulaire par binôme : balayez le code QR</li>
        <li><span class="sg" style="color:var(--jaune);font-weight:700">2.</span> Choisissez votre binôme</li>
        <li><span class="sg" style="color:var(--jaune);font-weight:700">3.</span> Donnez un nom à votre équipe et choisissez un avatar</li>
      </ol>
    </div>
    <div class="pile" style="align-items:center;gap:1.2vw;flex-shrink:0">
      <img src="${qr}" alt="Code QR vers ${esc(url)}" style="width:19vw;height:19vw;border-radius:1.2vw;background:#fff">
      <div style="font-size:1.1vw;color:var(--doux);max-width:24vw;text-align:center;word-break:break-all">${esc(url)}</div>
      <div style="font-size:1.4vw;color:var(--doux)">Code de la partie</div>
      <div class="sg" style="font-size:5vw;font-weight:700;letter-spacing:.1em;color:var(--jaune);line-height:1">${esc(code)}</div>
    </div></div>${bas}`;
}

function participation(q, texte) {
  const ids = idsBinomes(etat);
  const v = (etat.votes || {})[q] || {};
  const n = ids.filter((id) => v[id]).length;
  const pc = ids.length ? Math.round(n / ids.length * 100) : 0;
  const eqs = etat.equipes || {};
  return `<div class="participation">
    <div class="rangee" style="justify-content:space-between;align-items:baseline"><div style="font-size:1.7vw;font-weight:600">${texte}</div>
    <div class="sg" style="font-size:3.4vw;font-weight:700;color:var(--vert);line-height:1">${pc} % <span style="font-size:1.6vw;color:var(--texte)">des binômes ont voté</span></div></div>
    <div class="barre verte"><div style="width:${pc}%"></div></div>
    <div class="rangee" style="gap:.9vw">${ids.map((id) => eqs[id] ? avatarHtml(eqs[id].avatar, Math.round(innerWidth * 0.033), v[id] ? "" : "eteint") : "").join("")}
    <span style="margin-left:1vw;font-size:1.3vw;color:var(--doux)">Les résultats seront dévoilés au podium.</span></div></div>`;
}

function vueVote(q) {
  const x = QUESTIONS[q];
  const ordre = ordreReponses(code, etat, q);
  const reps = (etat.reponses || {})[q] || {};
  return `<div class="rangee" style="align-items:flex-end;gap:3vw">
    <div class="pile" style="gap:.7vw;flex-grow:1"><div class="kick">VOTE ${q + 1} / ${NB_Q} · ${esc(x.titre.toUpperCase())}</div>
    <h1 style="font-size:3.1vw">${esc(x.question)}</h1></div>
    <div class="objet" style="flex-shrink:0;padding:1vw 1.5vw;border-radius:1vw"><div><div class="kicker" style="color:var(--navy);font-size:.9vw">Objet surprise</div><div class="nom" style="font-size:1.9vw">${esc((etat.config.objets || [])[q] || "")}</div></div></div></div>
    <div class="titres">${ordre.map((id, k) => `<div class="t"><span class="l">${LETTRES[k]}</span><span class="x">${esc(reps[id].titre)}</span></div>`).join("") || `<p class="doux" style="font-size:1.6vw">Aucune réponse envoyée.</p>`}</div>
    <div class="espace"></div>${participation(q, "Lisez sur votre cellulaire, puis votez")}`;
}

function vueVoteUne() {
  const ordre = ordreReponses(code, etat, 8);
  const reps = (etat.reponses || {})[8] || {};
  return `<div class="rangee" style="align-items:flex-end;gap:2vw;flex-wrap:wrap">
    <div class="pile" style="gap:.6vw;flex-grow:1"><div class="kick">VOTE ${NB_Q} / ${NB_Q} · LA REVUE DE PRESSE</div><h1 style="font-size:3vw">2036 : Alex fait la une. Pourquoi?</h1></div>
    <div class="rangee" style="gap:.7vw">${CATEGORIES.map((c) => `<span class="chip">${c.nom}</span>`).join("")}</div></div>
    <div class="unes">${ordre.map((id, k) => {
      const r = reps[id];
      return `<article class="une"><span class="l">${LETTRES[k]}</span><div class="nj">Le Quotidien du Bâtiment</div>
        <div style="display:flex;justify-content:space-between;font-family:'Old Standard TT',serif;font-size:.65vw;border-bottom:2px solid var(--encre);padding-bottom:.15vw"><span>MONTRÉAL</span><span>2 DÉCEMBRE 2036</span><span>2,50 $</span></div>
        <div class="gt">${esc(r.titre)}</div>${r.sous ? `<div class="st">${esc(r.sous)}</div>` : ""}
        <div aria-hidden="true" style="height:2.6vw;margin-top:.3vw;background-image:repeating-linear-gradient(180deg,#9C9487 0 2px,transparent 2px 8px)"></div></article>`;
    }).join("")}</div>
    <div class="espace"></div>${participation(8, "Lisez les articles sur votre cellulaire, puis votez dans les 3 catégories")}`;
}

function vuePodium() {
  const pts = calculerPoints(etat);
  const ids = idsBinomes(etat).sort((a, b) => pts[b] - pts[a] || parseInt(a.slice(1)) - parseInt(b.slice(1)));
  const top = ids.slice(0, 3);
  const ordreAff = [1, 0, 2].filter((k) => top[k]);
  const hauteurs = { 0: 30, 1: 22, 2: 16 }, tailles = { 0: 0.1, 1: 0.08, 2: 0.07 }, couleurs = { 0: "#FFC845", 1: "#D9E2EE", 2: "#E8A87C" };
  const eqs = etat.equipes || {};
  return `<div class="pile" style="gap:.6vw"><div class="kick">QUI EST ALEX? · RÉSULTATS</div><h1 class="sg" style="font-size:4.2vw">Les meilleurs enquêteurs</h1></div>
    <div class="podium">${ordreAff.map((k) => {
      const id = top[k], eq = eqs[id] || {};
      return `<div class="col" style="animation-delay:${(2 - k) * 0.6}s">
        ${eq.avatar != null ? avatarHtml(eq.avatar, Math.round(innerWidth * tailles[k])) : ""}
        <div class="pile" style="align-items:center;gap:.3vw;text-align:center">
          <div class="sg" style="font-size:2vw;font-weight:700;line-height:1.1">${esc(eq.nom || "Binôme " + id.slice(1))}</div>
          <div style="font-size:1.2vw;color:var(--doux)">${eq.avatar != null ? esc(AVATARS[eq.avatar].nom) : ""}</div>
          <div style="font-size:1.3vw;font-weight:600">${esc(nomsBinome(etat.config.binomes[id]))}</div></div>
        <div class="socle" style="height:${hauteurs[k]}vh;background:${couleurs[k]}"><span class="sg" style="font-size:4vw;font-weight:700">${k + 1}</span><span style="font-size:1.5vw;font-weight:700">${pts[id]} pts</span></div>
      </div>`;
    }).join("")}</div>`;
}
