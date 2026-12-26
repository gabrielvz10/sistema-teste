// Making a model, one step at a time: the document, the letterhead, what changes, and a test before saving.
import { el, campo, recado, limpar, $ } from "./comum.js";
import { abrir, abrirModelo, salvar, mostrar, soTexto, paragrafos, achar, marcar, trocarCampos, usados, temTimbre, aplicarTimbre, deTexto, TOKEN } from "./word.js";
import { TIPOS, achados, pareceCom, extensoDe, tipoDoRotulo, exemplo, escrito, advogados } from "./campos.js";
import { criarTimbre, amostra } from "./timbre.js";
import { formulario, baixar } from "./preencher.js";

const PASSOS = ["Documento", "Timbre", "O que muda", "Testar"], cel = () => matchMedia("(max-width: 900px)").matches;
const PALAVRA = /(?:R\$\s?)?[\p{L}\p{N}]+(?:[.\-/'’,@][\p{L}\p{N}]+)*[ªº]?/gu;

// o: { modelo, bytes, timbres(), guardarTimbre(t), guardar(m, bytes), sair(), apagar() }
export function editor(host, o) {
  const E = { nome: "", campos: [], timbre: null, d: null, origem: "", antes: {}, fora: new Set(), ...(o.modelo ? JSON.parse(JSON.stringify(o.modelo)) : {}) }; E.antes = {}; E.fora = new Set();
  let trocado = !!o.modelo && !!E.timbre && E.timbre !== "word"; // saved with another letterhead: the first one is no longer in the file
  let passo = 0, sel = null, form = null, mexeu = false, valores = {};
  const corpo = el("div.ed-corpo"), trilha = el("ol.trilha"), pe = el("div.ed-pe"), erro = el("p.erro", { role: "alert", hidden: true });
  const falha = (m) => { erro.textContent = m || ""; erro.hidden = !m; if (m) erro.scrollIntoView({ block: "nearest" }); return false; };
  const sair = el("button.liso", { onclick: () => { if (mexeu && !sair.dataset.ok) { sair.dataset.ok = 1; sair.textContent = "Sair sem salvar?"; setTimeout(() => { delete sair.dataset.ok; sair.textContent = "Sair"; }, 4000); return; } o.sair(); } }, "Sair");
  host.replaceChildren(el("div.ed", el("div.ed-topo", el("h2", o.modelo ? "Mudar modelo" : "Novo modelo"), trilha, sair), corpo, pe));
  const rot = (c) => ({ t: "[" + c.rotulo + "]", c: "campo" + (sel && sel.campo === c.id ? " vendo" : "") }), acha = (id) => E.campos.find((c) => c.id === id);
  const novoId = () => E.campos.reduce((m, c) => Math.max(m, c.id), 0) + 1;

  async function ir(n) {
    falha(""); if (n > 0 && !(await podeSair(n))) return; passo = n; sel = form = null; if (n === 3) valores = Object.fromEntries(E.campos.map((c) => [c.id, valores[c.id] || exemplo(c, E.campos.filter((x) => x.tipo === "nome").indexOf(c))]));
    trilha.replaceChildren(...PASSOS.map((p, i) => el("li" + (i < n ? ".feito" : ""), { ariaCurrent: i === n ? "step" : "false" }, i < n || (o.modelo && i !== n) ? el("button.liso", { onclick: () => ir(i) }, el("i", i < n ? "✓" : String(i + 1)), el("span", p)) : [el("i", String(i + 1)), el("span", p)]))); corpo.className = "ed-corpo p" + n; await [p0, p1, p2, p3][n](); corpo.scrollTop = 0;
    pe.replaceChildren(erro, n ? el("button", { onclick: () => ir(n - 1) }, "Voltar") : el("span"), el("button.primary", { onclick: n === 3 ? fim : () => ir(n + 1) }, n === 3 ? "Salvar modelo" : "Continuar")); pe.querySelector(".primary").id = "ed-ir";
  }
  async function podeSair(n) {
    if (passo === 0) { if (texto && !(await lerTexto())) return false; if (!E.d) return falha("Envie o seu Word ou escreva o texto para continuar."); if (!E.nome.trim()) { falha("Dê um nome para o modelo."); return false; } }
    if (n === 3 && !E.campos.length) return falha(E.fora.size ? "Marque pelo menos uma coisa que muda. Na lista, clique em Muda no nome do cliente." : "Marque pelo menos uma coisa que muda. Exemplo: o nome do cliente."); return true;
  }

  // ---------- 1. the document ----------
  let texto = null;
  async function receber(bytes) {
    const d = await abrirModelo(bytes); E.d = d; trocado = false; E.antes = {}; E.fora = new Set(); mexeu = true; const velhos = E.campos; E.campos = [];
    // {Nome do cliente} typed in the file becomes a question by itself; one with a known name comes back as it was
    for (const p of paragrafos(d)) for (let m; (m = p.texto.match(/\{\{?\s*([^{}\u27e6\u27e7]{2,60}?)\s*\}\}?/)); ) { const r = m[1].replace(/_/g, " "), igual = (c) => c.rotulo.toLocaleLowerCase("pt-BR") === r.toLocaleLowerCase("pt-BR"); let c = E.campos.find(igual); if (!c) { c = velhos.find(igual); const tipo = tipoDoRotulo(r); c = c ? { ...c } : { rotulo: r[0].toUpperCase() + (r === r.toUpperCase() ? r.slice(1).toLocaleLowerCase("pt-BR") : r.slice(1)), tipo, extenso: extensoDe(tipo, "") }; if (!c.id || acha(c.id)) c.id = novoId(); E.campos.push(c); } marcar(d, [{ o: p, de: m.index, ate: m.index + m[0].length }], c.id); }
    if (E.timbre && typeof E.timbre === "string" && E.timbre !== "word") await porTimbre(); else E.timbre = temTimbre(d) ? "word" : null;
  }
  const arq = el("input", { type: "file", accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", hidden: true, onchange: async () => { const f = arq.files[0]; arq.value = ""; if (f) enviar(f); } });
  async function enviar(f) {
    if (/\.doc$/i.test(f.name)) return falha("Esse Word é do formato antigo (.doc). Abra no Word, escolha Salvar como, Documento do Word (.docx), e envie de novo.");
    if (/\.pdf$/i.test(f.name)) return falha("Esse arquivo é um PDF. Envie o arquivo do Word, que é o que dá para preencher.");
    try { await receber(await f.arrayBuffer()); E.origem = "word"; E.arquivo = f.name; if (!E.nome) E.nome = f.name.replace(/\.docx$/i, "").replace(/[_-]+/g, " ").trim(); falha(""); p0(); if (E.campos.length) recado(E.campos.length === 1 ? "Achei 1 pergunta já marcada no arquivo." : "Achei " + E.campos.length + " perguntas já marcadas no arquivo."); } catch (e) { console.error(e); falha("Não consegui abrir esse arquivo. Confira se é um Word (.docx) e se ele não tem senha."); }
  }
  const emTexto = () => paragrafos(E.d).filter((p) => p.parte === "document").length ? [...E.d.xml.document.getElementsByTagName("w:p")].map((p) => p.textContent.replace(TOKEN, (m, id, g) => "{" + (g ? acha(Number(id)).rotulo.toLocaleUpperCase("pt-BR") : acha(Number(id)).rotulo) + "}")).join("\n") : "";
  async function lerTexto() { const v = texto.value.trim(); if (v.length < 15) return falha("Escreva ou cole o texto do documento."); if (texto.dataset.lido !== v) { await receber(await deTexto(v)); E.origem = "texto"; texto.dataset.lido = v; } return true; }
  function p0() {
    texto = null; const nome = el("input", { value: E.nome, placeholder: "Ex.: Contrato de honorários", oninput: () => { E.nome = nome.value; mexeu = true; } });
    const escrever = (v) => { texto = el("textarea.texto", { rows: 14, value: v || "", placeholder: "CONTRATO DE HONORÁRIOS\n\nCONTRATANTE: Maria da Silva, CPF 000.000.000-00…", oninput: () => { mexeu = true; } }); if (v) texto.dataset.lido = v.trim(); quadro.replaceChildren(campo("Texto do documento", texto, "Cole o texto pronto ou escreva aqui. A primeira linha vira o título. Linha toda em maiúsculas vira subtítulo."), el("div", el("button.liso", { onclick: () => { texto = null; E.d = null; E.campos = []; E.origem = ""; p0(); } }, "Prefiro enviar um Word"))); if (!v) texto.focus(); };
    const quadro = el("div.quadro"), solta = { ondragover: (e) => { e.preventDefault(); quadro.classList.add("solta"); }, ondragleave: () => quadro.classList.remove("solta"), ondrop: (e) => { e.preventDefault(); quadro.classList.remove("solta"); if (e.dataTransfer.files[0]) enviar(e.dataTransfer.files[0]); } }; Object.assign(quadro, solta);
    if (E.d && E.origem === "texto") escrever(emTexto());
    else if (E.d) { const ver = el("div.papel"); quadro.replaceChildren(el("div.recebido", el("div", el("b", E.arquivo || "Documento recebido"), el("p.dica", "Quer mudar alguma frase? Baixe o Word, mude no seu computador e envie de novo. As perguntas voltam marcadas."), el("div.acoes-l", el("button", { onclick: () => arq.click() }, "Enviar outro Word"), el("button", { onclick: baixarModelo }, "Baixar este Word"))), ver)); mostrar(E.d, ver, { valor: (id) => rot(acha(id)) }).catch(console.error); }
    else quadro.replaceChildren(el("div.duas", el("button.grande", { onclick: () => arq.click() }, el("b", "Enviar o Word"), el("span", "O contrato que você já usa, em arquivo do Word (.docx). Letra, logo e timbre ficam iguais.")), el("button.grande", { onclick: () => escrever("") }, el("b", "Escrever ou colar o texto"), el("span", "Para quem não tem o arquivo. O timbre você escolhe no próximo passo."))));
    corpo.replaceChildren(...[el("div.ed-dito", el("h3", "Qual é o documento?"), el("p", "Pode ser um que já está preenchido com os dados de um cliente. Você vai marcar o que muda no passo 3.")), quadro, campo("Nome do modelo", nome, "É o nome que a equipe vai ver na lista."), arq, o.modelo && el("div", apagar())].filter(Boolean));
  }
  async function baixarModelo() { const d = await abrir(await salvar(E.d)); trocarCampos(d, (id, g) => "{" + (g ? acha(id).rotulo.toLocaleUpperCase("pt-BR") : acha(id).rotulo) + "}"); baixar(await salvar(d, "blob"), (limpar(E.nome) || "modelo") + ".docx"); }
  const apagar = () => { const b = el("button.liso.perigo", { onclick: () => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Sim, apagar este modelo"; return; } o.apagar(); } }, "Apagar este modelo"); return b; };

  // ---------- 2. the letterhead ----------
  const porTimbre = async () => { await aplicarTimbre(E.d, E.timbre === "word" || !E.timbre ? null : E.timbre === "nenhum" ? "nenhum" : o.timbres().find((t) => t.id === E.timbre) || null); };
  async function p1() {
    const ver = el("div.papel"), lista = el("div.timbres", { role: "radiogroup", ariaLabel: "Timbre" }), tem = !trocado && temTimbre(E.d); if (!E.timbre) E.timbre = tem ? "word" : o.timbres().length ? o.timbres()[0].id : "nenhum";
    const pintar = async () => { await porTimbre(); await mostrar(E.d, ver, { valor: (id) => rot(acha(id)) }); };
    const linha = (v, t, s, x) => el("label.timbre", el("input", { type: "radio", name: "timbre", value: v, checked: E.timbre === v, onchange: () => { E.timbre = v; mexeu = true; pintar(); } }), x, el("span", el("b", t), el("small", s)));
    const mini = (t) => { const m = el("div.mini"); amostra(m, t).catch(console.error); return m; };
    const listar = () => lista.replaceChildren(...[tem && linha("word", "O timbre que já está no Word", "Sai igual ao arquivo que você enviou."), ...o.timbres().map((t) => linha(t.id, t.nome, t.tipo === "folha" ? "Folha timbrada" : "Montado aqui", mini(t))), linha("nenhum", "Sem timbre", "Folha branca.")].filter(Boolean));
    listar(); corpo.replaceChildren(el("div.lados", el("div.lado-a", el("div.ed-dito", el("h3", "Qual timbre vai no documento?"), el("p", "É o topo e o rodapé que aparecem em todas as páginas.")), lista, el("div", el("button", { onclick: async () => { const t = await criarTimbre(); if (!t) return; E.timbre = await o.guardarTimbre(t); mexeu = true; listar(); pintar(); } }, "Adicionar timbre"))), el("div.rolo", ver))); pintar().catch(console.error);
  }

  // ---------- 3. what changes ----------
  let vista = null, folha = null, painel = null;
  function p2() {
    folha = el(cel() ? "div.leitura" : "div.papel.marcavel"); painel = el("div.lado-a"); corpo.replaceChildren(el("div.lados", painel, el("div.rolo", folha))); folha.addEventListener("click", aoClicar); folha.addEventListener("mouseup", aoArrastar); return repintar();
  }
  async function repintar() {
    const y = corpo.scrollTop, sug = achados(E.d, E.fora), riscos = sug.map((s) => ({ p: s.p, de: s.de, ate: s.ate, c: "sug", k: s.k })); if (sel && sel.p) riscos.unshift({ p: sel.p, de: sel.de, ate: sel.ate, c: "sel", k: "sel" });
    const op = { valor: (id) => rot(acha(id)), riscos: sel && sel.p ? riscos.filter((r) => r.c === "sel" || r.p !== sel.p || r.ate <= sel.de || r.de >= sel.ate) : riscos }; pintarPainel(sug); if (cel()) vista = soTexto(E.d, folha, op); else { const r = await mostrar(E.d, folha, op); if (r) vista = r; } corpo.scrollTop = y;
  }
  const doTexto = (t) => paragrafos(E.d).find((p) => p.ts.some((x) => x.t === t));
  function pontoEm(no, off) { const s = no && (no.nodeType === 3 ? no.parentNode : no).closest("[data-t]"); if (!s || !folha.contains(s)) return null; const t = vista.ts[Number(s.dataset.t)], p = doTexto(t); return p ? { p, pos: p.ts.find((x) => x.t === t).de + Number(s.dataset.o) + off } : null; }
  let arrastou = 0;
  function aoArrastar() { const g = getSelection(); if (!g || g.isCollapsed || cel()) return; const a = pontoEm(g.anchorNode, g.anchorOffset), b = pontoEm(g.focusNode, g.focusOffset); if (!a || !b) return; if (a.p.p !== b.p.p) { g.removeAllRanges(); arrastou = Date.now(); recado("Selecione um pedaço de cada vez, na mesma frase."); return; } let de = Math.min(a.pos, b.pos), ate = Math.max(a.pos, b.pos); const s = a.p.texto; while (de < ate && /\s/.test(s[de])) de++; while (ate > de && /\s/.test(s[ate - 1])) ate--; for (const m of s.matchAll(PALAVRA)) { if (m.index < de && m.index + m[0].length > de) de = m.index; if (m.index < ate && m.index + m[0].length > ate) ate = m.index + m[0].length; } g.removeAllRanges(); arrastou = Date.now(); if (ate > de) escolher(a.p, de, ate); }
  function aoClicar(e) {
    if (Date.now() - arrastou < 80) return; const c = e.target.closest("[data-c]"); if (c) return abrirCampo(Number(c.dataset.c)); const r = e.target.closest("[data-r]"); if (r && r.dataset.r !== "sel" && !(sel && sel.p)) { const s = achados(E.d, E.fora).find((x) => x.k === r.dataset.r); if (s) return escolher(paragrafos(E.d).find((p) => p.p === s.p), s.de, s.ate, s); }
    const q = document.caretPositionFromPoint ? document.caretPositionFromPoint(e.clientX, e.clientY) : (() => { const x = document.caretRangeFromPoint(e.clientX, e.clientY); return x && { offsetNode: x.startContainer, offset: x.startOffset }; })(), a = q && pontoEm(q.offsetNode, q.offset); if (!a) { if (sel) { sel = form = null; repintar(); } return; }
    const m = [...a.p.texto.matchAll(PALAVRA)].find((x) => a.pos >= x.index && a.pos <= x.index + x[0].length); if (!m) return; let de = m.index, ate = de + m[0].length; if (sel && sel.p === a.p.p) { if (de >= sel.de && ate <= sel.ate) { sel = form = null; repintar(); return; } de = Math.min(de, sel.de); ate = Math.max(ate, sel.ate); } escolher(a.p, de, ate);
  }
  function escolher(p, de, ate, s) { const t = p.texto.slice(de, ate); if (/[⟦⟧]/.test(t)) { recado("Aí no meio já tem uma pergunta marcada. Escolha só o pedaço que falta."); return; } const tipo = s ? s.tipo : pareceCom(t); sel = { p: p.p, de, ate, texto: t }; form = { tipo, rotulo: s ? s.rotulo : TIPOS[tipo].p, extenso: extensoDe(tipo, t), livre: false, opcoes: tipo === "opcoes" ? [t] : [], aberto: !cel() }; if (E.campos.some((c) => c.rotulo === form.rotulo)) form.rotulo = nomeLivre(form.rotulo); repintar(); }
  const nomeLivre = (r) => { let n = 2; while (E.campos.some((c) => c.rotulo === r + " " + n)) n++; return r + " " + n; };
  function abrirCampo(id) { const c = acha(id); sel = { campo: id }; form = { ...c, opcoes: [...(c.opcoes || [])], aberto: true }; repintar(); }
  const soltar = () => { sel = form = null; repintar(); };

  const curto = (t) => (t.length > 46 ? t.slice(0, 44) + "…" : t);
  function pintarPainel(sug) {
    const negados = E.fora.size ? achados(E.d, new Set()).filter((s) => E.fora.has(s.k)) : []; // a "no" can always be taken back
    const conta = usados(E.d); E.campos = E.campos.filter((c) => conta.has(c.id)); const ordem = [...conta.keys()]; E.campos.sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id)); painel.className = "lado-a" + (sel ? " com-sel" : ""); if (form) { painel.replaceChildren(form.aberto ? ficha() : barra()); return; }
    painel.replaceChildren(...[el("div.ed-dito", el("h3", "O que muda de um cliente para outro?"), el("p", cel() ? "Toque em uma palavra do texto, como o nome do cliente. Para pegar mais de uma, toque também na última." : "Clique em uma palavra do documento, como o nome do cliente. Para pegar mais de uma, passe o mouse segurando por cima delas.")),
      sug.length > 0 && el("div.achei", el("b", sug.length === 1 ? "Achei 1 dado que costuma mudar" : "Achei " + sug.length + " dados que costumam mudar"), el("ul", sug.map((s) => el("li", el("div", el("span", curto(s.texto)), el("small", TIPOS[s.tipo].nome)), el("button", { onclick: () => { E.fora.add(s.k); repintar(); } }, "Não muda"), el("button.sim", { onclick: () => { marcarAchado(s.k); repintar(); } }, "Muda")))), sug.length > 1 && el("div", el("button.primary", { onclick: () => { for (const s of sug) marcarAchado(s.k); repintar(); recado("Pronto. Confira as perguntas criadas."); } }, "Todos mudam"))),
      negados.length > 0 && el("div.achei.negados", el("b", "Você disse que não muda"), el("ul", negados.map((s) => el("li", el("div", el("span", curto(s.texto)), el("small", TIPOS[s.tipo].nome)), el("button.sim", { onclick: () => { E.fora.delete(s.k); marcarAchado(s.k); falha(""); repintar(); } }, "Muda"))))),
      el("div.perg", el("b", "Perguntas deste modelo"), E.campos.length ? el("ul", E.campos.map((c) => el("li", el("button.linha", { onclick: () => abrirCampo(c.id) }, el("span", c.rotulo, el("small", TIPOS[c.tipo].nome + (conta.get(c.id) > 1 ? ", aparece " + conta.get(c.id) + " vezes" : ""))), el("em", "Mudar"))))) : el("p.dica", "Nenhuma ainda. O que você marcar aparece aqui e vira uma pergunta para quem for usar o modelo."))].filter(Boolean));
  }
  function marcarAchado(k) { const s = achados(E.d, E.fora).find((x) => x.k === k); if (!s) return; const r = E.campos.some((c) => c.rotulo === s.rotulo) ? nomeLivre(s.rotulo) : s.rotulo; criar({ tipo: s.tipo, rotulo: r, extenso: extensoDe(s.tipo, s.texto), livre: false }, s.texto); }
  function criar(c, t, onde) { const id = novoId(), l = achar(E.d, t); let n = l.length; if (onde && (t.length < 4 || !n)) { const p = paragrafos(E.d).find((x) => x.p === onde.p); marcar(E.d, [{ o: p, de: onde.de, ate: onde.ate }], id); n = 1; } else marcar(E.d, l, id); E.antes[id] = t; E.campos.push({ ...c, id }); mexeu = true; return n; }
  const barra = () => el("div.barra-sel", el("p", "“" + sel.texto + "”"), el("div.acoes-l", el("button", { onclick: soltar }, "Desfazer"), el("button.primary", { onclick: () => { form.aberto = true; repintar(); } }, "Isto muda")));
  function ficha() {
    const novo = !sel.campo, er = el("p.erro", { hidden: true, role: "alert" }), rotulo = el("input", { value: form.rotulo, placeholder: "Ex.: Profissão do cliente", oninput: () => { form.rotulo = rotulo.value; form.dele = true; } });
    const extra = el("div.extra"), pintar = () => extra.replaceChildren(...[form.tipo === "opcoes" && (() => { const t = el("textarea", { rows: 4, value: form.opcoes.join("\n"), oninput: () => { form.opcoes = t.value.split("\n"); } }); return campo("Opções", t, "Uma em cada linha. Exemplo: solteiro, casado, divorciado."); })(),
      form.tipo === "valor" && marca("Escrever também por extenso", form.extenso !== false, (v) => { form.extenso = v; }, "R$ 1.500,00 (mil e quinhentos reais)"), form.tipo === "data" && marca("Escrever o mês por extenso", !!form.extenso, (v) => { form.extenso = v; }, "05 de março de 2026"),
      form.tipo === "advogado" && !advogados().length && el("p.dica", "A lista vem de Ajustes, em Quem assina os documentos. Ainda não tem ninguém lá.")].filter(Boolean));
    const marca = (t, v, f, ex) => el("label.marca", el("input", { type: "checkbox", checked: v, onchange: (e) => f(e.target.checked) }), el("span", t, ex && el("small", ex)));
    const tipos = el("div.fichas", { role: "radiogroup", ariaLabel: "Tipo" }, Object.entries(TIPOS).map(([k, t]) => el("label", el("input", { type: "radio", name: "tipo", checked: form.tipo === k, onchange: () => { form.tipo = k; form.extenso = extensoDe(k, sel.texto || ""); if (novo && !form.dele) { const p = t.p; form.rotulo = p && E.campos.some((c) => c.rotulo === p) ? nomeLivre(p) : p; rotulo.value = form.rotulo; } if (k === "opcoes" && !form.opcoes.length && sel.texto) form.opcoes = [sel.texto]; pintar(); } }), el("span", t.nome)))); pintar();
    const usar = novo && E.campos.length > 0 && el("select", { onchange: () => { const id = Number(usar.value); if (!id) return; const p = paragrafos(E.d).find((x) => x.p === sel.p), l = sel.texto.length > 3 ? achar(E.d, sel.texto) : []; marcar(E.d, l.length ? l : [{ o: p, de: sel.de, ate: sel.ate }], id); mexeu = true; soltar(); } }, el("option", { value: "" }, "Não, é outra"), E.campos.map((c) => el("option", { value: c.id }, "Sim: " + c.rotulo)));
    const ok = () => { const r = rotulo.value.trim(), ops = form.opcoes.map((x) => x.trim()).filter(Boolean); if (!r) { er.textContent = "Escreva a pergunta."; er.hidden = false; rotulo.focus(); return; } if (E.campos.some((c) => c.id !== sel.campo && c.rotulo.toLowerCase() === r.toLowerCase())) { er.textContent = "Já existe uma pergunta com esse nome."; er.hidden = false; rotulo.focus(); return; } if (form.tipo === "opcoes" && ops.length < 2) { er.textContent = "Escreva pelo menos duas opções, uma em cada linha."; er.hidden = false; return; }
      const c = { tipo: form.tipo, rotulo: r, extenso: form.extenso, livre: form.livre, ...(form.tipo === "opcoes" ? { opcoes: ops } : {}) }; if (novo) { const n = criar(c, sel.texto, sel); if (n > 1) recado("Marquei nos " + n + " lugares em que aparece."); } else { const i = E.campos.findIndex((x) => x.id === sel.campo); E.campos[i] = { ...c, id: sel.campo }; delete valores[sel.campo]; mexeu = true; } soltar(); };
    return el("form.ficha", { noValidate: true, onsubmit: (e) => { e.preventDefault(); ok(); } }, el("p.trecho", novo ? "“" + sel.texto + "”" : "Pergunta: " + acha(sel.campo).rotulo), usar && campo("É a mesma coisa de uma pergunta que já existe?", usar), el("fieldset.escolha", el("legend", "O que é isso?"), tipos), extra, campo("Pergunta que a equipe vai ver", rotulo), marca("Pode ficar em branco", form.livre, (v) => { form.livre = v; }), er,
      el("div.acoes-l", el("button.primary", { type: "submit" }, novo ? "Criar pergunta" : "Salvar pergunta"), el("button", { onclick: soltar }, "Cancelar"), !novo && el("button.liso.perigo", { onclick: () => { const id = sel.campo, v = E.antes[id] || acha(id).rotulo; trocarCampos(E.d, (x, g) => (x === id ? (g ? v.toLocaleUpperCase("pt-BR") : v) : null)); mexeu = true; soltar(); } }, "Não muda mais")));
  }

  // ---------- 4. trying it out ----------
  function p3() {
    const ver = el("div.papel"), pintar = () => mostrar(E.d, ver, { valor: (id) => { const c = acha(id), v = escrito(c, valores[id]); return v ? { t: v, c: "campo" } : rot(c); } }).catch(console.error);
    corpo.replaceChildren(el("div.lados", el("div.lado-a", el("div.ed-dito", el("h3", "Teste antes de salvar"), el("p", "É isto que a equipe vai ver. Os dados são inventados: mude e veja no documento.")), formulario(E.campos, valores, pintar)), el("div.rolo", ver))); pintar();
  }
  async function fim() { const b = $("ed-ir"); b.disabled = true; b.textContent = "Salvando…"; try { await o.guardar({ nome: E.nome.trim(), campos: E.campos, timbre: E.timbre, origem: E.origem, arquivo: E.arquivo || "" }, await salvar(E.d)); } catch (e) { console.error(e); b.disabled = false; b.textContent = "Salvar modelo"; falha(e.code === "permission-denied" ? "Você não tem permissão para salvar modelos." : "Não consegui salvar. Tente de novo."); } }
  return (async () => { if (o.bytes) { E.d = await abrirModelo(o.bytes, E.timbre); } await ir(0); })();
}
