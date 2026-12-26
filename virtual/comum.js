// Login, who is in the room now, and the short messages. Used by simples.html and by telao.js.
import { initializeApp } from "../nuvem/firebase-app.js";
import { getAuth, onAuthStateChanged } from "../nuvem/firebase-auth.js";
import { initializeFirestore, collection, doc, setDoc, onSnapshot } from "../nuvem/firebase-firestore.js";

const fbApp = initializeApp();
export const auth = getAuth(fbApp);
export const fs = initializeFirestore(fbApp, {});
const COL = "escritorio-virtual"; // one record per person: { nome, ativo }
const ONLINE_MS = 3 * 60 * 1000;

export const $ = (id) => document.getElementById(id);
export function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
let toastT; export function toast(m, ms = 2800) { const t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), ms); }
export const online = (d) => !!(d && d.ativo && Date.now() - d.ativo < ONLINE_MS);
export const estado = { usuario: null, eu: null, outros: new Map() };

document.body.insertAdjacentHTML("beforeend", '<div class="aviso" id="aviso" hidden></div><div class="toast" id="toast" role="status" hidden></div>');
function aviso(m) { $("aviso").textContent = m; $("aviso").hidden = false; }

async function salvarEu() {
  const { usuario, eu } = estado; if (!usuario || !eu) return;
  eu.ativo = Date.now();
  try { await setDoc(doc(fs, COL, usuario.uid), eu); } catch (e) { console.error(e); }
}
// The outer page stays open when only the menu changes, so it is the one that says goodbye; if the whole window closes
// before that, the others notice after ONLINE_MS.
function sair() {
  const { usuario, eu } = estado; if (!eu || !usuario) return;
  eu.ativo = 0; try { window.top.sistemaDespedida(COL + "/" + usuario.uid); } catch (e) {}
  setDoc(doc(fs, COL, usuario.uid), eu).catch(() => {});
}
window.addEventListener("pagehide", sair);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && estado.eu) salvarEu(); });

export function conectar() {
  let parar = null, batida = null;
  onAuthStateChanged(auth, (user) => {
    if (parar) { parar(); parar = null; } if (batida) clearInterval(batida);
    estado.usuario = user; estado.eu = null; estado.outros.clear();
    if (!user) { aviso("Entre no sistema para ver as audiências."); return; }
    $("aviso").hidden = true;
    parar = onSnapshot(collection(fs, COL), (s) => {
      estado.outros = new Map(s.docs.filter((d) => d.id !== user.uid).map((d) => [d.id, d.data()]));
      if (!estado.eu) { estado.eu = { nome: (user.displayName || user.email || "Eu").replace(/^dra?\.?\s+/i, "").split(/[ @]/)[0], ativo: Date.now() }; salvarEu(); }
    }, (e) => {
      aviso(e && e.code === "permission-denied" ? "As audiências são só para a equipe do escritório." : "Não consegui abrir as audiências. Verifique a internet.");
    });
    batida = setInterval(salvarEu, 45000);
  });
}
