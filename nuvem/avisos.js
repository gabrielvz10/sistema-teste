// Which Telegram notices go out, when, and to whom. The same math will run on the server later: no screen, no database here.
import { iso, somaDias, dataBr } from "./plano.js";
import { vencimentos } from "../vencimentos.js";

export const PADRAO = { hora: "08:00", prazos: { ligado: true, dias: [3, 1, 0], atraso: true, para: "quem" }, custodias: { ligado: true, vespera: true, min: [60] }, cobrancas: { ligado: true, dias: [0], atraso: true } };
export const ajuste = (a = {}) => ({ hora: a.hora || PADRAO.hora, ...Object.fromEntries(["prazos", "custodias", "cobrancas"].map((k) => [k, { ...PADRAO[k], ...(a[k] || {}) }])) });
export const primeiro = (n) => (n || "").replace(/^dra?\.?\s+/i, "").split(" ")[0];
const real = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const junto = (d, h) => new Date(d + "T" + h + ":00");
const falta = (k) => (k === 0 ? "hoje" : k === 1 ? "amanhã" : "em " + k + " dias");
export const tempo = (m) => (m < 60 ? m + " minutos" : m === 60 ? "1 hora" : m / 60 + " horas");

// pode(person, tool) says whether that person may see that kind of thing
export function calcular({ prazos = [], custodias = [], contratos = [], cfg, equipe, pode, agora = new Date() }) {
  const c = ajuste(cfg), hj = iso(agora), am = somaDias(hj, 1), saida = [], todos = (f) => equipe.filter((p) => pode(p, f)).map((p) => p.email);
  const por = (id, quando, tipo, titulo, linhas, para) => saida.push({ id: id + "@" + quando.getTime(), quando, tipo, titulo, linhas: linhas.filter(Boolean), para });
  if (c.prazos.ligado) for (const p of prazos) {
    if (!p.dia || p.cumprido) continue;
    const quem = c.prazos.para === "quem" && p.responsavel ? equipe.filter((x) => primeiro(x.nome) === p.responsavel && pode(x, "prazos")).map((x) => x.email) : [], para = quem.length ? quem : todos("prazos");
    const l = [p.cliente, "Último dia: " + dataBr(p.dia), p.responsavel && "Quem vai fazer: " + p.responsavel];
    for (const k of c.prazos.dias) por("p" + p.id, junto(somaDias(p.dia, -k), c.hora), "prazos", "Prazo vence " + falta(k), l, para);
    if (c.prazos.atraso && p.dia < hj) for (const d of [hj, am]) por("a" + p.id, junto(d, c.hora), "prazos", "Prazo atrasado", l, para);
  }
  if (c.custodias.ligado) for (const x of custodias) {
    if (!x.audienciaMarcada || !x.dataAudiencia || x.resultado) continue;
    const h = x.horaAudiencia, para = todos("custodias"), l = [x.autuado, x.forum, dataBr(x.dataAudiencia) + (h ? " às " + h : "")];
    if (c.custodias.vespera) por("c" + x.id, junto(somaDias(x.dataAudiencia, -1), c.hora), "custodias", "Custódia amanhã" + (h ? " às " + h : ""), l, para);
    if (h) for (const m of c.custodias.min) por("c" + x.id, new Date(junto(x.dataAudiencia, h) - m * 6e4), "custodias", "Custódia em " + tempo(m), l, para);
  }
  if (c.cobrancas.ligado) for (const v of vencimentos(contratos)) {
    if (v.paga) continue;
    const para = todos("cobrancas"), l = [v.cliente, v.parcela + ": " + real(v.valor), "Vencimento: " + dataBr(v.venc)], id = "v" + v.cliente + v.parcela + v.venc;
    for (const k of c.cobrancas.dias) por(id, junto(somaDias(v.venc, -k), c.hora), "cobrancas", "Cobrança vence " + falta(k), l, para);
    if (c.cobrancas.atraso && v.venc < hj) por(id, junto(somaDias(v.venc, 1), c.hora), "cobrancas", "Cobrança atrasada", l, para);
  }
  return saida.filter((a) => a.para.length && !isNaN(a.quando)).sort((a, b) => a.quando - b.quando);
}
