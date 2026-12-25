// What every screen needs to know about a case ("caso"). The storage still calls them "custodias", so nothing saved is lost.
// What changes from one area to another: the name of the subject and of the other side, the questions that only make sense
// there ("campos"), who else can hire ("outro") and the words for the result. A field left out is not shown.
const PARENTES = ["Mãe", "Pai", "Esposa", "Marido", "Companheira", "Companheiro", "Filho(a)", "Irmão(ã)", "Avó", "Avô", "Tio(a)", "Primo(a)", "Amigo(a)"];
const familiar = { nome: "Quem contratou", lig: "Parentesco", ex: "Ex.: Mãe", lista: PARENTES }, empresa = { nome: "Quem responde pela empresa", lig: "Cargo", ex: "Ex.: Sócia", lista: ["Sócio(a)", "Diretor(a)", "Gerente", "RH", "Financeiro"] };
const COMUM = { assunto: "Assunto", varios: "Assuntos mais comuns", ex: "", contra: "Parte contrária", forum: "Ex.: 2ª Vara Cível de Vitória", campos: [], evento: "Próxima audiência", res: {} };
const POR_AREA = {
  "Administrativo": { ex: "Ex.: Concurso público, servidor", contra: "Órgão público", forum: "Ex.: Vara da Fazenda Pública", campos: [["adm", "Nº do processo administrativo"]] },
  "Bancário": { ex: "Ex.: Juros abusivos", contra: "Banco", campos: [["contrato", "Nº do contrato"], ["divida", "Valor discutido (R$)"]] },
  "Cível": { ex: "Ex.: Cobrança, indenização", campos: [["causa", "Valor da causa (R$)"]] },
  "Consumidor": { ex: "Ex.: Nome negativado, produto com defeito", contra: "Empresa reclamada", forum: "Ex.: Juizado Especial da Serra", campos: [["causa", "Valor pedido (R$)"]] },
  "Criminal": { assunto: "Crime", varios: "Crimes mais comuns", ex: "Ex.: Furto (art. 155)", contra: "", forum: "Ex.: Vara Criminal de Vitória", evento: "Próxima audiência", campos: [["situacao", "Situação do cliente", ["Solto(a)", "Preso(a)", "Prisão domiciliar", "Tornozeleira"]], ["local", "Onde está preso(a)", null, "situacao", "Preso(a)"]], outro: familiar, recado: "Recado do familiar",
    res: { ganhou: "Solto ou absolvido", acordo: "Acordo (ANPP)", perdeu: "Preso ou condenado" } },
  "Empresarial": { ex: "Ex.: Contrato social, recuperação", forum: "Ex.: Vara Empresarial de Vitória", campos: [["cnpj", "CNPJ do cliente"], ["causa", "Valor da causa (R$)"]], outro: empresa },
  "Família e sucessões": { ex: "Ex.: Divórcio, pensão, inventário", contra: "Outra parte", forum: "Ex.: 1ª Vara de Família da Serra", campos: [["filhos", "Filhos menores", null, "", "", "Nome e idade"], ["bens", "Bens a dividir", null, "", "", "Ex.: Casa e carro"]], outro: familiar },
  "Imobiliário": { ex: "Ex.: Despejo, usucapião", campos: [["imovel", "Endereço do imóvel"], ["causa", "Valor da causa (R$)"]] },
  "Previdenciário": { assunto: "Benefício", varios: "Benefícios mais comuns", ex: "Ex.: Aposentadoria, BPC", contra: "", forum: "Ex.: Justiça Federal de Vitória", evento: "Próxima perícia ou audiência", campos: [["inss", "Pedido no INSS", ["Ainda não pediu", "Em análise", "Negado", "Concedido", "Cortado"]], ["nb", "Nº do benefício"]], outro: familiar, res: { ganhou: "Benefício concedido", perdeu: "Benefício negado" } },
  "Trabalhista": { ex: "Ex.: Horas extras, rescisão", contra: "Outra parte", forum: "Ex.: 3ª Vara do Trabalho de Vitória", campos: [["lado", "O cliente é", ["Empregado(a)", "Empresa"]], ["funcao", "Função"], ["entrada", "Entrou no emprego em", "data"], ["saida", "Saiu do emprego em", "data"]] },
  "Tributário": { ex: "Ex.: ICMS, IPTU, execução fiscal", contra: "Quem está cobrando", forum: "Ex.: Vara da Fazenda Pública", campos: [["divida", "Valor da dívida (R$)"], ["cda", "Nº da dívida ativa (CDA)"]], outro: empresa },
  "Outra": {},
};
export const AREAS = Object.keys(POR_AREA);
export const daArea = (a) => ({ ...COMUM, ...(POR_AREA[a] || {}) });
// The office picks its areas in Ajustes. None picked = all of them. "atual" keeps the area of an old case on the list.
export const areasDo = (esc, atual) => { const l = (esc && esc.areas) || []; return l.length ? AREAS.filter((a) => l.includes(a) || a === atual) : AREAS; };
const RESULTADOS = { "": ["Em andamento", ""], ganhou: ["Ganhou", "ok"], acordo: ["Acordo", "ok"], perdeu: ["Perdeu", "bad"], concluido: ["Concluído", "mute"] };
export const textoResultado = (c) => daArea(c.area).res[c.resultado] || (RESULTADOS[c.resultado] || RESULTADOS[""])[0];
export const corResultado = (c) => (RESULTADOS[c.resultado] || RESULTADOS[""])[1];

// Records from before "área" existed used other words for the result and the payment. They are read as today's words.
export function normal(c) {
  if (c.area !== undefined) return c;
  const ant = c.pagamentoAntecipado, solto = c.resultado === "alvara";
  return Object.assign({}, c, { area: "Criminal", resultado: solto ? "ganhou" : c.resultado === "presa" ? "perdeu" : "", semAudiencia: !!c.saiuManifestacao, audienciaMarcada: !!c.audienciaMarcada && !c.saiuManifestacao,
    pagamento: ant === "avista" ? "pago" : ant === "parcelado" ? "parcelado" : solto ? c.pagamento || "pendente" : "exito" });
}

// Instalments: total = valor; paid so far = valorPago; quitado when paid >= total.
export function parc(c) {
  const total = Number(c.valor) || 0, vezes = Number(c.parcelasTotal) || 0, pago = Number(c.valorPago) || 0;
  const valorParcela = vezes ? total / vezes : 0;
  const pagas = valorParcela ? Math.min(vezes, Math.floor((pago + 0.005) / valorParcela)) : 0;
  return { total, vezes, pago, valorParcela, pagas, falta: Math.max(0, total - pago), quitado: total > 0 && pago >= total - 0.005 };
}
export const ganhou = (c) => c.resultado === "ganhou" || c.resultado === "acordo";
export const parcelado = (c) => c.pagamento === "parcelado";
export const pagou = (c) => c.pagamento === "pago" || (parcelado(c) && parc(c).quitado);
// "exito" = the client only pays if the case is won, so until then nothing is owed.
export const devePagar = (c) => c.pagamento !== "exito" || ganhou(c);
export const pendente = (c) => devePagar(c) && !pagou(c);
const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// [colour, text] of the payment tag, or null when there is nothing to say
export function etiquetaPagamento(c) {
  if (!devePagar(c)) return ["info", "Só paga se ganhar"];
  if (parcelado(c)) { const p = parc(c); return p.quitado ? ["ok", "Parcelado · quitado"] : ["warn", "Parcelado" + (p.vezes ? " " + p.pagas + "/" + p.vezes : "") + (p.total ? " · falta " + BRL.format(p.falta) : "")]; }
  return pagou(c) ? ["ok", "Pago"] : Number(c.valor) > 0 || c.pagamento === "exito" ? ["warn", "Pagamento pendente"] : null;
}
