// TEST MODE stand-in for the automatic service (in the real system: Cloudflare + Asaas). It opens the office when the
// payment is confirmed, renews, blocks and unblocks by itself. Screens only ask; they never write a subscription.
import { ler, gravar, listar, varrer } from "./banco.js";
import { PLANOS, DIAS_TESTE, ESPERA, diferenca, iso, qualPlano, planoDe, foneBr, hoje, somaDias, maisUmMes, situacao } from "./plano.js";
import { getAuth } from "./firebase-auth.js";
const eu = () => getAuth().currentUser;
const erro = (m) => { throw new Error(m); };
async function meuEscritorio() { const u = eu(), a = u && await ler("acessos/" + u.email); if (!a || a.papel !== "dono") erro("Só quem contratou pode mexer na assinatura."); return a.escritorio; }

export async function contratar({ escritorio, nome, telefone, cidade, uf, plano }) { // always a credit card and always starts on the free trial
  const u = eu(); if (!u) erro("Entre primeiro."); if (await ler("acessos/" + u.email)) erro("Este e-mail já está em um escritório.");
  const id = "e" + crypto.randomUUID().replace(/-/g, "").slice(0, 18), h = hoje(), fim = new Date(Date.now() + DIAS_TESTE * 864e5);
  await gravar("escritorios/" + id, { nome: escritorio, dono: u.email, cidade, uf, logo: "", telefone: "", email: u.email, pix: null, advogados: [], criadoEm: new Date().toISOString() });
  await gravar("assinaturas/" + id, { telefone: foneBr(telefone || ""), plano: qualPlano(plano), forma: "cartao", teste: true, testeAte: fim.toISOString(), dia: fim.getDate(), desde: h, proxima: iso(fim), cancelada: false, travada: false, recusado: false, pagamentos: [] });
  await gravar("acessos/" + u.email, { email: u.email, nome, escritorio: id, papel: "dono", pode: {}, entrou: new Date().toISOString(), criadoEm: new Date().toISOString() });
}
const mudar = async (id, f) => { const a = await ler("assinaturas/" + id); const n = { ...a, ...f(a) }; await gravar("assinaturas/" + id, n); return n; };
const receber = (x) => { const a = x.depois ? { ...x, plano: qualPlano(x.depois) } : x; const base = a.teste || situacao(a).atraso > 5 || situacao(a).id === "encerrada" ? hoje() : a.proxima; const dia = base === a.proxima ? a.dia : Number(base.slice(8)); return { plano: qualPlano(a.plano), depois: "", teste: false, proxima: maisUmMes(base, dia), dia, recusado: false, cancelada: false, apagarEm: "", pagamentos: [...a.pagamentos, { em: hoje(), valor: planoDe(a).preco, forma: a.forma }] }; };
export async function pagar(forma) { const id = await meuEscritorio(); await mudar(id, (a) => ({ ...receber({ ...a, forma: forma || a.forma }), forma: forma || a.forma })); }
export async function trocarForma(forma) { if ((await ler("assinaturas/" + await meuEscritorio())).teste) erro("O teste grátis é só com cartão de crédito."); await mudar(await meuEscritorio(), () => ({ forma, recusado: false })); }
export async function mudarPlano(plano) { // up: pays the difference now; down: starts on the next charge
  const id = await meuEscritorio(); if (!PLANOS[plano]) erro("Plano desconhecido.");
  if (plano === "individual" && (await listar("acessos")).some((p) => p.dados.escritorio === id && p.dados.papel !== "dono")) erro("O plano Individual é para uma pessoa só. Tire a equipe antes de mudar.");
  const a = await ler("assinaturas/" + id), s = situacao(a), atual = qualPlano(a.plano);
  if (plano === atual) return void await mudar(id, () => ({ depois: "" })); // gave up on moving down
  if (a.cancelada) erro("Reative a assinatura antes de mudar de plano.");
  if (s.id === "teste") return void await mudar(id, () => ({ plano, depois: "" })); // nothing was paid yet
  if (s.id !== "ativa" || s.venceHoje) erro("Pague a mensalidade antes de mudar de plano.");
  if (plano === "individual") return void await mudar(id, () => ({ depois: plano })); // keeps what was already paid until the next charge
  const { valor } = diferenca(a); await mudar(id, () => ({ plano, depois: "", pagamentos: [...a.pagamentos, { em: hoje(), valor, forma: a.forma, diferenca: true }] }));
}
export async function cancelar(sim) { await mudar(await meuEscritorio(), (a) => ({ cancelada: sim, apagarEm: sim ? a.apagarEm || "" : "" })); }
export async function mudarTelefone(t) { await mudar(await meuEscritorio(), () => ({ telefone: foneBr(t) })); } // of whoever signed up, so the seller can reach them
// What the service does every day by itself: charges the cards that are due.
export async function rodarCobrancas() { await apagarVencidos(); for (const { id, dados: a } of await listar("assinaturas")) if (a.forma === "cartao" && !a.cancelada && !a.travada && !a.recusado && (a.teste ? Date.now() >= new Date(a.testeAte) : a.proxima <= hoje())) await mudar(id, receber); }

// ---------- "Meus dados": see, copy and erase ----------
export async function contarDados() { // only how many of each, so the page opens fast
  const id = await meuEscritorio(), n = { custodias: 0, arquivos: 0, prazos: 0, compromissos: 0, contratos: 0, modelos: 0 };
  for (const { cam } of await varrer("escritorios/" + id)) { const p = cam.split("/").slice(2); if (p.length === 2 && p[0] in n) n[p[0]]++; else if (p.length === 4 && p[2] === "arquivos") n.arquivos++; }
  return n;
}
export async function copiaDosDados() { // everything of the office, also when it is closed for lack of payment
  const id = await meuEscritorio(), [escritorio, assinatura, pessoas, l] = await Promise.all([ler("escritorios/" + id), ler("assinaturas/" + id), listar("acessos"), varrer("escritorios/" + id)]), itens = {}, sub = {}, partes = {}, docx = {};
  for (const { cam, dados } of l) { const p = cam.split("/").slice(2);
    if (p.length === 2) { if (p[0] === "modelos-arquivos") docx[p[1]] = dados.b64; else if (!p[0].startsWith("escritorio-telao")) (itens[p[0]] = itens[p[0]] || []).push({ id: p[1], ...dados }); }
    else if (p.length === 4) (sub[p[1]] = sub[p[1]] || []).push({ id: p[3], ...dados }); else (partes[p[3]] = partes[p[3]] || []).push([Number(p[5]), dados.d]); }
  for (const c of itens.custodias || []) c.arquivos = (sub[c.id] || []).map((a) => ({ ...a, b64: (partes[a.id] || []).sort((x, y) => x[0] - y[0]).map((x) => x[1]).join("") }));
  for (const m of itens.modelos || []) m.b64 = docx[m.id] || "";
  return { escritorio, assinatura, equipe: pessoas.map((x) => x.dados).filter((x) => x.escritorio === id), itens };
}
export async function pedirExclusao(sim) { // asking cancels the plan at once; giving up puts it back as it was
  await mudar(await meuEscritorio(), (a) => (sim ? (a.apagarEm ? {} : { apagarEm: somaDias(hoje(), ESPERA), antesDeApagar: !!a.cancelada, cancelada: true }) : a.apagarEm ? { apagarEm: "", cancelada: !!a.antesDeApagar } : {}));
}
export async function apagarMinhaConta() { // someone of the team; whoever signed up erases the whole office instead
  const u = eu(), a = u && await ler("acessos/" + u.email); if (!a) erro("Entre primeiro."); if (a.papel === "dono") erro("Quem contratou pede a exclusão do escritório.");
  for (const k of ["escritorio-virtual", "escritorio-virtual-fotos"]) await gravar("escritorios/" + a.escritorio + "/" + k + "/" + u.uid, null);
  await gravar("acessos/" + u.email, null);
}
// Erases everything. Only the payment record stays, where no screen reaches it: the law asks for 5 years.
async function apagarEscritorio(id, a) {
  const e = await ler("escritorios/" + id) || {};
  await gravar("guardados/" + id, { nome: e.nome || "", email: e.dono || "", pagamentos: a.pagamentos, apagadoEm: hoje(), guardarAte: String(Number(hoje().slice(0, 4)) + 5) + hoje().slice(4) });
  for (const p of await listar("acessos")) if (p.dados.escritorio === id) await gravar("acessos/" + p.id, null);
  for (const { cam } of await varrer("escritorios/" + id)) await gravar(cam, null);
  for (const c of await listar("codigos")) if (c.dados.escritorio === id) await gravar("codigos/" + c.id, null);
  await gravar("escritorios/" + id, null); await gravar("assinaturas/" + id, null);
}
async function apagarVencidos() { for (const { id, dados: a } of await listar("assinaturas")) if (a.apagarEm && a.apagarEm <= hoje()) await apagarEscritorio(id, a); }

// ---------- only for testing ----------
export async function simular(oque) {
  const id = await meuEscritorio();
  if (oque === "fimteste" || oque === "naopassou") await mudar(id, () => ({ testeAte: new Date(Date.now() - 1000).toISOString(), proxima: hoje(), recusado: oque === "naopassou" }));
  if (oque === "vence") await mudar(id, () => ({ proxima: hoje(), dia: Number(hoje().slice(8)), recusado: false }));
  if (oque === "atrasa") await mudar(id, () => ({ proxima: somaDias(hoje(), -1), recusado: true }));
  if (oque === "bloqueia") await mudar(id, () => ({ proxima: somaDias(hoje(), -6), recusado: true }));
  if (oque === "apaga") await mudar(id, (a) => (a.apagarEm ? { apagarEm: hoje() } : {}));
  await rodarCobrancas();
}

// ---------- the panel of whoever sells the system ----------
// It shows offices and payments only. Nothing in here opens a client, a hearing or a contract of an office.
export async function painel() {
  const [es, as, ps] = await Promise.all([listar("escritorios"), listar("assinaturas"), listar("acessos")]);
  return es.map(({ id, dados: e }) => { const a = (as.find((x) => x.id === id) || {}).dados, g = ps.filter((p) => p.dados.escritorio === id), d = g.find((p) => p.dados.papel === "dono"); return { id, nome: e.nome, cidade: [e.cidade, e.uf].filter(Boolean).join("/"), dono: d ? d.dados.nome : "", email: e.dono, telefone: (a || {}).telefone || "", pessoas: g.length, assinatura: a, situacao: situacao(a), visto: g.map((p) => p.dados.entrou || "").sort().pop() }; });
}
export const travar = (id, sim) => mudar(id, () => ({ travada: sim }));
