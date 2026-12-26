// "Meus dados": what the system keeps about whoever is signed in, a copy to take away and the way to have it all erased.
import * as servidor from "./nuvem/servidor.js";
import { situacao, planoDe, dataBr, hoje, quando, ESPERA, SUPORTE } from "./nuvem/plano.js";
import { normal, daArea, textoResultado, etiquetaPagamento } from "./custodias/casos.js";

const real = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || "") ? dataBr(s.slice(0, 10)) : s || "");
const FORMA = { cartao: "Cartão de crédito", pix: "Pix" };
const qtd = (n, um, varios) => n + " " + (n === 1 ? um : varios);
const limpo = (n) => String(n || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "").slice(0, 80) || "sem nome";
const semPeso = (d) => JSON.parse(JSON.stringify(d, (k, v) => (k === "b64" || k === "thumb" ? undefined : v)));

// ---------- the copy ----------
// Each section: title and a list of cards; each card: name and [label, value] pairs. Empty values are left out.
function secoes(d) {
  const e = d.escritorio, a = d.assinatura || {}, de = (k) => d.itens[k] || [], p = e.pix || {}, casos = de("custodias").map((c) => ({ ...normal(c), id: c.id, arquivos: c.arquivos }));
  return [
    ["Escritório", [[e.nome, [["Cidade", [e.cidade, e.uf].filter(Boolean).join("/")], ["Telefone", e.telefone], ["E-mail", e.email], ["Áreas", (e.areas || []).join(", ")], ["Quem assina", (e.advogados || []).map((x) => x.nome + ", OAB/" + x.uf + " " + x.num).join("; ")], ["Chave Pix", p.chave], ["Quem recebe o Pix", p.nome]]]]],
    ["Assinatura", [["Plano " + planoDe(a).nome, [["Contato", a.telefone], ["Cliente desde", dia(a.desde)], ["Forma de pagamento", FORMA[a.forma]], ["Pagamentos", (a.pagamentos || []).map((x) => dia(x.em) + ": " + real(x.valor)).join("; ")]]]]],
    ["Equipe", d.equipe.map((x) => [x.nome, [["E-mail", x.email], ["Função", funcaoDe(x)], ["Último acesso", x.entrou && quando(x.entrou)]]])],
    ["Casos", casos.map((c) => { const A = daArea(c.area), et = etiquetaPagamento(c); return [c.autuado, [["Área", c.area], [A.assunto, c.crime], ["Nº do processo", c.numeroProcesso], ["Onde corre", c.forum], ["Estado", c.estado], ["Fase", c.fase], [A.contra || "Parte contrária", c.contraria], [c.tipoAud || "Audiência", c.dataAudiencia && dia(c.dataAudiencia) + (c.horaAudiencia ? " às " + c.horaAudiencia : "")], ["Link da audiência", c.linkAudiencia],
      ...A.campos.map(([k, n]) => [n, dia((c.extras || {})[k])]), [(A.outro || {}).nome || "Contratante", c.contratanteNome && c.contratanteNome + (c.parentesco ? " (" + c.parentesco + ")" : "")], ["Telefone", c.telefone], ["Valor", c.valor > 0 && real(c.valor)], ["Pagamento", et && et[1]], ["Resultado", textoResultado(c)], ["Observação", c.observacao], ["Recado", c.recado], ["Cadastrado em", dia(c.criadoEm)], ["Arquivos", (c.arquivos || []).map((x) => x.nome).join("; ")]]]; })],
    ["Prazos", de("prazos").map((x) => [x.titulo, [["Último dia", dia(x.dia)], ["Cliente", x.cliente], ["Quem faz", x.responsavel], ["Processo", x.processo], ["Observação", x.obs], ["Cumprido em", dia(x.cumprido)]]])],
    ["Agenda", de("compromissos").map((x) => [x.titulo, [["Dia", dia(x.dia) + (x.hora ? " às " + x.hora : "")], ["Observação", x.obs], ["Quem marcou", x.criadoPorNome]]])],
    ["Cobranças", de("contratos").map((x) => [x.cliente, [["Contratante", x.contratante && x.contratante + (x.parentesco ? " (" + x.parentesco + ")" : "")], ["Processo", x.processo], ["Telefone", x.telefone], ["Valor total", real(x.valorTotal)], ["Entrada", x.valorEntrada > 0 && real(x.valorEntrada) + " em " + dia(x.dataEntrada)], ["Já pago antes", x.valorJaPago > 0 && real(x.valorJaPago)], ["Parcelas", x.parcelas + " de " + real(x.valorParcela)], ["Primeiro vencimento", dia(x.primeiroVencimento)], ["Pagas", Object.entries(x.pagas || {}).map(([n, q]) => (n === "0" ? "entrada" : n + "ª") + " em " + dia(q)).join("; ")], ["Observação", x.observacao]]])],
    ["Modelos de contrato", de("modelos").map((x) => [x.nome, [["Feito por", x.por], ["Em", dia(x.em)]]])],
  ].filter(([, l]) => l.length);
}
function folha(d) { // a page that opens in any browser; everything the office typed goes in as text, never as code
  const doc = document.implementation.createHTMLDocument("Dados de " + d.escritorio.nome), n = (t, x, ...f) => { const e = doc.createElement(t); if (x != null) e.textContent = x; e.append(...f); return e; };
  doc.documentElement.lang = "pt-BR"; const m = doc.createElement("meta"); m.setAttribute("charset", "utf-8"); doc.head.prepend(m); const v = doc.createElement("meta"); v.name = "viewport"; v.content = "width=device-width, initial-scale=1";
  doc.head.append(v, n("style", "body{margin:0 auto;max-width:860px;padding:32px 20px 60px;background:#171717;color:#f1f1f1;font:16px/1.5 system-ui,sans-serif}h1{font-size:28px;margin:0}h2{font-size:21px;margin:44px 0 0}h3{font-size:17px;margin:0 0 8px}section>div{border-top:1px solid #383838;padding:18px 0;margin-top:14px}section>div+div{margin-top:0}dl{margin:0;display:grid;grid-template-columns:190px 1fr;gap:4px 16px}dt,p{color:#a8a8a8}dd{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}@media(max-width:600px){dl{display:block}dd{margin-bottom:8px}}@media print{body{background:none;color:#000}dt,p{color:#444}}"));
  doc.body.append(n("h1", "Dados de " + d.escritorio.nome), n("p", "Cópia feita pelo TogaLive em " + quando(Date.now()) + "."),
    ...secoes(d).map(([t, l]) => n("section", null, n("h2", t), ...l.map(([nome, c]) => n("div", null, n("h3", nome), n("dl", null, ...c.filter(([, x]) => x).flatMap(([a, b]) => [n("dt", a), n("dd", String(b))])))))));
  return "<!doctype html>\n" + doc.documentElement.outerHTML;
}
const script = (src) => new Promise((ok, erro) => { if (window.JSZip) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = erro; document.head.append(s); });
async function montar() {
  const [d] = await Promise.all([servidor.copiaDosDados(), script(new URL("documentos/lib/jszip.min.js", import.meta.url).href)]);
  const z = new window.JSZip(), usados = new Set(), por = (pasta, nome, b64) => { const i = nome.lastIndexOf("."), [a, f] = i > 0 ? [nome.slice(0, i), nome.slice(i)] : [nome, ""]; let c = pasta + nome, k = 2; while (usados.has(c.toLowerCase())) c = pasta + a + " " + k++ + f; usados.add(c.toLowerCase()); z.file(c, b64, { base64: true }); };
  z.file("Abra aqui.html", folha(d)); z.file("dados.json", JSON.stringify(semPeso(d), null, 2));
  for (const c of d.itens.custodias || []) for (const x of c.arquivos || []) por("Arquivos dos casos/" + limpo(c.autuado) + "/", limpo(x.nome), x.b64);
  for (const m of d.itens.modelos || []) if (m.b64) por("Modelos de contrato/", limpo(m.nome) + ".docx", m.b64);
  const l = /^data:image\/(png|jpeg);base64,(.+)$/.exec(d.escritorio.logo || ""); if (l) por("", "Logo." + (l[1] === "png" ? "png" : "jpg"), l[2]);
  return { nome: "Dados " + limpo(d.escritorio.nome) + " " + hoje() + ".zip", blob: await z.generateAsync({ type: "blob", compression: "DEFLATE" }) };
}

export const funcaoDe = (p) => ({ dono: "Contratou o sistema", admin: "Administra o escritório" }[p.papel] || { advogado: "Advogado(a)", assistente: "Assistente", secretaria: "Assistente", estagio: "Estagiário(a)" }[p.funcao] || "Equipe");

// ---------- the page ----------
export function criarDados({ el, cabeca, campo, dialogo, recado, falhou, estado, sair, abrir }) {
  const lista = (l) => el("dl.dados", l.filter(([, v]) => v).map(([a, b]) => el("div", el("dt", a), el("dd", b))));
  async function baixar(b) {
    const t = b.textContent; b.disabled = true; b.textContent = "Preparando a cópia…";
    try { const { nome, blob } = await montar(), a = el("a", { href: URL.createObjectURL(blob), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); recado("Cópia baixada."); }
    catch (e) { console.error(e); recado("Não consegui preparar a cópia. Tente de novo."); }
    b.disabled = false; b.textContent = t;
  }
  function confirmar({ titulo, linhas, botao, fazer }) { // the box has to be ticked: nobody erases by a stray tap
    const certo = el("input", { type: "checkbox" }), er = el("p.erro", { hidden: true, role: "alert" }), ir = el("button.perigo", { type: "submit" }, botao);
    const d = dialogo(el("form", { noValidate: true, onsubmit: async (e) => { e.preventDefault(); if (!certo.checked) { er.textContent = "Marque a caixa para continuar."; er.hidden = false; certo.focus(); return; } ir.disabled = true; try { await fazer(d); } catch (x) { ir.disabled = false; falhou(x); } } },
      el("h2", titulo), el("ul.explica", linhas.map((x) => el("li", x))), el("label.opcao", certo, el("span", "Entendi e quero continuar.")), er, el("div.acoes", el("button", { onclick: () => d.close() }, "Voltar"), ir)));
  }
  // after asking, the page goes back to the top, where the notice is
  const pedir = () => confirmar({ titulo: "Pedir a exclusão do escritório?", botao: "Pedir a exclusão", linhas: ["Em " + ESPERA + " dias, apagamos os casos, arquivos, prazos, cobranças, contratos e o acesso de toda a equipe.", "Até lá tudo continua funcionando, e você pode desistir.", "A assinatura é cancelada agora. Não cobramos mais nada.", "Depois de apagar, não dá para recuperar. Baixe a sua cópia antes.", "Só os registros de pagamento e de acesso ficam, porque a lei obriga."],
    fazer: async (d) => { await servidor.pedirExclusao(true); d.close(); recado("Pedido feito."); setTimeout(() => (document.getElementById("palco").scrollTop = 0), 150); } });
  const apagarMinha = () => confirmar({ titulo: "Apagar a sua conta?", botao: "Apagar a minha conta", linhas: ["Apagamos o seu nome, e-mail, foto e avisos agora, e você sai do escritório.", "Os casos e prazos que você cadastrou continuam com o escritório.", "Para voltar, o escritório precisa chamar você de novo."],
    fazer: async (d) => { await sair(() => servidor.apagarMinhaConta()); d.close(); recado("A sua conta foi apagada."); } });

  function pagina() {
    const { eu, esc, ass, equipe } = estado(), dono = eu.papel === "dono", conta = el("div");
    const pessoa = el("div.bloco", el("h2", "Sobre você"), lista([["Nome", eu.nome], ["E-mail", eu.email], ["Função", funcaoDe(eu)], ["WhatsApp", dono && ass.telefone], ["Na equipe desde", dia(eu.criadoEm)], ["Último acesso", eu.entrou && quando(eu.entrou)], ["Avisos no Telegram", eu.telegram && "Ligados"], ["Aceitou os termos em", eu.aceite && quando(eu.aceite.em)]]),
      el("p", "Dúvida ou pedido sobre os seus dados? Escreva para ", el("a.link", { href: "mailto:" + SUPORTE.email + "?subject=" + encodeURIComponent("Meus dados") }, SUPORTE.email), ". Respondemos em até 15 dias."));
    if (!dono) return [cabeca("Meus dados", "O que o TogaLive guarda sobre você."), pessoa,
      el("div.bloco", el("h2", "Apagar a minha conta"), el("p", "Você sai do escritório, e os seus dados são apagados."), el("div.acoes", el("button.perigo", { onclick: apagarMinha }, "Apagar a minha conta")))];
    servidor.contarDados().then((n) => conta.replaceChildren(lista([["Pessoas", String(equipe.length)], ["Casos", String(n.custodias)], ["Arquivos dos casos", String(n.arquivos)], ["Prazos", String(n.prazos)], ["Compromissos", String(n.compromissos)], ["Cobranças", String(n.contratos)], ["Modelos de contrato", String(n.modelos)], ["Pagamentos", String(ass.pagamentos.length)]])), (e) => { console.error(e); conta.replaceChildren(el("p.dica", "Não consegui contar agora. Abra esta página de novo.")); });
    const bt = el("button.prim", { onclick: () => baixar(bt) }, "Baixar cópia dos dados");
    return [cabeca("Meus dados", "O que o TogaLive guarda sobre você e o escritório."),
      ass.apagarEm && el("div.bloco.vai-apagar", el("h2", "Tudo será apagado em " + dataBr(ass.apagarEm)), el("p", "Até lá o escritório " + (situacao(ass).liberado ? "continua funcionando" : "continua guardado") + ". Se mudar de ideia, é só desistir."), el("div.acoes", el("button.prim", { onclick: () => servidor.pedirExclusao(false).then(() => recado("Pronto. Nada será apagado."), falhou) }, "Desistir da exclusão"))),
      pessoa,
      el("div.bloco", el("h2", esc.nome), conta, el("p", "A cópia vem em um arquivo ZIP, com uma página fácil de ler e os arquivos dos casos."), el("div.acoes", bt, situacao(ass).liberado && el("button", { onclick: () => abrir("ajustes") }, "Corrigir dados do escritório"))),
      !ass.apagarEm && el("div.bloco", el("h2", "Excluir o escritório"), el("p", "Apagamos tudo " + qtd(ESPERA, "dia", "dias") + " depois do pedido. Até lá, você pode desistir."), el("div.acoes", el("button.perigo", { onclick: pedir }, "Pedir a exclusão"))),
      ass.apagarEm && el("div.bloco.so-teste", el("h2", "Só para testar"), el("p", "Veja o que acontece quando chega o dia."), el("div.acoes", el("button", { onclick: () => sair(() => servidor.simular("apaga")).then(() => recado("Tudo foi apagado."), falhou) }, "Chegou o dia de apagar"))),
    ].filter(Boolean);
  }
  return { pagina };
}
