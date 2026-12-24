// Same function names as the Firebase library, over the test storage. Short paths ("custodias") always mean
// "of the office of whoever is signed in", so no screen can point at another office by mistake.
import * as banco from "./banco.js";
import { conferir } from "./regras.js";
import { getAuth } from "./firebase-auth.js";

const GERAIS = ["escritorios", "acessos", "assinaturas", "codigos"];
const eu = () => getAuth().currentUser;
async function caminho(ref) {
  if (GERAIS.includes(ref.path.split("/")[0])) return ref.path;
  const u = eu(), a = u && await banco.ler("acessos/" + u.email);
  if (!a) throw Object.assign(new Error("sem escritório"), { code: "permission-denied" });
  return "escritorios/" + a.escritorio + "/" + ref.path;
}
const novoId = () => [...crypto.getRandomValues(new Uint8Array(20))].map((n) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[n % 56]).join("");
const partes = (base, segs) => [base && base.path, ...segs].filter(Boolean).join("/");
export const initializeFirestore = () => ({}), getFirestore = initializeFirestore, persistentLocalCache = () => null, persistentMultipleTabManager = () => null;
export const collection = (base, ...s) => ({ tipo: "col", path: partes(base, s) });
export function doc(base, ...s) { if (base.tipo === "col" && !s.length) s = [novoId()]; const path = partes(base, s); return { tipo: "doc", path, id: path.split("/").pop() }; }
export const where = (campo, op, valor) => ({ campo, op, valor }), limit = (n) => ({ limite: n });
export const query = (col, ...f) => ({ ...col, filtros: [...(col.filtros || []), ...f] });

const metadata = { fromCache: false, hasPendingWrites: false };
const foto = (id, d) => ({ id, exists: () => d !== undefined, data: () => (d === undefined ? undefined : structuredClone(d)), metadata });
export async function getDoc(ref) { const c = await caminho(ref), d = await banco.ler(c); await conferir("ler", c, eu(), null, d); return foto(ref.id, d); }
export async function getDocs(q) {
  const c = await caminho(q); await conferir("ler", c, eu()); const u = eu(); let l = await banco.listar(c);
  if (c === "acessos") { const m = await banco.ler("acessos/" + u.email); l = l.filter((x) => m && x.dados.escritorio === m.escritorio); }
  for (const f of q.filtros || []) l = f.limite ? l.slice(0, f.limite) : l.filter((x) => (f.op === "in" ? f.valor.includes(x.dados[f.campo]) : x.dados[f.campo] === f.valor));
  return { docs: l.map((x) => foto(x.id, x.dados)), size: l.length, empty: !l.length, metadata };
}
const limpo = (d) => JSON.parse(JSON.stringify(d));
async function escrever(ref, f, op = "gravar") { const c = await caminho(ref), antigo = await banco.ler(c), novo = f(antigo); await conferir(op, c, eu(), novo, antigo); await banco.gravar(c, novo); }
export const setDoc = (ref, d, o) => { d = limpo(d); return escrever(ref, (a) => (o && o.merge ? { ...a, ...d } : d)); };
export const updateDoc = (ref, d) => { d = limpo(d); return escrever(ref, (a) => { if (!a) throw Object.assign(new Error("não existe"), { code: "not-found" }); return { ...a, ...d }; }); };
export const deleteDoc = (ref) => escrever(ref, () => null, "apagar");
export function writeBatch() { const f = [], b = { set: (r, d, o) => (f.push(() => setDoc(r, d, o)), b), update: (r, d) => (f.push(() => updateDoc(r, d)), b), delete: (r) => (f.push(() => deleteDoc(r)), b), commit: async () => { for (const x of f) await x(); } }; return b; }
export function onSnapshot(ref, a, b, c) {
  const [f, erro] = typeof a === "function" ? [a, b] : [b, c]; let vivo = true, cam = null, vez = 0, soltar = () => {};
  const buscar = async () => {
    const n = ++vez;
    try { const s = await (ref.tipo === "doc" ? getDoc(ref) : getDocs(ref)); if (vivo && n === vez) f(s); }
    catch (e) { if (vivo) { parar(); if (erro) erro(e); else console.error(e); } }
  };
  const parar = () => { vivo = false; soltar(); };
  (async () => {
    try { cam = await caminho(ref); } catch (e) { if (vivo && erro) erro(e); return; } if (!vivo) return;
    soltar = banco.aoMudar((m) => { if (m === "*" || m === cam || (ref.tipo === "col" && m.slice(0, m.lastIndexOf("/")) === cam)) buscar(); }); buscar();
  })();
  return parar;
}
