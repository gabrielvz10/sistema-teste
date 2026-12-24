// TEST MODE stand-in for the automatic service (in the real system: Cloudflare + Asaas). It opens the office when the
// payment is confirmed, renews, blocks and unblocks by itself. Screens only ask; they never write a subscription.
import { ler, gravar, listar } from "./banco.js";
import { PLANOS, planoDe, foneBr, hoje, somaDias, maisMeses, situacao } from "./plano.js";
import { getAuth } from "./firebase-auth.js";
const eu = () => getAuth().currentUser;
const erro = (m) => { throw new Error(m); };
async function meuEscritorio() { const u = eu(), a = u && await ler("acessos/" + u.email); if (!a || a.papel !== "dono") erro("Só quem contratou pode mexer na assinatura."); return a.escritorio; }

export async function contratar({ escritorio, nome, telefone, cidade, uf, forma, plano }) {
  const u = eu(); if (!u) erro("Entre primeiro."); if (await ler("acessos/" + u.email)) erro("Este e-mail já está em um escritório.");
  const id = "e" + crypto.randomUUID().replace(/-/g, "").slice(0, 18), h = hoje(), p = PLANOS[plano] || PLANOS.mensal;
  await gravar("escritorios/" + id, { nome: escritorio, dono: u.email, cidade, uf, logo: "", modoVirtual: "", telefone: "", email: u.email, pix: null, advogados: [], criadoEm: new Date().toISOString() });
  await gravar("assinaturas/" + id, { telefone: foneBr(telefone || ""), plano: p.id, depois: "", forma, dia: Number(h.slice(8)), desde: h, proxima: maisMeses(h, p.meses), cancelada: false, travada: false, recusado: false, pagamentos: [{ em: h, valor: p.valor, forma, plano: p.id }] });
  await gravar("acessos/" + u.email, { email: u.email, nome, escritorio: id, papel: "dono", pode: {}, entrou: new Date().toISOString(), criadoEm: new Date().toISOString() });
}
const mudar = async (id, f) => { const a = await ler("assinaturas/" + id); const n = { ...a, ...f(a) }; await gravar("assinaturas/" + id, n); return n; };
const receber = (a) => { const base = situacao(a).atraso > 5 || situacao(a).id === "encerrada" ? hoje() : a.proxima; const dia = base === a.proxima ? a.dia : Number(base.slice(8)); const p = PLANOS[a.depois] || planoDe(a); return { plano: p.id, depois: "", proxima: maisMeses(base, p.meses, dia), dia, recusado: false, cancelada: false, pagamentos: [...a.pagamentos, { em: hoje(), valor: p.valor, forma: a.forma, plano: p.id }] }; };
export async function pagar(forma) { const id = await meuEscritorio(); await mudar(id, (a) => ({ ...receber({ ...a, forma: forma || a.forma }), forma: forma || a.forma })); }
// To the yearly plan: pays now, and the twelve months start when what was already paid ends. Back to the monthly one: only at the renewal.
export async function mudarPlano(plano, forma) { const id = await meuEscritorio(); await mudar(id, (a) => (plano === "anual" && planoDe(a).id !== "anual" ? { ...receber({ ...a, forma, depois: "anual" }), forma } : { depois: plano === planoDe(a).id ? "" : plano })); }
export async function trocarForma(forma) { await mudar(await meuEscritorio(), () => ({ forma, recusado: false })); }
export async function cancelar(sim) { await mudar(await meuEscritorio(), () => ({ cancelada: sim })); }
export async function mudarTelefone(t) { await mudar(await meuEscritorio(), () => ({ telefone: foneBr(t) })); } // of whoever signed up, so the seller can reach them
// What the service does every day by itself: charges the cards that are due.
export async function rodarCobrancas() { for (const { id, dados: a } of await listar("assinaturas")) if (a.forma === "cartao" && !a.cancelada && !a.travada && !a.recusado && a.proxima <= hoje()) await mudar(id, receber); }

// ---------- only for testing ----------
export async function simular(oque) {
  const id = await meuEscritorio();
  if (oque === "vence") await mudar(id, () => ({ proxima: hoje(), dia: Number(hoje().slice(8)), recusado: false }));
  if (oque === "atrasa") await mudar(id, () => ({ proxima: somaDias(hoje(), -1), recusado: true }));
  if (oque === "bloqueia") await mudar(id, () => ({ proxima: somaDias(hoje(), -6), recusado: true }));
  await rodarCobrancas();
}

// ---------- the panel of whoever sells the system ----------
// It shows offices and payments only. Nothing in here opens a client, a hearing or a contract of an office.
export async function painel() {
  const [es, as, ps] = await Promise.all([listar("escritorios"), listar("assinaturas"), listar("acessos")]);
  return es.map(({ id, dados: e }) => { const a = (as.find((x) => x.id === id) || {}).dados, g = ps.filter((p) => p.dados.escritorio === id), d = g.find((p) => p.dados.papel === "dono"); return { id, nome: e.nome, cidade: [e.cidade, e.uf].filter(Boolean).join("/"), dono: d ? d.dados.nome : "", email: e.dono, telefone: (a || {}).telefone || "", pessoas: g.length, assinatura: a, situacao: situacao(a), visto: g.map((p) => p.dados.entrou || "").sort().pop() }; });
}
export const travar = (id, sim) => mudar(id, () => ({ travada: sim }));
