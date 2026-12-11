// Qui est Alex? — module commun (Firebase, données du jeu, utilitaires)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, update, get, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDoEhiRVGu_bBmiQiZYr5m8yXMWfaTvrO4",
  authDomain: "qui-est-alex.firebaseapp.com",
  databaseURL: "https://qui-est-alex-default-rtdb.firebaseio.com",
  projectId: "qui-est-alex",
  storageBucket: "qui-est-alex.firebasestorage.app",
  messagingSenderId: "518215453439",
  appId: "1:518215453439:web:2e87acfa16b87aa37f9aca"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export const CODE_DEFAUT = "ALEX26";

export function refPartie(code, chemin) {
  return ref(db, "parties/" + code + (chemin ? "/" + chemin : ""));
}
export function ecouter(code, cb, surErreur) {
  return onValue(refPartie(code), (snap) => cb(snap.val() || {}), (err) => {
    console.error(err);
    const msg = String(err && (err.code || err.message) || err);
    const texte = /permission/i.test(msg)
      ? "Accès refusé par la base de données Firebase. Vérifiez les règles de la Realtime Database (onglet Règles)."
      : "Impossible de joindre la base de données : " + msg;
    if (surErreur) surErreur(texte); else afficherErreur(texte);
  });
}
export function afficherErreur(texte) {
  let d = document.getElementById("erreur-globale");
  if (!d) {
    d = document.createElement("div"); d.id = "erreur-globale";
    d.style.cssText = "position:fixed;left:12px;right:12px;top:12px;z-index:99;background:#E5484D;color:#fff;font:600 15px Inter,sans-serif;padding:12px 16px;border-radius:12px;text-align:center";
    document.body.appendChild(d);
  }
  d.textContent = texte;
}
export function ecrire(code, chemin, valeur) { return set(refPartie(code, chemin), valeur); }
export function maj(code, chemin, valeurs) { return update(refPartie(code, chemin), valeurs); }
export function lire(code, chemin) { return get(refPartie(code, chemin)).then((s) => s.val()); }
export function effacer(code, chemin) { return remove(refPartie(code, chemin)); }

// ---------- Données du jeu ----------
export const AFFICHES = [
  null,
  "Pourquoi Alex a choisi l’architecture",
  "Les études d’Alex",
  "Les débuts d’Alex",
  "Où travaille Alex?",
  "Une journée dans la vie d’Alex",
  "Avec qui travaille Alex?",
  "Avec quoi travaille Alex?",
  "Ce qu’Alex trouve difficile",
  "Ce qu’Alex aime de son métier"
];

const Q = [
  "Racontez le jour où Alex a décidé de s’inscrire à ses études.",
  "Racontez comment Alex a décroché son premier emploi.",
  "Racontez pourquoi Alex a quitté son premier emploi… ou pourquoi il est resté.",
  "Racontez la journée la plus étrange d’Alex au bureau.",
  "Racontez la réunion où tout a dérapé.",
  "Racontez le jour où la technologie a sauvé, ou ruiné, une collaboration.",
  "Racontez la nuit avant la plus grosse échéance de la carrière d’Alex.",
  "Racontez le moment où Alex a failli tout lâcher, et ce qui l’a fait rester."
];
const deux = (n) => String(n).padStart(2, "0");
export const QUESTIONS = Q.map((q, i) => ({
  i, a: i + 1, b: i + 2, une: false,
  titre: "Indice " + deux(i + 1) + " × " + deux(i + 2),
  question: q
})).concat([{ i: 8, une: true, titre: "La Une de 2036", question: "2036 : Alex fait la une du journal. Pourquoi?" }]);
export const NB_Q = QUESTIONS.length; // 9

export const OBJETS_DEFAUT = [
  "Un pigeon", "Une maquette en carton", "Un café renversé sur les plans", "Un raton laveur",
  "Un inspecteur municipal", "Une imprimante 11 × 17 en grève", "Une tempête de neige",
  "Un escalier qui ne mène nulle part"
];

export const BINOMES_DEFAUT = {
  b1: { impair: "Léandre", pair: "Aimy" },
  b2: { impair: "Wiktor", pair: "Yujin" },
  b3: { impair: "Meriem", pair: "Noémie" },
  b4: { impair: "Marium", pair: "Sophia" },
  b5: { impair: "Théodore", pair: "Mikayla" },
  b6: { impair: "Rachid", pair: "Sarah" },
  b7: { impair: "Laïla", pair: "Dyna" }
};

export const AVATARS = [
  { nom: "Architecte", couleur: "#FFC845", d: "M12 2v4M12 6L7 21M12 6l5 15M9 15h6" },
  { nom: "Technologue en architecture", couleur: "#FF8A65", d: "M4 20V4l16 16zM8 16v-4l4 4z" },
  { nom: "Ingénieur", couleur: "#5CE1E6", d: "M5 4h14M5 20h14M12 4v16" },
  { nom: "Entrepreneur général", couleur: "#A78BFA", d: "M3 18h18M5 18a7 7 0 0 1 14 0M12 7v4M9 8v3M15 8v3" },
  { nom: "Charpentier-menuisier", couleur: "#7BE495", d: "M12 3h8v5h-8zM16 8v13" },
  { nom: "Électricien", couleur: "#F472B6", d: "M13 2L4 14h8l-1 8 9-12h-8z" },
  { nom: "Plombier", couleur: "#F5F5F0", d: "M12 3s-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12z" },
  { nom: "Arpenteur-géomètre", couleur: "#60A5FA", d: "M9 3h6v5H9zM12 8v4M12 12l-6 9M12 12l6 9M12 12v9" }
];

export function avatarHtml(i, taille, extra) {
  const a = AVATARS[i];
  if (!a) return "";
  const t = taille || 40;
  return `<span class="avatar ${extra || ""}" style="width:${t}px;height:${t}px;background:${a.couleur}" title="${esc(a.nom)}">` +
    `<svg aria-hidden="true" width="${Math.round(t * 0.6)}" height="${Math.round(t * 0.6)}" viewBox="0 0 24 24" fill="none" stroke="#0E2A4F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${a.d}"></path></svg></span>`;
}

// ---------- Utilitaires ----------
export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function nomsBinome(b) {
  if (!b) return "";
  return [b.impair, b.pair].filter(Boolean).join(" & ");
}
// Qui apporte l'info d'une affiche : le groupe impair a étudié les affiches paires, et l'inverse.
export function porteur(b, affiche) {
  if (!b) return "";
  return affiche % 2 === 0 ? b.impair : b.pair;
}
export function idsBinomes(etat) {
  return Object.keys((etat.config && etat.config.binomes) || {}).sort((x, y) => parseInt(x.slice(1)) - parseInt(y.slice(1)));
}
function hachage(s) {
  let h = 2166136261;
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Ordre anonyme et stable des réponses envoyées pour une question
export function ordreReponses(code, etat, q) {
  const rep = (etat.reponses && etat.reponses[q]) || {};
  return Object.keys(rep).filter((id) => rep[id] && rep[id].envoye)
    .sort((x, y) => hachage(code + "|" + q + "|" + x) - hachage(code + "|" + q + "|" + y));
}
export const LETTRES = "ABCDEFGHIJKL";

export function calculerPoints(etat) {
  const pts = {};
  idsBinomes(etat).forEach((id) => (pts[id] = 0));
  const votes = etat.votes || {};
  for (let q = 0; q < NB_Q; q++) {
    const v = votes[q] || {};
    Object.keys(v).forEach((votant) => {
      if (q < 8) {
        const cible = v[votant];
        if (cible && cible !== votant && pts[cible] !== undefined) pts[cible] += 1;
      } else {
        ["drole", "realiste", "satisfaisante"].forEach((cat) => {
          const cible = v[votant] && v[votant][cat];
          if (cible && cible !== votant && pts[cible] !== undefined) pts[cible] += 2;
        });
      }
    });
  }
  return pts;
}
export const CATEGORIES = [
  { id: "drole", nom: "La plus drôle" },
  { id: "realiste", nom: "La plus réaliste" },
  { id: "satisfaisante", nom: "La plus satisfaisante" }
];

export function codeDepuisUrl() {
  const p = new URLSearchParams(location.search).get("p");
  return (p || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
export function adresseEleve(code) {
  const base = location.href.replace(/[^/]*(\?.*)?(#.*)?$/, "");
  return base + "?p=" + encodeURIComponent(code);
}
