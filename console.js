// Qui est Alex? — console de l'enseignante
import {
  ecouter, ecrire, maj, effacer, QUESTIONS, NB_Q, OBJETS_DEFAUT, BINOMES_DEFAUT, AVATARS, CATEGORIES, LETTRES,
  CODE_DEFAUT, avatarHtml, esc, nomsBinome, idsBinomes, ordreReponses, calculerPoints, codeDepuisUrl, adresseEleve
} from "./commun.js";

const $ = (id) => document.getElementById(id);
let code = codeDepuisUrl() || localStorage.getItem("qa_console_code") || CODE_DEFAUT;
let etat = null, desabonner = null, editeursFaits = false, qLecture = 0;

function brancher(c) {
  code = c; localStorage.setItem("qa_console_code", c);
  history.replaceState(null, "", "?p=" + c);
  $("code").value = c;
  $("lien-ecran").href = "ecran.html?p=" + encodeURIComponent(c);
  $("adresse").innerHTML = `<a href="${esc(adresseEleve(c))}" target="_blank" rel="noopener" style="color:#1E4A80">${esc(adresseEleve(c))}</a>`;
  editeursFaits = false;
  delete $("message").dataset.fait;
  if (desabonner) desabonner();
  $("zone-creation").innerHTML = `<section class="bloc"><p style="margin:0;color:#4A5D78">Connexion à la base de données…</p></section>`;
  desabonner = ecouter(c, (d) => { etat = d; rendre(); });
}

$("form-code").addEventListener("submit", (e) => {
  e.preventDefault();
  const c = $("code").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c) brancher(c);
});

const PHASES = [
  { id: "accueil", nom: "Accueil" }, { id: "redaction", nom: "Rédaction" },
  { id: "vote", nom: "Votes" }, { id: "podium", nom: "Podium" }
];

function rendre() {
  if (!etat) return;
  const cfg = etat && etat.config;
  $("zone-creation").innerHTML = cfg ? "" : `<section class="bloc pile"><h2>La partie ${esc(code)} n'existe pas encore</h2>
    <p style="margin:0">Créez-la avec les 7 binômes et les objets surprises prévus. Vous pourrez les modifier ensuite.</p>
    <button class="btn" data-action="creer" style="align-self:flex-start">Créer la partie ${esc(code)}</button></section>`;
  if (!cfg) { ["phases", "suivi", "pilote", "message", "ed-objets", "points", "reponses", "ed-binomes"].forEach((id) => ($(id).innerHTML = "")); delete $("message").dataset.fait; editeursFaits = false; return; }
  const phase = cfg.phase || "accueil";
  const iPhase = PHASES.findIndex((p) => p.id === phase);
  $("phases").innerHTML = PHASES.map((p, i) => `<li class="${i < iPhase ? "fait" : i === iPhase ? "actuel" : ""}">${i + 1} · ${p.nom}</li>`).join("");
  rendrePilote(phase);
  rendreSuivi(phase);
  rendreMessage();
  rendreReponses();
  rendrePoints();
  if (!editeursFaits) { rendreEditeurs(); editeursFaits = true; }
}

function rendrePilote(phase) {
  const cfg = etat.config;
  const ids = idsBinomes(etat);
  let h = `<h2 style="color:var(--texte)">Piloter l'activité</h2>`;
  if (phase === "accueil") {
    const conn = ids.filter((id) => etat.equipes && etat.equipes[id]).length;
    h += `<p class="petit doux" style="margin:0 0 12px">${conn} binôme(s) sur ${ids.length} ont choisi leur équipe et leur avatar. Les binômes peuvent se connecter dès maintenant.</p>
      <button class="btn" data-action="phase" data-phase="redaction" style="width:100%">Lancer la rédaction</button>`;
  } else if (phase === "redaction") {
    h += `<p class="petit doux" style="margin:0 0 12px">Quand vous lancez le vote, la rédaction se ferme et l'écran projeté passe au vote de l'indice 01 × 02.</p>
      <div class="pile"><button class="btn" data-action="lancer-vote">Fermer la rédaction et lancer le vote</button>
      <button class="btn secondaire" data-action="msg-rapide" data-texte="Il reste 5 minutes!">Avertir : il reste 5 minutes</button>
      <button class="btn secondaire" data-action="phase" data-phase="accueil">← Revenir à l'accueil</button></div>`;
  } else if (phase === "vote") {
    const q = cfg.voteIndex || 0;
    const ordre = ordreReponses(code, etat, q);
    const votants = Object.keys((etat.votes || {})[q] || {}).length;
    h += `<div class="kicker">Vote ${q + 1} / ${NB_Q}</div><div class="sg" style="font-size:20px;font-weight:700;margin:4px 0">${esc(QUESTIONS[q].titre)}</div>
      <p class="petit doux" style="margin:0 0 6px">${ordre.length} réponse(s) à lire · <strong style="color:var(--vert)">${votants} / ${ids.length}</strong> binômes ont voté</p>
      <div class="barre verte" style="margin-bottom:12px"><div style="width:${ids.length ? Math.round(votants / ids.length * 100) : 0}%"></div></div>
      <div class="pile">${q < NB_Q - 1 ? `<button class="btn" data-action="vote-suivant">Passer au vote suivant →</button>` : `<button class="btn" data-action="phase" data-phase="podium">Afficher le podium</button>`}
      ${q > 0 ? `<button class="btn secondaire" data-action="vote-prec">← Vote précédent</button>` : `<button class="btn secondaire" data-action="phase" data-phase="redaction">← Rouvrir la rédaction</button>`}</div>`;
  } else {
    h += `<p class="petit doux" style="margin:0 0 12px">Le podium est affiché sur l'écran projeté.</p>
      <button class="btn secondaire" data-action="phase" data-phase="vote" style="width:100%">← Revenir aux votes</button>`;
  }
  $("pilote").innerHTML = h;
}

function rendreSuivi(phase) {
  const ids = idsBinomes(etat);
  const bins = etat.config.binomes;
  const q = etat.config.voteIndex || 0;
  const icone = (s) => `<span class="etat ${s}" title="${s === "ok" ? "Envoyé" : s === "cours" ? "En cours" : "Pas commencé"}">${s === "ok" ? "✓" : s === "cours" ? "…" : ""}</span>`;
  const total = ids.length * NB_Q;
  let envoyes = 0;
  const lignes = ids.map((id) => {
    const eq = (etat.equipes || {})[id];
    const cells = QUESTIONS.map((x) => {
      const r = ((etat.reponses || {})[x.i] || {})[id];
      const s = r && r.envoye ? "ok" : r ? "cours" : "vide";
      if (s === "ok") envoyes++;
      return `<td style="text-align:center">${icone(s)}</td>`;
    }).join("");
    const vote = phase === "vote" ? `<td style="text-align:center">${((etat.votes || {})[q] || {})[id] ? '<span class="etat ok">✓</span>' : '<span class="etat vide"></span>'}</td>` : "";
    return `<tr><td style="white-space:nowrap"><strong>${id.slice(1)}</strong> · ${esc(nomsBinome(bins[id]))}</td>
      <td style="white-space:nowrap">${eq ? `<span class="rangee" style="gap:8px">${avatarHtml(eq.avatar, 28)}${esc(eq.nom)}</span>` : '<span style="color:#8A99AE">Pas encore connecté</span>'}</td>${cells}${vote}</tr>`;
  }).join("");
  $("suivi").innerHTML = `<div class="rangee" style="flex-wrap:wrap;margin-bottom:10px"><h2 style="margin:0">Suivi des binômes</h2><span class="espace"></span>
    <span class="petit" style="color:#4A5D78">${envoyes} réponses envoyées sur ${total}</span></div>
    <div class="defile"><table><thead><tr><th>Binôme</th><th>Équipe (secrète)</th>${QUESTIONS.map((x) => `<th style="text-align:center">${x.une ? "Une" : x.titre.replace("Indice ", "").replace(" × ", "×")}</th>`).join("")}${phase === "vote" ? `<th style="text-align:center">A voté</th>` : ""}</tr></thead>
    <tbody>${lignes}</tbody></table></div>
    <div class="rangee petit" style="gap:16px;margin-top:10px;color:#4A5D78;flex-wrap:wrap"><span>${icone("ok")} Envoyé</span><span>${icone("cours")} En cours (infos remplies)</span><span>${icone("vide")} Pas commencé</span></div>`;
}

function rendreMessage() {
  const m = etat.config.message;
  const actif = m && m.texte && Date.now() - (m.t || 0) < 10 * 60 * 1000;
  if ($("message").dataset.fait && $("msg-actuel")) { $("msg-actuel").textContent = actif ? "Affiché : « " + m.texte + " »" : "Aucun message affiché."; return; }
  $("message").dataset.fait = "1";
  $("message").innerHTML = `<h2>Message aux binômes</h2>
    <p class="petit" style="margin:0 0 8px;color:#4A5D78">S'affiche en haut des cellulaires et sur l'écran projeté pendant 10 minutes.</p>
    <div class="champ"><input id="msg" maxlength="80" placeholder="Ex. : Il reste 10 minutes"></div>
    <div class="rangee" style="margin-top:8px"><button class="btn" data-action="msg-envoyer" style="min-height:44px">Afficher</button><button class="btn secondaire" data-action="msg-effacer" style="min-height:44px">Retirer</button></div>
    <p id="msg-actuel" class="petit" style="margin:8px 0 0;color:#4A5D78">${actif ? "Affiché : « " + esc(m.texte) + " »" : "Aucun message affiché."}</p>`;
}

function rendreReponses() {
  const det = $("det-reponses");
  if (!det.open && $("reponses").innerHTML) return;
  const reps = (etat.reponses || {})[qLecture] || {};
  const bins = etat.config.binomes;
  const ordre = ordreReponses(code, etat, qLecture);
  const x = QUESTIONS[qLecture];
  $("reponses").innerHTML = `<div class="rangee" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">${QUESTIONS.map((y) => `<button class="btn ${y.i === qLecture ? "" : "secondaire"}" style="min-height:36px;font-size:13px;padding:0 10px" data-action="lire-q" data-q="${y.i}">${y.une ? "Une" : y.titre.replace("Indice ", "")}</button>`).join("")}</div>
    <div class="petit" style="color:#4A5D78;margin-bottom:8px">${esc(x.question)} ${x.une ? "" : "· Objet : " + esc((etat.config.objets || [])[qLecture] || "")}</div>
    ${ordre.length ? ordre.map((id, k) => {
      const r = reps[id];
      const corps = x.une ? `<div style="font-family:'Old Standard TT',serif;font-weight:700;text-transform:uppercase">${esc(r.titre)}</div><div style="font-style:italic">${esc(r.sous || "")}</div><div>${esc(r.article || "")}</div><div class="petit" style="color:#4A5D78">Photo : ${esc(r.legende || "")}</div>`
        : `<div style="font-weight:700">${esc(r.titre)}</div><div>${esc(r.recit)}</div><div class="petit" style="color:#4A5D78">Infos : ${["a1", "a2", "b1", "b2"].map((kk) => esc((r.infos || {})[kk] || "")).join(" · ")}</div>`;
      return `<div style="border-top:1px solid #EDF1F6;padding:10px 0;display:flex;gap:12px"><span class="lettre" style="background:#0E2A4F">${LETTRES[k]}</span><div class="pile" style="gap:4px">
        <div class="petit" style="color:#4A5D78">Binôme ${id.slice(1)} · ${esc(nomsBinome(bins[id]))}</div>${corps}</div></div>`;
    }).join("") : `<p class="petit" style="color:#4A5D78">Aucune réponse envoyée pour l'instant.</p>`}`;
}

function rendrePoints() {
  const pts = calculerPoints(etat);
  const ids = idsBinomes(etat).sort((a, b) => pts[b] - pts[a]);
  $("points").innerHTML = `<table><tbody>${ids.map((id, k) => {
    const eq = (etat.equipes || {})[id];
    return `<tr><td>${k + 1}</td><td>${eq ? esc(eq.nom) : "Binôme " + id.slice(1)}</td><td style="text-align:right"><strong>${pts[id]}</strong> pts</td></tr>`;
  }).join("")}</tbody></table>`;
}

function rendreEditeurs() {
  const bins = etat.config.binomes || {};
  const ids = idsBinomes(etat);
  $("ed-binomes").innerHTML = `<p class="petit" style="margin:0 0 10px;color:#4A5D78">Pour un trio, écrivez deux noms dans la même case (ex. : « Yujin et Sarah »). Le groupe impair a étudié les affiches paires, et l'inverse.</p>
    <table><thead><tr><th>#</th><th>Groupe impair</th><th>Groupe pair</th><th></th></tr></thead><tbody id="lignes-bin">
    ${ids.map((id) => ligneBinome(id, bins[id])).join("")}</tbody></table>
    <div class="rangee" style="margin-top:12px"><button class="btn secondaire" data-action="ajout-binome" style="min-height:44px">+ Ajouter un binôme</button><span class="espace"></span>
    <button class="btn" data-action="sauver-binomes" style="min-height:44px">Enregistrer les binômes</button></div>`;
  const obj = etat.config.objets || OBJETS_DEFAUT;
  $("ed-objets").innerHTML = `<h2>Objets surprises</h2><p class="petit" style="margin:0 0 10px;color:#4A5D78">Le même objet pour tous les binômes. Il est dévoilé à l'étape 2 de chaque indice.</p>
    <div class="pile">${QUESTIONS.filter((x) => !x.une).map((x) => `<div class="champ"><label for="obj${x.i}" class="petit">${x.titre}</label><input id="obj${x.i}" value="${esc(obj[x.i] || "")}"></div>`).join("")}</div>
    <button class="btn" data-action="sauver-objets" style="min-height:44px;margin-top:12px;width:100%">Enregistrer les objets</button>`;
}
function ligneBinome(id, b) {
  return `<tr data-id="${id}"><td><strong>${id.slice(1)}</strong></td>
    <td><div class="champ"><input aria-label="Groupe impair, binôme ${id.slice(1)}" data-k="impair" value="${esc((b || {}).impair || "")}"></div></td>
    <td><div class="champ"><input aria-label="Groupe pair, binôme ${id.slice(1)}" data-k="pair" value="${esc((b || {}).pair || "")}"></div></td>
    <td><button class="btn secondaire" data-action="suppr-binome" style="min-height:36px;padding:0 10px" aria-label="Retirer le binôme ${id.slice(1)}">Retirer</button></td></tr>`;
}

document.body.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action;
  try {
    if (a === "creer") {
      await ecrire(code, "config", { phase: "accueil", voteIndex: 0, binomes: BINOMES_DEFAUT, objets: OBJETS_DEFAUT, creee: Date.now() });
    } else if (a === "phase") {
      await maj(code, "config", { phase: el.dataset.phase });
    } else if (a === "lancer-vote") {
      if (!confirm("Fermer la rédaction et lancer le vote? Les réponses non envoyées ne participeront pas au vote.")) return;
      await maj(code, "config", { phase: "vote", voteIndex: 0 });
    } else if (a === "vote-suivant") {
      await maj(code, "config", { voteIndex: Math.min((etat.config.voteIndex || 0) + 1, NB_Q - 1) });
    } else if (a === "vote-prec") {
      await maj(code, "config", { voteIndex: Math.max((etat.config.voteIndex || 0) - 1, 0) });
    } else if (a === "msg-rapide") {
      await maj(code, "config", { message: { texte: el.dataset.texte, t: Date.now() } });
    } else if (a === "msg-envoyer") {
      const t = $("msg").value.trim(); if (!t) return;
      await maj(code, "config", { message: { texte: t, t: Date.now() } }); $("msg").value = "";
    } else if (a === "msg-effacer") {
      await effacer(code, "config/message");
    } else if (a === "lire-q") {
      qLecture = parseInt(el.dataset.q, 10); $("reponses").innerHTML = ""; rendreReponses();
    } else if (a === "ajout-binome") {
      const tb = $("lignes-bin");
      const nums = [...tb.querySelectorAll("tr")].map((tr) => parseInt(tr.dataset.id.slice(1), 10));
      const n = (nums.length ? Math.max(...nums) : 0) + 1;
      tb.insertAdjacentHTML("beforeend", ligneBinome("b" + n, {}));
    } else if (a === "suppr-binome") {
      el.closest("tr").remove();
    } else if (a === "sauver-binomes") {
      const bins = {};
      $("lignes-bin").querySelectorAll("tr").forEach((tr) => {
        const impair = tr.querySelector('[data-k="impair"]').value.trim();
        const pair = tr.querySelector('[data-k="pair"]').value.trim();
        if (impair || pair) bins[tr.dataset.id] = { impair, pair };
      });
      if (!Object.keys(bins).length) { alert("Il faut au moins un binôme."); return; }
      await ecrire(code, "config/binomes", bins);
      editeursFaits = false; rendre(); alert("Binômes enregistrés.");
    } else if (a === "sauver-objets") {
      const obj = QUESTIONS.filter((x) => !x.une).map((x) => $("obj" + x.i).value.trim());
      await ecrire(code, "config/objets", obj); alert("Objets enregistrés.");
    }
  } catch (err) { console.error(err); alert("L'opération n'a pas fonctionné. Vérifiez la connexion."); }
});

$("det-reponses").addEventListener("toggle", () => { if (etat && etat.config) { $("reponses").innerHTML = ""; rendreReponses(); } });

$("reset").addEventListener("click", async () => {
  if (!confirm("Effacer les équipes, les réponses et les votes de la partie " + code + "?")) return;
  if (!confirm("Vraiment? Cette action est définitive.")) return;
  await Promise.all([effacer(code, "equipes"), effacer(code, "reponses"), effacer(code, "votes"), effacer(code, "config/message")]);
  await maj(code, "config", { phase: "accueil", voteIndex: 0 });
});

setInterval(() => { if (etat && etat.config) rendreMessage(); }, 30000);
brancher(code);
