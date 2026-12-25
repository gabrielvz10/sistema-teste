// The one plan, and what each payment situation means.
// Where customers ask for help. No WhatsApp number yet: the button only shows up when there is one.
export const SUPORTE = { email: "suporte@exemplo.com", whatsapp: "" };
export const foneOk = (t) => { const n = (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""); return n.length === 10 || n.length === 11; };
export const foneBr = (t) => { const n = (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""); return n.length < 10 ? t : "(" + n.slice(0, 2) + ") " + n.slice(2, -4) + "-" + n.slice(-4); };
export const zap = (t, texto) => "https://wa.me/55" + (t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "") + (texto ? "?text=" + encodeURIComponent(texto) : "");
export const PRECO = 149; // per month
export const TOLERANCIA = 5; // days late before the office is blocked
const z = (n) => String(n).padStart(2, "0");
export const iso = (d) => d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
export const hoje = () => iso(new Date());
export const somaDias = (s, n) => { const [a, m, d] = s.split("-").map(Number); return iso(new Date(a, m - 1, d + n)); };
export const maisUmMes = (s, dia) => { const [a, m, d] = s.split("-").map(Number), fim = new Date(a, m + 1, 0).getDate(); return iso(new Date(a, m, Math.min(dia || d, fim))); };
export const dataBr = (s) => (s ? s.split("-").reverse().join("/") : "—");
const diasEntre = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);

// assinaturas/{office}: { forma: "cartao" | "pix", proxima, dia, desde, cancelada, travada, recusado, pagamentos: [{ em, valor, forma }] }
export function situacao(a) {
  if (!a || !a.pagamentos || !a.pagamentos.length) return { id: "aguardando", nome: "Aguardando pagamento", liberado: false };
  if (a.travada) return { id: "bloqueada", nome: "Bloqueada", liberado: false };
  const atraso = diasEntre(a.proxima, hoje());
  if (a.cancelada) return atraso > 0 ? { id: "encerrada", nome: "Encerrada", liberado: false } : { id: "cancelada", nome: "Cancelada, vale até " + dataBr(a.proxima), liberado: true };
  if (atraso > TOLERANCIA) return { id: "bloqueada", nome: "Bloqueada por falta de pagamento", liberado: false, atraso };
  if (atraso > 0) return { id: "atrasada", nome: "Pagamento atrasado", liberado: true, atraso, bloqueiaEm: somaDias(a.proxima, TOLERANCIA + 1) };
  return { id: "ativa", nome: "Em dia", liberado: true, venceHoje: atraso === 0 };
}
