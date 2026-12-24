// TEST MODE login: the person types name and e-mail in a window that stands in for Google's. Each tab keeps its own person.
const SESSAO = "sistema-pessoa", lerSessao = () => { try { return JSON.parse(sessionStorage.getItem(SESSAO)); } catch (e) { return null; } };
const uidDe = (email) => "u" + [...email].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36) + email.length;
const ouvintes = new Set(), canal = new EventTarget();
const auth = { get currentUser() { const p = lerSessao(); return p && { uid: uidDe(p.email), email: p.email, displayName: p.nome, getIdToken: async () => "" }; } };
export const getAuth = () => auth;
export class GoogleAuthProvider { setCustomParameters() {} }
export function onAuthStateChanged(a, f) { ouvintes.add(f); queueMicrotask(() => ouvintes.has(f) && f(auth.currentUser)); return () => ouvintes.delete(f); }
const mudou = () => ouvintes.forEach((f) => f(auth.currentUser));
export function entrarComo({ nome, email }) { sessionStorage.setItem(SESSAO, JSON.stringify({ nome: nome.trim(), email: email.trim().toLowerCase() })); mudou(); }
export async function signOut() { sessionStorage.removeItem(SESSAO); mudou(); }
export const signInWithPopup = async () => { (window.top || window).location.href = new URL("../app.html", import.meta.url).href; };
export const signInWithRedirect = signInWithPopup, getRedirectResult = async () => null;
