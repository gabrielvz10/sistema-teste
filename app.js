// The main page: login, signing up, the menu, and everything the office's owner controls (team, settings, plan).
import { AREAS } from "./custodias/casos.js";
import { getAuth, onAuthStateChanged, signOut, entrarComo } from "./nuvem/firebase-auth.js";
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot } from "./nuvem/firebase-firestore.js";
import { nivel, ehAdmin } from "./nuvem/regras.js";
import { situacao, diferenca, quando, somaDias, DIAS_TESTE, PLANOS, qualPlano, planoDe, SUPORTE, dataBr, hoje, zap, foneOk, foneBr } from "./nuvem/plano.js";
import * as servidor from "./nuvem/servidor.js";
import * as banco from "./nuvem/banco.js";
import { criarAvisos, SINO } from "./avisos.js";
import { criarDados } from "./dados.js";

const $ = (id) => document.getElementById(id), auth = getAuth(), fs = {};
const real = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function el(tag, o, ...filhos) { // el("p.dica", { onclick }, "text", otherElement)
  const [t, ...cls] = tag.split("."), e = document.createElement(t); if (cls.length) e.className = cls.join(" ");
  if (o != null && (typeof o !== "object" || o instanceof Node || Array.isArray(o))) { filhos.unshift(o); o = null; }
  for (const [k, v] of Object.entries(o || {})) if (k in e && k !== "list" && k !== "form") e[k] = v; else e.setAttribute(k, v);
  e.append(...filhos.flat().filter((f) => f != null && f !== false)); if (t === "button" && !(o && o.type)) e.type = "button"; return e;
}
const svg = (d) => { const s = document.createElement("span"); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; return s.firstChild; };
let tT; function recado(m, ms = 3500) { $("toast").textContent = m; $("toast").hidden = false; clearTimeout(tT); tT = setTimeout(() => ($("toast").hidden = true), ms); }
async function copiar(t, ok) { try { await navigator.clipboard.writeText(t); recado(ok); } catch (e) { recado("O navegador não deixou copiar. Selecione o texto e copie."); } }
let seq = 0; function campo(rotulo, entrada, dica) { entrada.id = entrada.id || "c" + ++seq; return el("div.campo", el("label", { htmlFor: entrada.id }, rotulo), entrada, dica && el("span.dica", dica)); }
const erroBox = () => el("p.erro", { hidden: true, role: "alert" }); const mostrarErro = (b, m, foco) => { b.textContent = m; b.hidden = !m; if (foco) foco.focus(); };
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); const inicial = (n) => (n || "?").replace(/^dra?\.?\s+/i, "")[0].toUpperCase();
const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const seletorUf = (v) => { const s = el("select", el("option", { value: "" }, "UF"), UFS.map((u) => el("option", u))); s.value = v || ""; return s; };

// ---------- the tools ----------
const VER = ["Não acessa", "Só vê", "Vê e mexe"], USA = ["Não acessa", null, "Usa"];
const TOOLS = [
  ["virtual", "Audiências", '<circle cx="8" cy="7" r="2.6"/><circle cx="16.5" cy="8.5" r="2.2"/><path d="M3.5 19v-1.2A3.8 3.8 0 0 1 7.3 14h1.4a3.8 3.8 0 0 1 3.8 3.8V19M13 19v-.8a3.2 3.2 0 0 1 3.2-3.2h.6a3.2 3.2 0 0 1 3.2 3.2v.8"/>', ["Não acessa", "Assiste", "Transmite"], "Audiências"],
  ["agenda", "Agenda", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>', VER],
  ["custodias", "Casos", '<path d="M12 3v18M5 21h14M7 7h10M7 7l-3 7a3 3 0 0 0 6 0L7 7zm10 0-3 7a3 3 0 0 0 6 0l-3-7z"/>', VER],
  ["prazos", "Prazos", '<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9 2.500h6"/>', VER],
  ["cobrancas", "Cobranças", '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>', VER],
  ["raiox", "Raio-X do crime", '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>', USA],
  ["documentos", "Gerador de contratos", '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', ["Não acessa", null, "Usa", "Usa e cria modelos"]],
  ["pix", "Gerar Pix", '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>', USA],
  ["pdf", "Gerar PDF", '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>', USA],
].map(([id, nome, d, niveis]) => ({ id, nome, d, niveis }));
const PAGINAS = [
  ["avisos", "Avisos", SINO], ["comeco", "Primeiros passos", '<path d="M4 12l5 5L20 6"/>'], ["equipe", "Equipe", '<circle cx="9" cy="8" r="3.2"/><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M17 8v6M20 11h-6"/>'],
  ["ajustes", "Ajustes", '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'], ["assinatura", "Assinatura", '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M14 15h3"/>'],
  ["suporte", "Suporte", '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19a4 4 0 0 1-4 3h-2"/>'],
  ["dados", "Meus dados", '<circle cx="12" cy="8" r="3.6"/><path d="M5 20v-.6A5.4 5.4 0 0 1 10.400 14h3.200A5.400 5.400 0 0 1 19 19.400v.6"/>'],
].map(([id, nome, d]) => ({ id, nome, d }));
const FUNCOES = [
  ["advogado", "Advogado(a)", { virtual: 2, agenda: 2, custodias: 2, prazos: 2, cobrancas: 2, raiox: 2, documentos: 2, pix: 2, pdf: 2 }],
  ["assistente", "Assistente", { virtual: 1, agenda: 2, custodias: 2, prazos: 2, cobrancas: 2, raiox: 0, documentos: 2, pix: 2, pdf: 2 }],
  ["estagio", "Estagiário(a)", { virtual: 1, agenda: 1, custodias: 1, prazos: 1, cobrancas: 0, raiox: 2, documentos: 2, pix: 0, pdf: 2 }],
];

// ---------- who is here ----------
const avisos = criarAvisos({ el, svg, dialogo: (m) => dialogo(m), cabeca: (...a) => cabeca(...a), campo, recado, estado: () => ({ eu, esc, equipe }) });
const dados = criarDados({ el, cabeca: (...a) => cabeca(...a), campo, dialogo: (m) => dialogo(m), recado, falhou: (e) => falhou(e), abrir: (id) => abrir(id), estado: () => ({ eu, esc, ass, equipe }),
  sair: async (apagar) => { saindo = true; try { await apagar(); aberto = chave = ""; history.replaceState(null, "", location.pathname); await signOut(auth); } finally { saindo = false; } } }); // leaves by itself once the account is gone
let saindo = false, eu = null, esc = null, ass = null, equipe = [], prazos = [], soltarPrazos = null, aberto = "", parar = [];
const soltar = () => { parar.forEach((f) => f()); parar = []; if (soltarPrazos) soltarPrazos(); soltarPrazos = null; prazos = []; avisos.soltar(); };
const falhou = (e) => { console.error(e); recado(e && e.code === "permission-denied" ? "Você não tem permissão para mudar isso." : "Não consegui salvar. Tente de novo."); };
onAuthStateChanged(auth, (u) => {
  soltar(); eu = esc = ass = null; equipe = [];
  if (!u) { if (window.escritorioTransmissao) window.escritorioTransmissao.parar(); telaEntrar(); return; }
  parar.push(onSnapshot(doc(fs, "acessos", u.email), async (s) => {
    if (saindo) return; if (!s.exists()) { const saiu = !!eu; eu = esc = ass = null; if (saiu) { soltar(); location.reload(); return; } telaContratar(); return; }
    const novo = s.data(), primeira = !eu; eu = novo;
    if (primeira) {
      updateDoc(doc(fs, "acessos", u.email), { entrou: new Date().toISOString(), nome: novo.nome || u.displayName, uid: u.uid }).catch(console.error);
      await servidor.rodarCobrancas();
      if (!eu) return; // left the account meanwhile
      parar.push(onSnapshot(doc(fs, "escritorios", eu.escritorio), (x) => { esc = { id: x.id, ...x.data() }; pronto(); }, falhou),
        onSnapshot(doc(fs, "assinaturas", eu.escritorio), (x) => { ass = x.data(); pronto(); }, falhou),
        onSnapshot(collection(fs, "acessos"), (x) => { equipe = x.docs.map((d) => d.data()).sort((a, b) => (b.papel === "dono") - (a.papel === "dono") || a.nome.localeCompare(b.nome)); pronto(); }, falhou));
    } else pronto();
  }, falhou));
});

let chave = "";
function pronto() {
  if (saindo || !eu || !esc || !ass || !equipe.length) return;
  window.sistemaEscritorio = { id: esc.id, nome: esc.nome };
  sessionStorage.setItem("sistema-acesso", JSON.stringify({ nome: eu.nome, papel: eu.papel, pode: eu.pode, escritorio: esc, equipe: equipe.map((p) => p.nome.replace(/^dra?\.?\s+/i, "").split(" ")[0]).filter((n, i, l) => l.indexOf(n) === i) }));
  $("porta").hidden = true; $("app").hidden = false;
  const s = situacao(ass); olharPrazos(s); menu(s); faixa(s);
  const nova = JSON.stringify([eu.papel, eu.pode, s.liberado]), mudou = chave && nova !== chave; chave = nova;
  if (!aberto) abrir(location.hash.slice(1) || ((ehAdmin(eu) && !esc.comecou) ? "comeco" : "")); else if (mudou) { if (!PAGINAS.some((p) => p.id === aberto)) $("quadro").src = "about:blank"; abrir(aberto, true); }
  else if (aberto === "avisos") avisos.atualizar();
  else if (aberto === "ajustes") atualizarAjustes(); // never redrawn whole: it would throw away what is being typed
  else if (PAGINAS.some((p) => p.id === aberto) && !document.activeElement.closest("#pagina form") && !document.querySelector("dialog[open]")) desenhar();
}
// Deadlines that are late or end today: counted on the menu and said on top of the other screens.
function olharPrazos(s) {
  const pode = s.liberado && nivel(eu, "prazos") > 0; if (pode === !!soltarPrazos) return;
  if (!pode) { soltarPrazos(); soltarPrazos = null; prazos = []; return; }
  soltarPrazos = onSnapshot(collection(fs, "prazos"), (x) => { prazos = x.docs.map((d) => d.data()).filter((p) => p.dia && !p.cumprido); if (eu && ass) { menu(situacao(ass)); faixa(situacao(ass)); } }, console.error);
}
const urgentes = () => [prazos.filter((p) => p.dia < hoje()).length, prazos.filter((p) => p.dia === hoje()).length];
const podeAbrir = (id) => TOOLS.some((t) => t.id === id) ? nivel(eu, id) > 0 : id === "suporte" || id === "dados" ? true : id === "avisos" ? ["prazos", "custodias", "cobrancas"].some((f) => nivel(eu, f) > 0) : id === "assinatura" ? eu.papel === "dono" : PAGINAS.some((p) => p.id === id) && ehAdmin(eu);
function menu(s) {
  const m = $("marca"); m.replaceChildren(esc.logo ? el("img", { src: esc.logo, alt: esc.nome }) : el("b", esc.nome));
  const urg = urgentes().reduce((a, b) => a + b, 0), botao = (x) => el("button.item", { onclick: () => abrir(x.id), "data-app": x.id }, svg(x.d), el("span", x.nome), x.id === "prazos" && urg > 0 && el("i.conta", { ariaLabel: urg + (urg === 1 ? " prazo urgente" : " prazos urgentes") }, String(urg)));
  const fs1 = s.liberado ? [...TOOLS, PAGINAS.find((p) => p.id === "avisos")].filter((t) => podeAbrir(t.id)).map(botao) : [], as = PAGINAS.filter((p) => podeAbrir(p.id) && p.id !== "suporte" && p.id !== "dados" && p.id !== "avisos" && (s.liberado || p.id === "assinatura") && !(p.id === "comeco" && esc.comecou)).map(botao);
  [...fs1, ...as].slice(0, 5).forEach((b) => b.classList.add("na-barra"));
  $("menu-ferramentas").replaceChildren(...(fs1.length ? [el("div.lbl", "Escritório"), ...fs1] : [])); $("menu-admin").replaceChildren(...(as.length ? [el("div.lbl", "Administração"), ...as] : []), el("div.lbl", "Ajuda"), ...PAGINAS.filter((p) => p.id === "suporte" || p.id === "dados").map(botao));
  $("nome-user").textContent = eu.nome; $("email-user").textContent = eu.email; $("av").textContent = inicial(eu.nome); marcar();
}
const produto = () => { const p = el("p.produto"); p.innerHTML = '<svg class="logo" viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M71 12H19Q7 12 7 24V60Q7 72 19 72H77Q89 72 89 60V29M34 86H62" stroke-width="7"/><path d="M48 24V59M39 59H57M29 30H67M29 30 21 46H37ZM67 30 59 46H75Z" stroke-width="4.5"/><path d="M21 46a8 8 0 0 0 16 0ZM59 46a8 8 0 0 0 16 0Z" fill="currentColor" stroke="none"/><circle cx="86" cy="14" r="8.5" fill="#ff4b4b" stroke="none"/></svg><span>TogaLive</span>'; return p; };
const marcar = () => document.querySelectorAll(".item[data-app]").forEach((b) => b.setAttribute("aria-current", b.dataset.app === aberto ? "page" : "false"));
function faixa(s) {
  const f = $("faixa"), dono = eu.papel === "dono"; let t = "", b = null, vai = "assinatura";
  if (ass.apagarEm) { t = "O escritório será apagado em " + dataBr(ass.apagarEm) + "."; b = aberto !== "dados" && "Ver ou desistir"; vai = "dados"; } else
  if (s.id === "atrasada" && ehAdmin(eu)) { t = "O pagamento não caiu. Se não for resolvido, o escritório fecha em " + dataBr(s.bloqueiaEm) + "."; b = "Resolver pagamento"; }
  else if (s.venceHoje && ass.forma === "pix" && dono && !ass.cancelada) { t = "A mensalidade vence hoje."; b = "Pagar com Pix"; }
  const [at, hj] = urgentes(), n = (q, um, varios) => q + " " + (q === 1 ? um : varios), px = !t && aberto !== "prazos" && at + hj > 0;
  if (px) t = [at && n(at, "prazo atrasado", "prazos atrasados"), hj && (at ? n(hj, "vence hoje", "vencem hoje") : n(hj, "prazo vence hoje", "prazos vencem hoje"))].filter(Boolean).join(" e ") + ".";
  f.hidden = !t; $("app").classList.toggle("avisado", !!t); f.replaceChildren(t, px ? el("button", { onclick: () => abrir("prazos") }, "Ver prazos") : b && dono ? el("button", { onclick: () => abrir(vai) }, b) : "");
}
function abrir(id, forcar) {
  menuAberto(false); const s = situacao(ass);
  if (!s.liberado && id !== "suporte" && id !== "dados") id = eu.papel === "dono" ? "assinatura" : "bloqueado"; else if (!podeAbrir(id)) id = (TOOLS.find((t) => podeAbrir(t.id)) || { id: "nada" }).id;
  if (id === aberto && !forcar) return; aberto = id; marcar(); faixa(s); history.replaceState(null, "", "#" + id);
  const tool = TOOLS.some((t) => t.id === id), alvo = id === "virtual" ? "virtual/simples.html" : id + "/index.html";
  $("quadro").hidden = !tool; $("pagina").hidden = tool; $("palco").scrollTop = 0;
  if (tool) { if (!$("quadro").src.endsWith("/" + alvo)) $("quadro").src = alvo; $("pagina").replaceChildren(); } else { $("quadro").src = "about:blank"; desenhar(); }
}
addEventListener("hashchange", () => eu && esc && abrir(location.hash.slice(1)));
function desenhar() { const p = { comeco: pgComeco, avisos: avisos.pagina, equipe: pgEquipe, ajustes: pgAjustes, assinatura: pgAssinatura, bloqueado: pgBloqueado, nada: pgNada, suporte: pgSuporte, dados: dados.pagina }[aberto]; const y = $("palco").scrollTop; $("pagina").replaceChildren(el("div.pagina", ...p())); $("palco").scrollTop = y; }
function menuAberto(v) { $("side").classList.toggle("aberto", v); $("mais").setAttribute("aria-expanded", v); $("mais").replaceChildren(svg(v ? '<path d="M6 6l12 12M18 6L6 18"/>' : '<path d="M4 7h16M4 12h16M4 17h16"/>'), el("span", v ? "Fechar" : "Mais")); }
$("mais").addEventListener("click", () => menuAberto(!$("side").classList.contains("aberto"))); menuAberto(false);
document.addEventListener("click", (e) => { if ($("side").classList.contains("aberto") && !e.target.closest("#side")) menuAberto(false); });

// ---------- light and dark ----------
function tema(t) { document.documentElement.setAttribute("data-tema", t); try { localStorage.setItem("st-escritorio-tema", t); $("quadro").contentDocument.documentElement.setAttribute("data-tema", t); } catch (e) {} $("btn-tema").textContent = t === "escuro" ? "Tela clara" : "Tela escura"; }
$("btn-tema").addEventListener("click", () => tema(document.documentElement.getAttribute("data-tema") === "escuro" ? "claro" : "escuro")); tema(document.documentElement.getAttribute("data-tema"));
$("btn-sair").addEventListener("click", async () => { if (window.escritorioTransmissao) window.escritorioTransmissao.parar(); $("quadro").src = "about:blank"; aberto = chave = ""; history.replaceState(null, "", location.pathname); await signOut(auth); });

// ---------- entering ----------
const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const porta = (...x) => { $("app").hidden = true; $("porta").hidden = false; $("porta").replaceChildren(...x); };
const url = new URLSearchParams(location.search);
async function telaEntrar() {
  const como = url.get("como"); if (como) { url.delete("como"); history.replaceState(null, "", location.pathname + location.hash); const p = await banco.ler("acessos/" + como); if (p) { entrarComo({ nome: p.nome, email: p.email }); return; } }
  const novo = url.has("assinar"), g = el("button.google", { onclick: escolherConta }); g.innerHTML = G; g.append(novo ? "Criar conta com o Google" : "Entrar com o Google");
  porta(el("div.cartao", produto(), el("h1", novo ? "Crie a sua conta" : "Entre no seu escritório"),
    el("p.dica", novo ? "Use o seu e-mail do Google. É com ele que você vai entrar sempre." : "Use o e-mail que o escritório cadastrou."), g,
    novo ? el("p.dica", "Já tem conta? ", el("button.link", { onclick: () => { url.delete("assinar"); telaEntrar(); } }, "Entrar")) : el("p.dica", "Ainda não tem escritório aqui? ", el("button.link", { onclick: () => { url.set("assinar", "ilimitado"); telaEntrar(); } }, "Criar conta"))));
}
async function escolherConta() { // stands in for Google's window
  const contas = (await banco.listar("acessos")).map((x) => x.dados); const nome = el("input", { autocomplete: "name", placeholder: "Ex.: Ana Zumbalengo" }), email = el("input", { type: "email", autocomplete: "email", placeholder: "Ex.: ana@gmail.com" }), er = erroBox();
  const entrar = (p) => { d.close(); entrarComo(p); };
  const d = dialogo(el("form", { noValidate: true, onsubmit: (e) => { e.preventDefault(); if (!nome.value.trim()) return mostrarErro(er, "Escreva o seu nome.", nome); if (!emailOk(email.value.trim())) return mostrarErro(er, "Escreva um e-mail completo. Exemplo: ana@gmail.com", email); entrar({ nome: nome.value, email: email.value }); } },
    el("h2", "Janela do Google (teste)"), el("p.dica", "No sistema pronto, aqui aparece a janela de verdade do Google. No teste, invente um nome e um e-mail."),
    contas.length ? el("div.contas", contas.map((c) => el("button.conta", { onclick: () => entrar(c) }, el("span.av", inicial(c.nome)), el("span", el("b", c.nome), el("small", c.email))))) : null,
    campo("Nome", nome), campo("E-mail", email), er, el("div.acoes", el("button.prim", { type: "submit" }, "Continuar"), el("button", { onclick: () => d.close() }, "Cancelar"))));
  if (contas.length) d.focus();
}
function dialogo(miolo) { const d = el("dialog", { tabIndex: -1 }, miolo); d.addEventListener("close", () => { d.remove(); if (eu && PAGINAS.some((p) => p.id === aberto) && aberto !== "ajustes" && aberto !== "avisos") desenhar(); }); document.body.append(d); d.showModal(); return d; }

// ---------- signing up ----------
function telaContratar() {
  const u = auth.currentUser;
  if (!url.has("assinar")) {
    porta(el("div.cartao", produto(), el("h1", "Este e-mail ainda não está em nenhum escritório"), el("p.dica", u.email),
      el("p", "Se você trabalha em um escritório que já usa o sistema, peça para quem administra adicionar este e-mail. Assim que adicionarem, esta tela abre sozinha."),
      el("div.acoes", el("button.prim", { onclick: () => { url.set("assinar", "ilimitado"); telaContratar(); } }, "Começar teste grátis"), el("button", { onclick: () => signOut(auth) }, "Usar outro e-mail")))); return;
  }
  const escritorio = el("input", { placeholder: "Ex.: Zumbalengo Advocacia" }), nome = el("input", { value: u.displayName || "" }), fone = el("input", { type: "tel", inputMode: "tel", autocomplete: "tel", placeholder: "(27) 99999-9999" }), cidade = el("input", { placeholder: "Ex.: Vitória" }), uf = seletorUf(""), er = erroBox();
  porta(el("form.cartao.largo", { noValidate: true, onsubmit: (e) => { e.preventDefault(); if (!escritorio.value.trim()) return mostrarErro(er, "Escreva o nome do escritório.", escritorio); if (!nome.value.trim()) return mostrarErro(er, "Escreva o seu nome.", nome); if (!foneOk(fone.value)) return mostrarErro(er, "Escreva o seu WhatsApp com DDD. Exemplo: (27) 99999-9999", fone); telaPagar({ telefone: fone.value.trim(), escritorio: escritorio.value.trim(), nome: nome.value.trim(), cidade: cidade.value.trim(), uf: uf.value }); } },
    el("p.produto", "Passo 1 de 2"), el("h1", "Seu escritório"), el("p.dica", "Conta: " + u.email + ". Dá para mudar tudo isso depois."), campo("Nome do escritório", escritorio), campo("Seu nome", nome), campo("Seu WhatsApp", fone, "Só o nosso suporte vê, para falar com você sobre a conta."), el("div.linha", campo("Cidade", cidade), campo("Estado", uf)), er,
    el("div.acoes", el("button.prim", { type: "submit" }, "Continuar"), el("button", { onclick: () => signOut(auth) }, "Usar outro e-mail"))));
  escritorio.focus();
}
function telaPagar(d) { // the free trial: a credit card is always needed, and nothing is charged today
  let plano = qualPlano(url.get("assinar")); const rotulo = "Começar teste grátis", er = erroBox(), ir = el("button.prim", { type: "submit" }, rotulo), depois = el("b"), dia = dataBr(somaDias(hoje(), DIAS_TESTE)), valor = () => { depois.textContent = real(PLANOS[plano].preco) + " por mês"; }; valor();
  const planos = Object.entries(PLANOS).map(([v, p]) => el("label.opcao", el("input", { type: "radio", name: "plano", value: v, checked: v === plano, onchange: () => { plano = v; url.set("assinar", v); valor(); } }), el("div", el("b", p.nome + ", " + real(p.preco) + " por mês"), el("small", p.dica))));
  porta(el("form.cartao.largo", { onsubmit: async (e) => { e.preventDefault(); ir.disabled = true; ir.textContent = "Conferindo o cartão…"; await new Promise((ok) => setTimeout(ok, 900)); try { url.delete("assinar"); history.replaceState(null, "", location.pathname); aberto = ""; await servidor.contratar({ ...d, plano }); recado("Teste grátis começou. O escritório está aberto."); } catch (x) { mostrarErro(er, x.message); ir.disabled = false; ir.textContent = rotulo; } } },
    el("p.produto", "Passo 2 de 2"), el("h1", DIAS_TESTE + " dias grátis"), el("p.dica", "Use todas as ferramentas do plano. Para começar, é preciso um cartão de crédito."), el("fieldset.escolhe", el("legend", "Plano"), el("div.pilha", planos)),
    el("div", el("div.total", el("span", "Hoje"), el("b", real(0))), el("div.total.segue", el("span", "A partir de " + dia), depois)), el("p.dica", "Se você cancelar durante o teste grátis, não paga nada. Se não cancelar, a mensalidade só é cobrada no cartão depois que os 3 dias grátis terminarem."),
    el("p.dica", "Versão de teste: nenhum cartão é pedido e nada é cobrado. No sistema pronto, aqui abre a página segura para colocar o cartão."), er, el("div.acoes", ir, el("button", { onclick: telaContratar }, "Voltar"))));
}

// ---------- first steps ----------
const cabeca = (t, p, b) => el("div.cabeca", el("div", el("h1", t), p && el("p", p)), b);
function pgComeco() {
  const ps = [[(esc.areas || []).length > 0, "Escolha as áreas do escritório", "Cível, família, trabalhista, criminal… O cadastro dos casos se ajusta a elas.", "Escolher", () => { abrir("ajustes"); setTimeout(() => $("sec-areas").scrollIntoView(), 60); }],
    !sozinho() && [equipe.length > 1, "Chame a sua equipe", "Adicione o e-mail de cada pessoa e escolha o que ela pode fazer.", "Adicionar pessoas", () => abrir("equipe")],
    [(esc.advogados || []).length > 0, "Complete os dados do escritório", "Logo e dados do escritório para o timbre, OAB de quem assina e o Pix das cobranças.", "Preencher dados", () => abrir("ajustes")]].filter(Boolean);
  return [cabeca("Seu escritório está pronto", sozinho() ? "Dois ajustes rápidos e você já pode usar." : "Três ajustes rápidos e a equipe já pode usar."),
    el("div.bloco", el("div", ps.map(([ok, t, s, b, f], i) => el("div.passo" + (ok ? ".feito" : ""), el("i", ok ? "✓" : String(i + 1)), el("div", el("b", t), el("small", s)), el("button" + (ok ? "" : ps.findIndex((x) => !x[0]) === i ? ".prim" : ""), { onclick: f }, ok ? "Rever" : b))))),
    el("div", el("button.link", { onclick: () => updateDoc(doc(fs, "escritorios", esc.id), { comecou: true }).then(() => abrir("virtual"), falhou) }, ps.every((x) => x[0]) ? "Concluir e tirar do menu" : "Fazer depois e tirar do menu"))];
}

// ---------- team ----------
const resumo = (p) => { if (p.papel === "dono") return "Contratou o sistema. Pode tudo."; if (p.papel === "admin") return "Administra: pode tudo, menos a assinatura."; const de = (n, t) => { const l = TOOLS.filter((x) => nivel(p, x.id) === n).map((x) => x.nome); return l.length ? t + l.join(", ") : ""; }; return [de(3, "Usa e cria modelos: "), de(2, "Usa: "), de(1, "Só vê: ")].filter(Boolean).join(". ") || "Sem acesso a nenhuma ferramenta."; };
const sozinho = () => qualPlano(ass.plano) === "individual";
// Moving up is paid right away (only the difference), moving down waits for the next charge: the office never uses more than it paid for.
function mudarDePlano(titulo) {
  const s = situacao(ass), teste = s.id === "teste", ir = (para, texto, ok, classe) => { const b = el("button" + (classe || ""), { onclick: () => { b.disabled = true; servidor.mudarPlano(para).then(() => recado(ok), (e) => { b.disabled = false; recado(e.message); }); } }, texto); return el("div.acoes", b); };
  const bloco = (t, ...f) => el("div.bloco", el("h2", titulo || t), ...f), cheio = real(PLANOS.ilimitado.preco), um = real(PLANOS.individual.preco);
  if (ass.cancelada || !s.liberado) return titulo ? bloco("", el("p", "Reative a assinatura para mudar de plano."), el("div.acoes", el("button", { onclick: () => abrir("assinatura") }, "Ver assinatura"))) : null;
  if (ass.depois === "individual") return bloco("Mudança de plano", el("p", "Você passa para o Individual em " + dataBr(ass.proxima) + ", por " + um + " por mês. Até lá, continua no Ilimitado, que já está pago."), ir("ilimitado", "Continuar no Ilimitado", "Você continua no Ilimitado."));
  if (!sozinho()) return equipe.length > 1 ? null : bloco("Mudar para o Individual", el("p", teste ? "Para uma pessoa só. Quando o teste acabar, a mensalidade será de " + um + "." : "Para uma pessoa só, por " + um + " por mês. A mudança vale a partir de " + dataBr(ass.proxima) + ". Até lá, você continua no Ilimitado, que já está pago."), ir("individual", "Mudar para o Individual", teste ? "Plano trocado." : "Mudança marcada para " + dataBr(ass.proxima) + "."));
  if (teste) return bloco("Mudar para o Ilimitado", el("p", "Coloque quantas pessoas quiser na equipe. No teste grátis a troca não custa nada. Quando o teste acabar, a mensalidade será de " + cheio + "."), ir("ilimitado", "Mudar para o Ilimitado", "Plano trocado. Já pode chamar a equipe.", ".prim"));
  if (s.id !== "ativa" || s.venceHoje) return bloco("Mudar para o Ilimitado", el("p", "Pague a mensalidade em aberto antes de mudar de plano."), titulo && el("div.acoes", el("button.prim", { onclick: () => abrir("assinatura") }, "Ver assinatura")));
  const d = diferenca(ass);
  return bloco("Mudar para o Ilimitado", el("p", "Coloque quantas pessoas quiser na equipe. Hoje você paga só a diferença de " + (d.dias === 1 ? "1 dia que falta" : d.dias + " dias que faltam") + " até a próxima cobrança: " + real(d.valor) + ". Depois, " + cheio + " por mês. A equipe é liberada assim que o pagamento cai."), ir("ilimitado", "Pagar " + real(d.valor) + " e mudar (teste)", "Pagamento confirmado. Já pode chamar a equipe.", ".prim"));
}
function pgEquipe() {
  if (sozinho() || ass.depois === "individual") return [cabeca("Equipe", sozinho() ? "O seu plano é o Individual, para uma pessoa só." : "Você pediu para mudar para o Individual, que é para uma pessoa só."), eu.papel === "dono" ? mudarDePlano("Quer chamar mais gente?") : el("div.bloco", el("p", "Peça para quem contratou mudar para o plano Ilimitado."))];
  return [cabeca("Equipe", "Só entra no escritório quem está nesta lista.", el("button.prim", { onclick: () => editarPessoa() }, "Adicionar pessoa")),
    el("div.bloco", el("div", equipe.map((p) => el("div.pessoa", el("div.av", inicial(p.nome)), el("div.quem", el("b", p.nome + (p.email === eu.email ? " (você)" : "")), el("small", p.email), el("small", p.entrou ? "Entrou em " + new Date(p.entrou).toLocaleDateString("pt-BR") : "Ainda não entrou")),
      el("small.pode", resumo(p)), el("div.acoes", p.papel !== "dono" && p.email !== eu.email ? [!p.entrou && el("button", { onclick: () => convite(p) }, "Convidar"), el("button", { onclick: () => editarPessoa(p) }, "Mudar")] : null))))),
    equipe.length > 1 ? el("div.bloco.so-teste", el("h2", "Só para testar"), el("p", "Veja o sistema como outra pessoa da equipe. Abre em outra aba, já dentro da conta dela."), el("div.acoes", equipe.filter((p) => p.email !== eu.email).map((p) => el("a.bt", { href: "app.html?como=" + encodeURIComponent(p.email), target: "_blank", rel: "noopener" }, "Entrar como " + p.nome.split(" ")[0])))) : null].filter(Boolean);
}
const endereco = () => new URL("app.html", location.href).href.split(/[?#]/)[0];
function convite(p) {
  const t = "Olá, " + p.nome.split(" ")[0] + "! Você já tem acesso ao sistema do escritório " + esc.nome + ".\n\nAbra " + endereco() + " e entre com o Google usando o e-mail " + p.email + ".";
  const d = dialogo(el("div.miolo", el("h2", "Convide " + p.nome.split(" ")[0]), el("p.dica", "O acesso já está liberado. É só mandar esta mensagem."), el("div.convite", t), el("div.acoes", el("button.prim", { onclick: () => copiar(t, "Convite copiado.") }, "Copiar convite"), el("a.bt", { href: "https://wa.me/?text=" + encodeURIComponent(t), target: "_blank", rel: "noopener" }, "Mandar no WhatsApp"), el("button", { onclick: () => d.close() }, "Fechar"))));
}
function editarPessoa(p) {
  const nome = el("input", { value: p ? p.nome : "", placeholder: "Ex.: Bruno Pirulengo" }), email = el("input", { type: "email", value: p ? p.email : "", disabled: !!p, placeholder: "Ex.: bruno@gmail.com" }), er = erroBox();
  let func = p && p.funcao === "secretaria" ? "assistente" : p && FUNCOES.some((x) => x[0] === p.funcao) ? p.funcao : "advogado", pode = p && p.papel !== "admin" ? Object.fromEntries(TOOLS.map((t) => [t.id, nivel(p, t.id)])) : { ...FUNCOES[0][2] };
  const lista = el("div"), sel = el("select", { onchange: () => { func = sel.value; const f = FUNCOES.find((x) => x[0] === func); if (f) pode = { ...f[2] }; pintar(); } }, FUNCOES.map(([v, t]) => el("option", { value: v }, t))); sel.value = func;
  const pintar = () => lista.replaceChildren(...(TOOLS.map((t) => el("div.perm", el("span", t.nome), el("div.seg", { role: "radiogroup", ariaLabel: t.nome }, t.niveis.map((n, i) => n && el("label", el("input", { type: "radio", name: "p-" + t.id, checked: (pode[t.id] || 0) === i, onchange: () => { pode[t.id] = i; } }), n)))))));
  pintar(); const salvar = el("button.prim", { type: "submit" }, p ? "Salvar" : "Adicionar à equipe");
  const d = dialogo(el("form", { noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); const em = email.value.trim().toLowerCase(); if (!nome.value.trim()) return mostrarErro(er, "Escreva o nome da pessoa.", nome); if (!emailOk(em)) return mostrarErro(er, "Escreva o e-mail completo. Exemplo: bruno@gmail.com", email); if (!p && equipe.some((x) => x.email === em)) return mostrarErro(er, "Este e-mail já está na equipe.", email);
    const novo = { ...(p || { criadoEm: new Date().toISOString(), entrou: "" }), email: em, nome: nome.value.trim(), escritorio: esc.id, papel: "equipe", funcao: func, pode }; salvar.disabled = true;
    try { await setDoc(doc(fs, "acessos", em), novo); d.close(); if (p) recado("Mudanças salvas. Já estão valendo."); else convite(novo); } catch (x) { salvar.disabled = false; mostrarErro(er, x.code === "permission-denied" && !p ? "Este e-mail já está em outro escritório. Use outro e-mail." : "Não consegui salvar. Tente de novo."); }
  } }, el("h2", p ? "Mudar " + p.nome : "Adicionar pessoa"), el("div.linha", campo("Nome", nome), campo("E-mail do Google", email)), campo("O que essa pessoa faz", sel), lista, er,
    el("div.acoes", salvar, el("button", { onclick: () => d.close() }, "Cancelar"), p && el("button.perigo", { onclick: (e) => { const b = e.target; if (b.dataset.certeza) return Promise.all([deleteDoc(doc(fs, "acessos", p.email)), ...(p.uid ? ["escritorio-virtual", "escritorio-virtual-fotos"].map((k) => deleteDoc(doc(fs, k, p.uid))) : [])]).then(() => { d.close(); recado(p.nome + " não entra mais no escritório."); }, falhou); b.dataset.certeza = 1; b.textContent = "Sim, tirar " + p.nome.split(" ")[0] + " da equipe"; } }, "Tirar da equipe"))));
}

// ---------- settings ----------
const guardar = (dados, m) => updateDoc(doc(fs, "escritorios", esc.id), dados).then(() => recado(m || "Salvo."), falhou);
function lerLogo(f) { return new Promise((ok, erro) => { const i = new Image(), u = URL.createObjectURL(f); i.onerror = () => erro(new Error("imagem")); i.onload = () => { const e = Math.min(1, 900 / i.naturalWidth, 600 / i.naturalHeight), c = el("canvas"); c.width = Math.round(i.naturalWidth * e); c.height = Math.round(i.naturalHeight * e); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/png")); }; i.src = u; }); }
let atualizarAjustes = () => {};
function pgAjustes() {
  const c = (k, o) => el("input", { value: esc[k] || "", ...o }), nome = c("nome"), cidade = c("cidade"), uf = seletorUf(esc.uf), tel = c("telefone", { inputMode: "tel", placeholder: "(27) 99999-9999" }), mail = c("email", { type: "email" });
  const arq = el("input", { type: "file", accept: "image/*", hidden: true, onchange: async () => { const f = arq.files[0]; arq.value = ""; if (!f) return; try { guardar({ logo: await lerLogo(f) }, "Logo trocada."); } catch (e) { recado("Não consegui abrir essa imagem. Tente PNG ou JPG."); } } });
  const logos = el("div.acoes", { style: "align-items:center" }), pintarLogo = () => logos.replaceChildren(el("div.logo-atual", esc.logo ? el("img", { src: esc.logo, alt: "Logo atual" }) : "Sem logo"), el("button", { onclick: () => arq.click() }, esc.logo ? "Trocar a logo" : "Colocar a logo"), esc.logo ? el("button.perigo", { onclick: () => guardar({ logo: "" }, "Logo tirada.") }, "Tirar a logo") : "");
  const f1 = el("form.bloco", { noValidate: true, onsubmit: (e) => { e.preventDefault(); if (!nome.value.trim()) { recado("Escreva o nome do escritório."); nome.focus(); return; } document.activeElement.blur(); guardar({ nome: nome.value.trim(), cidade: cidade.value.trim(), uf: uf.value, telefone: tel.value.trim(), email: mail.value.trim() }); } },
    el("h2", "Dados do escritório"), el("p.dica", "Aparecem no menu e entram no timbre que você montar no Gerador de contratos."),
    logos, arq,
    campo("Nome do escritório", nome), el("div.linha", campo("Cidade", cidade), campo("Estado", uf)), el("div.linha", campo("Telefone", tel), campo("E-mail", mail)), el("div", el("button.prim", { type: "submit" }, "Salvar dados")));

  const fichas = AREAS.map((a) => el("label", el("input", { type: "checkbox", value: a, checked: (esc.areas || []).includes(a), onchange: () => guardar({ areas: fichas.map((f) => f.firstChild).filter((i) => i.checked).map((i) => i.value) }) }), el("span", a)));
  const fAreas = el("div.bloco", { id: "sec-areas" }, el("h2", "Áreas do escritório"), el("p.dica", "O cadastro dos casos mostra só o que serve para cada área. Sem marcar nada, valem todas."), el("div.fichas", fichas));

  const linhas = el("div.pilha"), er2 = erroBox();
  const linhaAdv = (a = {}) => { const n = el("input", { value: a.nome || "", placeholder: "Ex.: Dra. Ana Zumbalengo" }), num = el("input", { value: a.num || "", placeholder: "00.000" }), u = seletorUf(a.uf || esc.uf), g = el("select", el("option", { value: "f" }, "Advogada"), el("option", { value: "m" }, "Advogado")), x = el("input", { value: a.extra || "", placeholder: "Ex.: brasileira, solteira, CPF 000.000.000-00" }); g.value = a.genero || "f";
    const l = el("div.adv", campo("Nome como sai no documento", n), campo("Nº da OAB", num), campo("UF", u), campo("Gênero", g), el("button.perigo", { onclick: () => l.remove(), ariaLabel: "Tirar " + (a.nome || "esta linha") }, "Tirar"), el("div.todo", campo("Outros dados para o contrato (opcional)", x))); l.ler = () => ({ nome: n.value.trim(), num: num.value.trim(), uf: u.value, genero: g.value, extra: x.value.trim().replace(/[.,\s]+$/, "") }); return l; };
  linhas.append(...((esc.advogados || []).length ? esc.advogados : [{}]).map(linhaAdv));
  const f2 = el("form.bloco", { noValidate: true, onsubmit: (e) => { e.preventDefault(); const l = [...linhas.children].map((x) => x.ler()).filter((a) => a.nome || a.num); if (l.some((a) => !a.nome || !a.num || !a.uf)) return mostrarErro(er2, "Complete nome, número da OAB e UF de cada linha."); mostrarErro(er2, ""); document.activeElement.blur(); guardar({ advogados: l }); } },
    el("h2", "Quem assina os documentos"), el("p.dica", "Aparecem para escolher nos modelos que perguntam quem assina. Quem tem OAB em mais de um estado ocupa uma linha para cada OAB."), linhas, er2, el("div.acoes", el("button.prim", { type: "submit" }, "Salvar assinaturas"), el("button", { onclick: () => linhas.append(linhaAdv()) }, "Adicionar outra OAB")));

  const p = esc.pix || {}, tipo = el("select", [["cnpj", "CNPJ"], ["cpf", "CPF"], ["tel", "Celular"], ["email", "E-mail"], ["aleatoria", "Aleatória"]].map(([v, t]) => el("option", { value: v }, t))), ch = el("input", { value: p.chave || "" }), quem = el("input", { value: p.nome || "", placeholder: "Como está no banco" }), er3 = erroBox(); tipo.value = p.tipo || "cnpj";
  const f3 = el("form.bloco", { noValidate: true, onsubmit: (e) => { e.preventDefault(); const k = ch.value.trim(), dg = k.replace(/\D/g, "").length; if (!k) return mostrarErro(er3, "Escreva a chave Pix.", ch); if ((tipo.value === "cpf" && dg !== 11) || (tipo.value === "cnpj" && k.replace(/[^0-9A-Za-z]/g, "").length !== 14) || (tipo.value === "tel" && dg < 10) || (tipo.value === "email" && !emailOk(k))) return mostrarErro(er3, "Confira a chave: ela não combina com o tipo escolhido.", ch); if (!quem.value.trim()) return mostrarErro(er3, "Escreva o nome de quem recebe.", quem); mostrarErro(er3, ""); document.activeElement.blur(); guardar({ pix: { tipo: tipo.value, chave: k, nome: quem.value.trim() } }); } },
    el("h2", "Pix que recebe"), el("p.dica", "É para esta conta que os seus clientes pagam. O dinheiro não passa pelo sistema."), el("div.linha", campo("Tipo da chave", tipo), campo("Chave", ch), campo("Nome de quem recebe", quem)), er3, el("div", el("button.prim", { type: "submit" }, "Salvar Pix")));

  atualizarAjustes = () => { pintarLogo(); }; atualizarAjustes();
  return [cabeca("Ajustes", "O que você preenche aqui entra sozinho nas ferramentas."), f1, fAreas, f2, f3];
}

// ---------- plan ----------
function pgAssinatura() {
  const s = situacao(ass), cor = { ativa: "ok", teste: "ok", cobrando: "warn", atrasada: "warn", cancelada: "warn" }[s.id] || "bad", f = { cartao: "Cartão de crédito", pix: "Pix" }, deve = ["atrasada", "bloqueada", "encerrada"].includes(s.id) || s.venceHoje;
  const pagar = async (forma) => { try { await servidor.pagar(forma); recado("Pagamento confirmado. Tudo liberado."); } catch (e) { falhou(e); } };
  const cobrar = !ass.travada && deve && el("div.bloco", el("h2", s.liberado ? "Pagamento em aberto" : "Pague para reabrir o escritório"), el("p", s.liberado ? (s.venceHoje ? "Vence hoje." : "Sem o pagamento, o escritório fecha em " + dataBr(s.bloqueiaEm) + ".") + " Assim que o pagamento cai, tudo volta ao normal sozinho." : (ass.teste ? "O teste grátis acabou. O plano " + planoDe(ass).nome + " custa " + real(planoDe(ass).preco) + " por mês. " : "") + "Nada foi apagado. Assim que o pagamento cair, o escritório abre de novo."), el("div.acoes", el("button.prim", { onclick: () => pagar("cartao") }, "Pagar com cartão (teste)"), el("button", { onclick: () => pagar("pix") }, "Pagar com Pix (teste)")));
  const cancelar = el("button.perigo", { onclick: () => { if (cancelar.dataset.certeza) return servidor.cancelar(true).then(() => recado(s.id === "teste" ? "Teste cancelado. Nada será cobrado." : "Assinatura cancelada."), falhou); cancelar.dataset.certeza = 1; cancelar.textContent = s.id === "teste" ? "Sim, cancelar o teste" : "Sim, cancelar a assinatura"; } }, s.id === "teste" ? "Cancelar teste grátis" : "Cancelar assinatura");
  return [cabeca("Assinatura", "Seu plano, os pagamentos e o seu contato."), ass.travada && el("div.bloco", el("h2", "Escritório bloqueado"), el("p", "O acesso foi bloqueado pelo suporte do sistema. Fale com o suporte para reabrir."), el("div.acoes", el("button.prim", { onclick: () => abrir("suporte") }, "Falar com o suporte"))), cobrar,
    el("div.bloco", el("div.cabeca", el("h2", "Plano " + planoDe(ass).nome), el("span.selo." + cor, s.nome)),
      el("dl.dados", [["Valor", real(planoDe(ass).preco) + " por mês"], ["Pessoas", sozinho() ? "Só você" : "Ilimitadas"], ass.teste && ["Teste grátis até", quando(ass.testeAte)], [ass.teste ? "Primeira cobrança" : "Próxima cobrança", ass.cancelada ? (ass.teste ? "Nenhuma" : "Não renova") : dataBr(ass.proxima)], ["Forma de pagamento", f[ass.forma]], ["Cliente desde", dataBr(ass.desde)]].filter(Boolean).map(([a, b]) => el("div", el("dt", a), el("dd", b)))),
      ass.teste && s.liberado && el("p.dica", ass.cancelada ? "Nada será cobrado. Você usa até o teste acabar, e depois o acesso fecha." : "Se não cancelar até o teste acabar, " + real(planoDe(ass).preco) + " serão cobrados no cartão."),
      s.liberado && el("div.acoes", !ass.teste && el("button", { onclick: () => servidor.trocarForma(ass.forma === "pix" ? "cartao" : "pix").then(() => recado("Forma de pagamento trocada."), falhou) }, "Trocar para " + (ass.forma === "pix" ? "cartão" : "Pix")), ass.apagarEm ? el("button", { onclick: () => abrir("dados") }, "Ver pedido de exclusão") : ass.cancelada ? el("button.prim", { onclick: () => servidor.cancelar(false).then(() => recado("Assinatura reativada."), falhou) }, ass.teste ? "Continuar com o plano" : "Reativar assinatura") : cancelar)),
    mudarDePlano(),
    contato(),
    el("div.bloco", el("h2", "Pagamentos"), !ass.pagamentos.length ? el("p.dica", "Nenhum pagamento ainda.") : el("table", el("thead", el("tr", ["Dia", "Forma", "Valor"].map((t) => el("th", t)))), el("tbody", [...ass.pagamentos].reverse().map((p) => el("tr", el("td", dataBr(p.em)), el("td", f[p.forma] + (p.diferenca ? ", diferença do plano" : "")), el("td", real(p.valor))))))),
    el("div.bloco.so-teste", el("h2", "Só para testar"), el("p", "Veja o que o sistema faz sozinho em cada caso."), el("div.acoes", (s.id === "teste" || (ass.teste && ass.cancelada && s.liberado) ? [["fimteste", "Acabaram os 3 dias"], !ass.cancelada && ["naopassou", "Acabaram e o cartão não passou"]].filter(Boolean) : ass.teste ? [] : [["vence", "Chegou o dia de cobrar"], ["atrasa", "O pagamento não caiu"], ["bloqueia", "6 dias sem pagar"]]).map(([k, t]) => el("button", { onclick: () => servidor.simular(k).then(() => recado(k === "vence" && ass.forma === "cartao" ? "O cartão foi cobrado sozinho. Veja em Pagamentos." : "Simulado."), falhou) }, t))))].filter(Boolean);
}
function contato() {
  const t = el("input", { type: "tel", inputMode: "tel", value: ass.telefone || "", placeholder: "(27) 99999-9999" }), er = erroBox();
  return el("form.bloco", { noValidate: true, onsubmit: (e) => { e.preventDefault(); if (!foneOk(t.value)) return mostrarErro(er, "Escreva o WhatsApp com DDD. Exemplo: (27) 99999-9999", t); mostrarErro(er, ""); document.activeElement.blur(); servidor.mudarTelefone(t.value).then(() => recado("Contato salvo."), falhou); } },
    el("h2", "Seu contato"), el("p.dica", "Só o nosso suporte vê, para falar com você sobre a conta. E-mail: " + eu.email), el("div.linha", campo("WhatsApp", t)), er, el("div", el("button", { type: "submit" }, "Salvar contato")));
}
function pgSuporte() {
  const oi = "Olá! Sou " + eu.nome + ", do escritório " + esc.nome + ". Preciso de ajuda com o sistema.", s = SUPORTE;
  const linha = (t, v, a, c) => el("div.canal", el("div", el("h2", t), el("p", v)), el("div.acoes", a, el("button", { onclick: () => copiar(v, c) }, "Copiar")));
  return [cabeca("Suporte", "Precisa de ajuda com o sistema? Fale com a gente, 24 horas por dia, 7 dias por semana."),
    el("div.bloco", s.whatsapp && linha("WhatsApp", s.whatsapp, el("a.bt.prim", { href: zap(s.whatsapp, oi), target: "_blank", rel: "noopener" }, "Abrir conversa"), "Número copiado."),
      linha("E-mail", s.email, el("a.bt", { href: "mailto:" + s.email + "?subject=" + encodeURIComponent("Ajuda: " + esc.nome) + "&body=" + encodeURIComponent(oi) }, "Escrever e-mail"), "E-mail copiado."))];
}
const pgBloqueado = () => [cabeca("O escritório está fechado no momento", "Fale com quem administra o escritório. Assim que a assinatura for resolvida, esta tela abre sozinha. Nada foi apagado.")];
const pgNada = () => [cabeca("Nenhuma ferramenta liberada", "Peça para quem administra o escritório liberar o que você precisa usar.")];

// ---------- what the tools ask of this page ----------
window.sistemaRecado = recado;
window.sistemaDespedida = (cam) => { if (auth.currentUser) updateDoc(doc(fs, cam), { ativo: 0, pc: null, cadeira: null, cama: null }).catch(() => {}); };
window.sistemaCodigo = ({ lista, criar }) => { // one code per person: the office says who it is, and that name goes over the picture
  const miolo = el("div.miolo"), d = dialogo(miolo);
  const pronto1 = ({ n, nome, telefone }) => {
    const link = new URL("assistir.html", location.href).href.split(/[?#]/)[0] + "?c=" + n, t = "Olá, " + nome.split(" ")[0] + "! Para assistir à audiência, abra " + link + "\nCódigo: " + n + "\n\nEste acesso é só seu. É proibido gravar e compartilhar.";
    miolo.replaceChildren(el("h2", "Código de " + nome), el("p", "Mande só para " + telefone + ". O nome e o telefone aparecem sobre a imagem da audiência."), el("div.codigo", { ariaLabel: "Código " + n.split("").join(" ") }, n.slice(0, 3) + " " + n.slice(3)), el("p.dica", "O código para de funcionar quando a transmissão acaba."),
      el("div.acoes", el("a.bt.prim", { href: zap(telefone, t), target: "_blank", rel: "noopener" }, "Mandar no WhatsApp"), el("button", { onclick: () => copiar(t, "Link e código copiados.") }, "Copiar link e código"), el("button", { onclick: novo }, "Colocar outra pessoa"), el("button", { onclick: () => d.close() }, "Fechar")),
      el("p.dica", "Teste: por enquanto o link só abre neste navegador. ", el("a", { href: link, target: "_blank", rel: "noopener", style: "color:inherit" }, "Abrir como cliente")));
  };
  function novo() {
    const nome = el("input", { maxLength: 60, autocomplete: "off", placeholder: "Nome e sobrenome" }), fone = el("input", { type: "tel", inputMode: "tel", autocomplete: "off", placeholder: "(27) 99999-9999" }), er = erroBox(), ir = el("button.prim", { type: "submit" }, "Criar código"), ja = lista();
    miolo.replaceChildren(el("form.pilha", { noValidate: true, onsubmit: async (e) => {
      e.preventDefault(); const quem = nome.value.trim().replace(/\s+/g, " "); if (!/\S{2,} .*\S{2,}/.test(quem)) return mostrarErro(er, "Escreva o nome e o sobrenome.", nome); if (!foneOk(fone.value)) return mostrarErro(er, "Escreva o WhatsApp com DDD. Exemplo: (27) 99999-9999", fone);
      ir.disabled = true; try { const n = await criar(quem, foneBr(fone.value)); if (!n) { d.close(); recado("A transmissão acabou."); return; } pronto1({ n, nome: quem, telefone: foneBr(fone.value) }); } catch (x) { console.error(x); ir.disabled = false; mostrarErro(er, "Não consegui criar o código. Tente de novo."); }
    } }, el("h2", "Quem vai assistir?"), el("p", "Cada pessoa recebe um código só dela. O nome e o telefone aparecem sobre a imagem da audiência, e ela não consegue mudar."), campo("Nome completo", nome), campo("WhatsApp", fone, "O link vai para este número."), er, el("div.acoes", ir, el("button", { onclick: () => d.close() }, "Fechar"))),
      ja.length ? el("div.pilha", el("h2", "Códigos já criados"), ja.map((p) => el("div.acoes.ja-criado", el("span", p.nome), el("button", { onclick: () => pronto1(p) }, "Ver código")))) : "");
    nome.focus();
  }
  novo();
};
setInterval(() => { if (eu && ass && (hoje() !== pronto.dia || (ass.teste && chave && !situacao(ass).liberado && JSON.parse(chave)[2]))) { pronto.dia = hoje(); servidor.rodarCobrancas().then(() => setTimeout(pronto, 300)); } }, 60000); pronto.dia = hoje();
