// What every screen needs to know about a case ("caso"). The storage still calls them "custodias", so nothing saved is lost.
// What changes from one area to another: the name of the subject and of the other side, the questions that only make sense
// there ("campos"), who else can hire ("outro") and the words for the result. A field left out is not shown.
const PARENTES = ["Mãe", "Pai", "Esposa", "Marido", "Companheira", "Companheiro", "Filho(a)", "Irmão(ã)", "Avó", "Avô", "Tio(a)", "Primo(a)", "Amigo(a)"];
const familiar = { nome: "Quem contratou", lig: "Parentesco", ex: "Ex.: Mãe", lista: PARENTES }, empresa = { nome: "Quem responde pela empresa", lig: "Cargo", ex: "Ex.: Sócia", lista: ["Sócio(a)", "Diretor(a)", "Gerente", "RH", "Financeiro"] };
// fora = stages before (or without) going to court: no case number, court or hearing is asked there. NA_JUSTICA = the ones after.
// auds = kinds of hearing. semAud = areas decided on documents, where having no hearing is the usual.
const NA_JUSTICA = ["Na Justiça", "Em recurso", "Execução da sentença"];
const COMUM = { assunto: "Assunto", varios: "Assuntos mais comuns", ex: "", contra: "Parte contrária", exContra: "", forum: "Ex.: 2ª Vara Cível de Vitória", campos: [], evento: "Próxima audiência", res: {}, fora: ["Ainda não entrou na Justiça", "Tentando acordo"], auds: ["Conciliação", "Instrução (testemunhas)"] };
const POR_AREA = {
  "Administrativo": { ex: "Ex.: Concurso público, multa, licitação", contra: "Órgão público", exContra: "Ex.: Prefeitura da Serra", forum: "Ex.: Vara da Fazenda Pública", fora: ["Ainda não entrou na Justiça", "Defesa no próprio órgão"], semAud: true, campos: [["adm", "Nº do processo administrativo"]] },
  "Bancário": { ex: "Ex.: Juros abusivos, superendividamento", contra: "Banco", fora: ["Ainda não entrou na Justiça", "Negociando com o banco"], semAud: true, campos: [["contrato", "Nº do contrato"], ["divida", "Valor discutido (R$)"]] },
  "Cível": { ex: "Ex.: Cobrança, indenização", campos: [["causa", "Valor da causa (R$)"]] },
  "Consumidor": { ex: "Ex.: Nome negativado, produto com defeito", contra: "Empresa reclamada", forum: "Ex.: Juizado Especial da Serra", fora: ["Ainda não entrou na Justiça", "Reclamação no Procon"], campos: [["causa", "Valor pedido (R$)"]] },
  // Criminal is the custody hearing: its own form, words and rules ("custodia").
  "Criminal": { custodia: true, assunto: "Crime cometido", varios: "Crimes mais comuns", ex: "Ex.: Tráfico (art. 33)", contra: "", forum: "Ex.: Fórum de Vitória", outro: { ...familiar, nome: "Contratante", lista: [...PARENTES, "O próprio autuado"] }, recado: "Recado do familiar",
    res: { "": "Aguardando", ganhou: "Recebeu alvará", perdeu: "Ficou preso" } },
  "Empresarial": { ex: "Ex.: Contrato social, recuperação", forum: "Ex.: Vara Empresarial de Vitória", fora: ["Consultoria ou contrato", "Tentando acordo", "Ainda não entrou na Justiça"], semAud: true, campos: [["cnpj", "CNPJ do cliente"], ["causa", "Valor da causa (R$)"]], outro: empresa },
  "Família e sucessões": { ex: "Ex.: Divórcio, pensão, inventário", contra: "Outra parte ou herdeiros", forum: "Ex.: 1ª Vara de Família da Serra", fora: ["Ainda não entrou na Justiça", "No cartório"], auds: ["Conciliação ou mediação", "Instrução (testemunhas)"], campos: [["filhos", "Filhos menores", null, "", "", "Nome e idade"], ["bens", "Bens a dividir", null, "", "", "Ex.: Casa e carro"]], outro: familiar },
  "Imobiliário": { ex: "Ex.: Despejo, usucapião", fora: ["Ainda não entrou na Justiça", "Tentando acordo", "No cartório"], auds: ["Conciliação", "Justificação (liminar)", "Instrução (testemunhas)"], campos: [["imovel", "Endereço do imóvel"], ["causa", "Valor da causa (R$)"]] },
  "Previdenciário": { assunto: "Benefício", varios: "Benefícios mais comuns", ex: "Ex.: Aposentadoria, BPC", contra: "", forum: "Ex.: Justiça Federal de Vitória", evento: "Próxima perícia ou audiência", sempreEvento: true, fora: ["Juntando documentos", "Pedido em análise no INSS", "Negado pelo INSS", "Recurso no INSS"], auds: ["Perícia médica", "Avaliação social", "Audiência (testemunhas)"], campos: [["der", "Dia do pedido no INSS", "data"], ["nb", "Nº do benefício"]], outro: familiar, res: { ganhou: "Benefício concedido", acordo: "Acordo com o INSS", perdeu: "Benefício negado" } },
  "Trabalhista": { ex: "Ex.: Horas extras, rescisão", contra: "Outra parte", exContra: "Empresa ou empregado", forum: "Ex.: 3ª Vara do Trabalho de Vitória", auds: ["Una (tudo no mesmo dia)", "Inicial", "Instrução (testemunhas)", "Conciliação"], campos: [["lado", "O cliente é", ["Empregado(a)", "Empresa"]], ["funcao", "Função"], ["entrada", "Entrou no emprego em", "data"], ["saida", "Saiu do emprego em", "data"], ["salario", "Último salário (R$)"]] },
  "Tributário": { ex: "Ex.: ICMS, IPTU, execução fiscal", contra: "Órgão que cobra", exContra: "Ex.: Receita Federal, prefeitura", forum: "Ex.: Vara da Fazenda Pública", fora: ["Ainda não entrou na Justiça", "Defesa no próprio órgão"], semAud: true, campos: [["divida", "Valor da dívida (R$)"], ["cda", "Nº da dívida ativa (CDA)"]], outro: empresa, res: { acordo: "Acordo ou parcelamento" } },
  "Outra": {},
};
export const fasesDe = (A) => [...A.fora, ...NA_JUSTICA];
export const foraDaJustica = (c) => c.area !== "Criminal" && daArea(c.area).fora.includes(c.fase);
// "Perícia" or "Audiência", as the lawyer calls that appointment
export const palavraEvento = (c) => (/^(Perícia|Avaliação)/.test(c.tipoAud || "") ? "Perícia" : "Audiência");
export const AREAS = Object.keys(POR_AREA);
export const daArea = (a) => ({ ...COMUM, ...(POR_AREA[a] || {}) });
// The office picks its areas in Ajustes. None picked = all of them. "atual" keeps the area of an old case on the list.
export const areasDo = (esc, atual) => { const l = (esc && esc.areas) || []; return l.length ? AREAS.filter((a) => l.includes(a) || a === atual) : AREAS; };
const RESULTADOS = { "": ["Em andamento", ""], ganhou: ["Ganhou", "ok"], acordo: ["Acordo", "ok"], perdeu: ["Perdeu", "bad"], concluido: ["Concluído", "mute"] };
export const textoResultado = (c) => daArea(c.area).res[c.resultado] || (RESULTADOS[c.resultado] || RESULTADOS[""])[0];
export const corResultado = (c) => (RESULTADOS[c.resultado] || RESULTADOS[""])[1];

// Records from before "área" existed used other words for the result and the payment. They are read as today's words.
export const custodia = (c) => c.area === "Criminal";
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
  if (!devePagar(c)) return custodia(c) ? null : ["info", "Só paga se ganhar"];
  if (c.pagamentoAntecipado === "avista") return ["ok", "Pagamento antecipado"];
  const nome = c.pagamentoAntecipado === "parcelado" ? "Antecipado · parcelado" : "Parcelado";
  if (parcelado(c)) { const p = parc(c); return p.quitado ? ["ok", nome + " · quitado"] : ["warn", nome + (p.vezes ? " " + p.pagas + "/" + p.vezes : "") + (p.total ? " · falta " + BRL.format(p.falta) : "")]; }
  return pagou(c) ? ["ok", "Pago"] : Number(c.valor) > 0 || c.pagamento === "exito" ? ["warn", "Pagamento pendente"] : null;
}
