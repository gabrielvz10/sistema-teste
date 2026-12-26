// TEST MODE storage: everything lives in this browser (IndexedDB). Tabs talk to each other by BroadcastChannel,
// so two tabs can be two different people. When the real database arrives only this folder (nuvem/) changes.
let abrindo = null;
const abrir = () => (abrindo = abrindo || new Promise((ok, erro) => {
  const r = indexedDB.open("sistema-teste", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("docs");
  r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
}));
// "a/b/c" -> key "a/b|c": the documents of a collection sit together, without what is stored below each of them
const chave = (cam) => { const i = cam.lastIndexOf("/"); return cam.slice(0, i) + "|" + cam.slice(i + 1); };
async function tx(modo, f) {
  const db = await abrir();
  return new Promise((ok, erro) => { const t = db.transaction("docs", modo), r = f(t.objectStore("docs")); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => erro(t.error); });
}
const canal = new BroadcastChannel("sistema-teste"), ouvintes = new Set();
canal.onmessage = (e) => ouvintes.forEach((f) => f(e.data));
const avisar = (cam) => { canal.postMessage(cam); ouvintes.forEach((f) => f(cam)); };

export const ler = (cam) => tx("readonly", (s) => s.get(chave(cam)));
export async function gravar(cam, dados) { await tx("readwrite", (s) => dados === null ? s.delete(chave(cam)) : s.put(dados, chave(cam))); avisar(cam); }
export async function listar(col) {
  const faixa = IDBKeyRange.bound(col + "|", col + "|\uffff"); let ks, vs;
  await tx("readonly", (s) => { const a = s.getAllKeys(faixa), b = s.getAll(faixa); a.onsuccess = () => (ks = a.result); b.onsuccess = () => (vs = b.result); });
  return ks.map((k, i) => ({ id: k.slice(col.length + 1), dados: vs[i] }));
}
// every document stored below a path, at any depth: [{ cam, dados }]
export async function varrer(cam) {
  const faixa = IDBKeyRange.bound(cam + "/", cam + "/\uffff"); let ks, vs;
  await tx("readonly", (s) => { const a = s.getAllKeys(faixa), b = s.getAll(faixa); a.onsuccess = () => (ks = a.result); b.onsuccess = () => (vs = b.result); });
  return ks.map((k, i) => ({ cam: k.replace("|", "/"), dados: vs[i] }));
}
export const aoMudar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export async function apagarTudo() { await tx("readwrite", (s) => s.clear()); avisar("*"); }
