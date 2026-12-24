// The first screen of the tool: the office's models and letterheads.
import { el, $, recado, dialogo, paraB64, deB64 } from "./comum.js";
import { collection, doc, setDoc, getDoc, deleteDoc, onSnapshot } from "../nuvem/firebase-firestore.js";
import { editor } from "./editor.js"; import { usar } from "./preencher.js"; import { criarTimbre, amostra } from "./timbre.js";
const fs = {}, A = window.Acesso, cria = A.nivel("documentos") >= 3; let modelos = null, timbres = [], dlg = null;
const folha = $("folha"), abrirFolha = () => { folha.hidden = false; document.body.style.overflow = "hidden"; }, fechar = () => { folha.hidden = true; folha.replaceChildren(); document.body.style.overflow = ""; };
const novo = () => crypto.randomUUID().slice(0, 12), falhou = (e) => { console.error(e); recado(e.code === "permission-denied" ? "Você não tem permissão para isso." : "Não consegui. Tente de novo."); };
const bytesDe = async (id) => deB64((await getDoc(doc(fs, "modelos-arquivos", id))).data().b64);

async function abrirUso(m) { try { abrirFolha(); await usar(folha, m, await bytesDe(m.id), fechar); } catch (e) { fechar(); falhou(e); } }
async function abrirEditor(m) {
  try { const id = m ? m.id : novo(), bytes = m ? await bytesDe(m.id) : null; abrirFolha();
    await editor(folha, { modelo: m, bytes, timbres: () => timbres, guardarTimbre, sair: fechar,
      guardar: async (x, b) => { await setDoc(doc(fs, "modelos-arquivos", id), { b64: paraB64(b) }); await setDoc(doc(fs, "modelos", id), { ...x, por: A.nome, em: new Date().toISOString() }); fechar(); recado(m ? "Mudanças salvas. Já valem para toda a equipe." : "Modelo pronto. A equipe já pode usar."); },
      apagar: async () => { try { await deleteDoc(doc(fs, "modelos", id)); await deleteDoc(doc(fs, "modelos-arquivos", id)); fechar(); recado("Modelo apagado."); } catch (e) { falhou(e); } } });
  } catch (e) { fechar(); falhou(e); }
}
async function guardarTimbre(t) { const id = t.id || novo(), { id: x, ...r } = t; await setDoc(doc(fs, "timbres", id), r); if (!timbres.some((y) => y.id === id)) timbres.push({ id, ...r }); return id; }

function verTimbres() {
  dlg = dialogo("timbres-dlg"); const d = dlg; d.addEventListener("close", () => { dlg = null; });
  d.pintar = () => d.replaceChildren(el("div.dlg-topo", el("div", el("h2", "Timbres"), el("p.dica", "Cada modelo usa o timbre que você escolher.")), el("button.liso", { onclick: () => d.close() }, "Fechar")),
    timbres.length ? el("ul.grade", timbres.map((t) => { const m = el("div.mini.maior"), ap = el("button.liso.perigo", { onclick: () => { if (!ap.dataset.ok) { ap.dataset.ok = 1; ap.textContent = "Sim, apagar"; return; } deleteDoc(doc(fs, "timbres", t.id)).then(() => recado("Timbre apagado. Os modelos já feitos continuam com ele."), falhou); } }, "Apagar"); amostra(m, t).catch(console.error); return el("li", m, el("b", t.nome), el("div.acoes-l", el("button", { onclick: async () => { const n = await criarTimbre(t); if (n) guardarTimbre(n).then(() => recado("Timbre salvo. Vale para os próximos modelos."), falhou); } }, "Mudar"), ap)); })) : el("p", "Nenhum timbre ainda. Você pode enviar a sua folha timbrada ou montar uma com a sua logo."),
    el("div.dlg-pe", el("button.primary", { onclick: async () => { const t = await criarTimbre(); if (t) guardarTimbre(t).then(() => recado("Timbre salvo."), falhou); } }, "Adicionar timbre"))); d.pintar(); d.showModal();
}

function pintar() {
  if (!modelos) return; const l = $("lista"); $("btn-novo").hidden = !cria || !modelos.length; $("btn-timbres").hidden = !cria;
  if (!modelos.length) { l.replaceChildren(cria ? el("div.vazio", el("h2", "Coloque aqui os contratos do seu escritório"), el("p", "Você faz uma vez. Depois a equipe só responde às perguntas e baixa o documento pronto."),
    el("ol", [["Envie o seu contrato", "Em Word, com o timbre que já usa. Ou cole o texto."], ["Escolha o timbre", "O que já está no Word, a sua folha timbrada ou um montado na hora."], ["Marque o que muda", "Clique no nome, no CPF, no valor. Cada um vira uma pergunta."], ["Teste e salve", "O modelo aparece aqui para toda a equipe."]].map(([a, b], i) => el("li", el("i", String(i + 1)), el("div", el("b", a), el("span", b))))), el("button.primary", { onclick: () => abrirEditor() }, "Adicionar o primeiro modelo")) : el("div.vazio", el("h2", "Ainda não tem nenhum modelo"), el("p", "Quem administra o escritório adiciona os modelos, ou libera para você adicionar."))); return; }
  l.replaceChildren(el("ul.mods", modelos.map((m) => el("li", el("button.mod", { onclick: () => abrirUso(m) }, el("b", m.nome), el("small", m.campos.length + (m.campos.length === 1 ? " pergunta" : " perguntas") + (m.por ? ". Feito por " + m.por : ""))), cria && el("button.muda", { onclick: () => abrirEditor(m), ariaLabel: "Mudar " + m.nome }, "Mudar")))));
}
$("btn-novo").onclick = () => abrirEditor(); $("btn-timbres").onclick = verTimbres;
onSnapshot(collection(fs, "modelos"), (s) => { modelos = s.docs.map((x) => ({ id: x.id, ...x.data() })).filter((m) => m.nome && m.campos).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")); pintar(); }, (e) => { console.error(e); $("lista").replaceChildren(el("p", "Você não tem acesso aos modelos. Peça para quem administra o escritório.")); });
onSnapshot(collection(fs, "timbres"), (s) => { timbres = s.docs.map((x) => ({ id: x.id, ...x.data() })); if (dlg) dlg.pintar(); }, console.error);
