// The due dates of every charge, in the shape the Agenda shows.
const pad = (n) => String(n).padStart(2, "0");
function addMonths(iso, k) {
  const [y, m, d] = iso.split("-").map(Number);
  const total = (m - 1) + k;
  const ny = y + Math.floor(total / 12), nm = ((total % 12) + 12) % 12;
  const last = new Date(ny, nm + 1, 0).getDate();
  return ny + "-" + pad(nm + 1) + "-" + pad(Math.min(d, last));
}
// Same counting as the Cobranças app: entrada is item 0, parcelas are 1..N.
function vencimentosDe(c) {
  const pagas = c.pagas || {};
  const j = Number(c.valorJaPago) || 0, v = Number(c.valorParcela) || 0;
  const antes = j > 0 && v > 0 ? Math.round(j / v) : 0;
  const contratante = c.contratante ? c.contratante + (c.parentesco ? " (" + c.parentesco + ")" : "") : (c.parentesco && c.parentesco !== "Próprio cliente" ? c.parentesco : "");
  const base = { cliente: c.cliente || "", contratante, processo: c.processo || "" };
  const out = [];
  const ent = Number(c.valorEntrada) || 0;
  if (ent > 0) out.push(Object.assign({ venc: c.dataEntrada || c.primeiroVencimento, parcela: "Entrada", valor: ent, paga: !!pagas["0"] }, base));
  for (let i = 1; i <= c.parcelas; i++) {
    out.push(Object.assign({ venc: addMonths(c.primeiroVencimento, i - 1), parcela: "Parcela " + (i + antes) + "/" + (c.parcelas + antes), valor: v, paga: !!pagas[String(i)] }, base));
  }
  return out;
}
export const vencimentos = (contratos) => contratos.filter((c) => c.cliente && c.parcelas >= 1 && c.primeiroVencimento).flatMap(vencimentosDe).sort((a, b) => a.venc.localeCompare(b.venc));
