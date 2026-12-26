// The two plans, and what each payment situation means.
// Where customers ask for help. No WhatsApp number yet: the button only shows up when there is one.
export const SUPORTE = { email: "togalive.suporte@gmail.com", whatsapp: "" };
export const foneOk = (t) => { const n = (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""); return n.length === 10 || n.length === 11; };
export const foneBr = (t) => { const n = (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""); return n.length < 10 ? t : "(" + n.slice(0, 2) + ") " + n.slice(2, -4) + "-" + n.slice(-4); };
export const zap = (t, texto) => "https://wa.me/55" + (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "") + (texto ? "?text=" + encodeURIComponent(texto) : "");
export const PLANOS = { individual: { nome: "Individual", preco: 149, dica: "Para uma pessoa só. Sem equipe." }, ilimitado: { nome: "Ilimitado", preco: 199, dica: "Para o escritório com equipe. Pessoas ilimitadas." } }; // price per month
export const qualPlano = (id) => (PLANOS[id] ? id : "ilimitado");
export const planoDe = (a) => PLANOS[qualPlano(a && a.plano)];
export const DIAS_TESTE = 3; // free trial, only with a credit card
export const ESPERA = 7; // days between asking to erase the office and erasing it
export const TOLERANCIA = 5; // days late before the office is blocked
const z = (n) => String(n).padStart(2, "0");
export const iso = (d) => d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
export const hoje = () => iso(new Date());
export const somaDias = (s, n) => { const [a, m, d] = s.split("-").map(Number); return iso(new Date(a, m - 1, d + n)); };
export const maisUmMes = (s, dia) => { const [a, m, d] = s.split("-").map(Number), fim = new Date(a, m + 1, 0).getDate(); return iso(new Date(a, m, Math.min(dia || d, fim))); };
export const dataBr = (s) => (s ? s.split("-").reverse().join("/") : "—");
const diasEntre = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);

export const quando = (t) => { const d = new Date(t); return dataBr(iso(d)) + " às " + z(d.getHours()) + ":" + z(d.getMinutes()); };
// Moving up in the middle of the month: only the difference for the days that are left, paid right away.
export function diferenca(a) {
  const [y, m, d] = a.proxima.split("-").map(Number), inicio = iso(new Date(y, m - 2, Math.min(a.dia || d, new Date(y, m - 1, 0).getDate()))), total = diasEntre(inicio, a.proxima), dias = Math.min(total, Math.max(0, diasEntre(hoje(), a.proxima)));
  return { dias, valor: Math.round((PLANOS.ilimitado.preco - PLANOS.individual.preco) * dias / total * 100) / 100 };
}

// teste: true until the first payment, testeAte: when the free trial ends; depois: plan that starts on the next charge
// assinaturas/{office}: { forma: "cartao" | "pix", proxima, dia, desde, cancelada, travada, recusado, pagamentos: [{ em, valor, forma }] }
export function situacao(a) {
  if (!a || !a.pagamentos || (!a.pagamentos.length && !a.teste)) return { id: "aguardando", nome: "Aguardando pagamento", liberado: false };
  if (a.travada) return { id: "bloqueada", nome: "Bloqueada", liberado: false };
  if (a.teste) {
    if (Date.now() < new Date(a.testeAte)) return a.cancelada ? { id: "cancelada", nome: "Teste cancelado", liberado: true } : { id: "teste", nome: "Teste grátis", liberado: true };
    if (a.cancelada) return { id: "encerrada", nome: "Teste encerrado", liberado: false };
    return a.recusado ? { id: "bloqueada", nome: "Teste encerrado, o cartão não passou", liberado: false } : { id: "cobrando", nome: "Cobrando a mensalidade", liberado: false };
  }
  const atraso = diasEntre(a.proxima, hoje());
  if (a.cancelada) return atraso > 0 ? { id: "encerrada", nome: "Encerrada", liberado: false } : { id: "cancelada", nome: "Cancelada, vale até " + dataBr(a.proxima), liberado: true };
  if (atraso > TOLERANCIA) return { id: "bloqueada", nome: "Bloqueada por falta de pagamento", liberado: false, atraso };
  if (atraso > 0) return { id: "atrasada", nome: "Pagamento atrasado", liberado: true, atraso, bloqueiaEm: somaDias(a.proxima, TOLERANCIA + 1) };
  return { id: "ativa", nome: "Em dia", liberado: true, venceHoje: atraso === 0 };
}
