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

const UFS = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };

// pode(person, tool) says whether that person may see that kind of thing.
// equipe: each person carries their own choices in p.avisos (whoever never chose uses cfg, the office's first setting).
export function calcular({ prazos = [], custodias = [], contratos = [], cfg, equipe, pode, agora = new Date() }) {
  const hj = iso(agora), am = somaDias(hj, 1), saida = new Map(), vencem = vencimentos(contratos).filter((v) => !v.paga);
  for (const eu of equipe) {
    const c = ajuste(eu.avisos || cfg);
    const por = (id, quando, tipo, titulo, quem, linhas) => { const k = id + "@" + quando.getTime(), ja = saida.get(k); if (ja) { ja.para.push(eu.email); return; } if (!isNaN(quando)) saida.set(k, { id: k, quando, tipo, titulo, quem, linhas: linhas.filter(Boolean), para: [eu.email] }); };
    if (c.prazos.ligado && pode(eu, "prazos")) for (const p of prazos) {
      if (!p.dia || p.cumprido) continue;
      // "only mine" still tells everyone when nobody who can be told is in charge, so no deadline goes silent
      const tem = p.responsavel && equipe.some((x) => primeiro(x.nome) === p.responsavel && pode(x, "prazos")); if (c.prazos.para === "quem" && tem && p.responsavel !== primeiro(eu.nome)) continue;
      const l = [p.cliente, "Último dia: " + dataBr(p.dia), p.responsavel && "Quem vai fazer: " + p.responsavel];
      for (const k of c.prazos.dias) por("p" + p.id, junto(somaDias(p.dia, -k), c.hora), "prazos", "Prazo vence " + falta(k), p.cliente, l);
      if (c.prazos.atraso && p.dia < hj) for (const d of [hj, am]) por("a" + p.id, junto(d, c.hora), "prazos", "Prazo atrasado", p.cliente, l);
    }
    if (c.custodias.ligado && pode(eu, "custodias")) for (const x of custodias) {
      if (!x.audienciaMarcada || !x.dataAudiencia || x.resultado) continue;
      const cd = x.area === undefined || x.area === "Criminal", oque = cd ? "Terá uma custódia" : /^(Perícia|Avaliação)/.test(x.tipoAud || "") ? "Terá uma perícia" : "Terá uma audiência", h = x.horaAudiencia, l = ["Estado: " + (UFS[x.estado] || "não informado"), "Fórum: " + (x.forum || "não informado"), (cd ? "Custodiado: " : "Cliente: ") + x.autuado, "Dia: " + dataBr(x.dataAudiencia) + (h ? " às " + h : "")];
      if (c.custodias.vespera) por("c" + x.id, junto(somaDias(x.dataAudiencia, -1), c.hora), "custodias", oque + " amanhã" + (h ? " às " + h : ""), x.autuado, l);
      if (h) for (const m of c.custodias.min) por("c" + x.id, new Date(junto(x.dataAudiencia, h) - m * 6e4), "custodias", oque + " em " + tempo(m), x.autuado, l);
    }
    if (c.cobrancas.ligado && pode(eu, "cobrancas")) for (const v of vencem) {
      const l = [v.cliente, v.parcela + ": " + real(v.valor), "Vencimento: " + dataBr(v.venc)], id = "v" + v.cliente + v.parcela + v.venc;
      for (const k of c.cobrancas.dias) por(id, junto(somaDias(v.venc, -k), c.hora), "cobrancas", "Cobrança vence " + falta(k), v.cliente, l);
      if (c.cobrancas.atraso && v.venc < hj) for (const d of [hj, am]) por(id, junto(d, c.hora), "cobrancas", "Cobrança atrasada", v.cliente, l);
    }
  }
  return [...saida.values()].sort((a, b) => a.quando - b.quando);
}
