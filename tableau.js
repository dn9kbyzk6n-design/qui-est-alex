// Qui est Alex? — écran projeté de la galerie (QR, progression, copie pour la BD)
import { ecouter, ecrire, maj, effacer, esc, codeDepuisUrl } from "./commun.js";
import { CODE_Q, ETUDIANTS, AFFICHES, FUTUR } from "./questionnaire-data.js";

const racine = document.getElementById("app");
const code = codeDepuisUrl() || CODE_Q;
const deux = (n) => String(n).padStart(2, "0");
let etat = null, message = "";

ecouter(code, (d) => { etat = d; rendre(); });

function g() { return (etat && etat.galerie) || {}; }
function adresse() {
  const base = location.href.replace(/[^/]*(\?.*)?(#.*)?$/, "");
  return base + "?p=" + encodeURIComponent(code);
}

function rendre() {
  if (!etat) return;
  const rep = g().rep || {};
  const futur = g().futur || {};
  const futurOuvert = !!(g().config && g().config.futurOuvert);
  const actifs = ETUDIANTS.filter((e) => rep[e.id]).length;
  const parAffiche = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ETUDIANTS.filter((e) => rep[e.id] && rep[e.id][n] && (rep[e.id][n].idees || rep[e.id][n].reponse)).length);
  const total = parAffiche.reduce((a, b) => a + b, 0);
  const attendu = ETUDIANTS.length * 8;
  const nbFutur = Object.keys(futur).length;
  const url = adresse();
  const qr = "https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=12&data=" + encodeURIComponent(url);
  racine.innerHTML = `
  <div class="rangee" style="gap:4vw;align-items:center;flex-grow:1">
    <div class="pile" style="gap:1.6vw;flex-grow:1">
      <div class="kick">PROFESSION TECHNOLOGUE · TP2B</div>
      <h1 style="font-size:6.5vw" class="sg">Qui est<br>Alex?</h1>
      ${futurOuvert ? `<ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.9vw;font-size:1.8vw">
        <li><span class="sg" style="color:var(--jaune);font-weight:700">Maintenant :</span> le futur d'Alex!</li>
        <li>Sur votre cellulaire, ouvrez « Le futur d'Alex » et notez 2 ou 3 idées.</li></ol>`
      : `<ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.9vw;font-size:1.8vw">
        <li><span class="sg" style="color:var(--jaune);font-weight:700">1.</span> Balayez le code QR</li>
        <li><span class="sg" style="color:var(--jaune);font-weight:700">2.</span> Choisissez votre équipe (un cellulaire par équipe)</li>
        <li><span class="sg" style="color:var(--jaune);font-weight:700">3.</span> À chaque affiche, questionnez l'équipe et notez les idées les plus pertinentes sur Alex</li></ol>`}
    </div>
    <div class="pile" style="align-items:center;gap:1vw;flex-shrink:0">
      <img src="${qr}" alt="Code QR vers ${esc(url)}" style="width:18vw;height:18vw;border-radius:1.2vw;background:#fff">
      <div style="font-size:1vw;color:var(--doux);max-width:24vw;text-align:center;word-break:break-all">${esc(url)}</div>
    </div>
  </div>
  <div class="participation pile" style="gap:1vw;padding:1.4vw 1.8vw;border-radius:1.2vw;background:var(--deep);border:1px solid rgba(255,255,255,.15)">
    <div class="rangee" style="justify-content:space-between;align-items:baseline">
      <div style="font-size:1.6vw;font-weight:600">${futurOuvert ? `Idées pour le futur : <span style="color:var(--vert)">${nbFutur} / ${ETUDIANTS.length}</span>` : `${actifs} équipe(s) sur ${ETUDIANTS.length} en route`}</div>
      <div class="sg" style="font-size:2.6vw;font-weight:700;color:var(--vert)">${total} / ${attendu} <span style="font-size:1.3vw;color:var(--texte)">fiches remplies</span></div>
    </div>
    <div class="barre verte" style="height:1.2vw;border-radius:.6vw"><div style="width:${Math.min(100, Math.round(total / attendu * 100))}%"></div></div>
    <div class="compteurs">${parAffiche.map((c, i) => `<div><div class="n">${c}</div><div class="l">Affiche ${deux(i + 1)}</div></div>`).join("")}</div>
  </div>
  <div class="commandes">
    <button class="btn" data-action="copier">Copier les réponses pour la BD</button>
    <button class="btn secondaire" data-action="futur">${futurOuvert ? "Fermer le futur d'Alex" : "Ouvrir le futur d'Alex"}</button>
    <button class="btn secondaire" data-action="copier-futur">Copier les idées du futur</button>
    <span class="espace"></span>
    <span class="petit" style="color:var(--vert);font-weight:600">${esc(message)}</span>
    <button class="btn lien" data-action="effacer" style="color:#FF9A9A">Effacer toutes les réponses</button>
    <textarea id="copie" readonly></textarea>
  </div>`;
}

function texteReponses() {
  const rep = g().rep || {};
  let t = "RÉPONSES DE LA CLASSE — Qui est Alex?\n(Chaque ligne = une équipe, anonyme.)\n\n";
  for (let n = 1; n <= 9; n++) {
    t += `=== AFFICHE ${deux(n)} — ${AFFICHES[n].theme} ===\nQuestion : ${AFFICHES[n].question}\n`;
    ETUDIANTS.forEach((e) => {
      const r = rep[e.id] && rep[e.id][n];
      const p = (s) => String(s || "").replace(/\s+/g, " ").trim();
      if (r && (r.idees || r.reponse)) t += `- ${r.pro ? "[" + p(r.pro) + "] " : ""}${p(r.idees)}${r.question ? ` (Question posée à l'équipe : ${p(r.question)} — Réponse : ${p(r.reponse)})` : ""}\n`;
    });
    t += "\n";
  }
  return t;
}
function texteFutur() {
  const f = g().futur || {};
  let t = `IDÉES DE LA CLASSE — ${FUTUR.question}\n\n`;
  Object.keys(f).forEach((k) => { if (f[k] && f[k].idees) t += "- " + f[k].idees.replace(/\s+/g, " ") + "\n"; });
  return t;
}
async function copier(texte, quoi) {
  try { await navigator.clipboard.writeText(texte); message = quoi + " copiées ✓"; rendre(); }
  catch (e) {
    rendre();
    const ta = document.getElementById("copie");
    ta.style.display = "block"; ta.value = texte; ta.focus(); ta.select();
    message = "Copie automatique bloquée : faites Cmd + C (ou Ctrl + C).";
    document.querySelector(".commandes .petit").textContent = message;
  }
  setTimeout(() => { message = ""; }, 4000);
}

racine.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action;
  try {
    if (a === "copier") await copier(texteReponses(), "Réponses");
    else if (a === "copier-futur") await copier(texteFutur(), "Idées");
    else if (a === "futur") await maj(code, "galerie/config", { futurOuvert: !(g().config && g().config.futurOuvert) });
    else if (a === "effacer") {
      if (!confirm("Effacer toutes les réponses du questionnaire et les idées du futur?")) return;
      if (!confirm("Vraiment? C'est définitif.")) return;
      await effacer(code, "galerie");
    }
  } catch (err) { console.error(err); alert("L'opération n'a pas fonctionné. Vérifiez la connexion."); }
});
