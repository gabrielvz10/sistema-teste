// The questions a model asks: their kinds, how each answer is checked and written, and the guesses made when a file arrives.
import { paragrafos } from "./word.js";
const L = window.Logica;
const dg = (v) => String(v || "").replace(/\D/g, ""), limpa = (v) => String(v || "").trim().replace(/\s+/g, " ");
const cnpj = (v) => dg(v).slice(0, 14).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5"), proc = (v) => (dg(v).length === 20 ? dg(v).replace(/^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/, "$1-$2.$3.$4.$5.$6") : limpa(v));
const nomeBonito = (v) => { const t = limpa(v); return t === t.toLocaleLowerCase("pt-BR") ? t.replace(/\p{L}+/gu, (p) => (/^(d[aeo]s?|e)$/.test(p) ? p : p[0].toLocaleUpperCase("pt-BR") + p.slice(1))) : t; }; // typed all in small letters
const oab = (a) => a.nome + ", OAB/" + a.uf + " " + a.num;
// nome: in the list; p: suggested question; ex: made-up answer for the test; le: from what was typed to what goes in the document; ok: what is wrong with it
export const TIPOS = {
  nome: { nome: "Nome", p: "Nome do cliente", ex: "Maria Carambelo", le: nomeBonito },
  cpf: { nome: "CPF", p: "CPF do cliente", ex: "999.999.999-99", dica: "000.000.000-00", num: 1, le: (v) => (dg(v).length === 11 ? L.formatarCpf(v) : limpa(v)), ok: (v) => (L.cpfValido(v) ? "" : "Confira o CPF: falta ou sobra algum número.") },
  cnpj: { nome: "CNPJ", p: "CNPJ da empresa", ex: "99.999.999/9999-99", dica: "00.000.000/0000-00", num: 1, le: (v) => (dg(v).length === 14 ? cnpj(v) : limpa(v)), ok: (v) => (dg(v).length === 14 ? "" : "O CNPJ tem 14 números.") },
  rg: { nome: "RG", p: "RG do cliente", ex: "9.999.999", le: limpa },
  telefone: { nome: "Telefone", p: "Telefone do cliente", ex: "(27) 90000-0000", dica: "(27) 99999-9999", num: 1, le: L.formatarTelefone, ok: (v) => ([10, 11].includes(dg(v).length) ? "" : "Escreva o telefone com DDD.") },
  email: { nome: "E-mail", p: "E-mail do cliente", ex: "maria@exemplo.com", le: limpa, ok: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? "" : "Confira o e-mail.") },
  endereco: { nome: "Endereço", p: "Endereço do cliente", ex: "Rua de Exemplo, 100, Centro, Vitória/ES", le: limpa },
  processo: { nome: "Nº do processo", p: "Número do processo", ex: "0000000-00.2026.8.08.0000", dica: "0000000-00.0000.0.00.0000", num: 1, le: proc, ok: (v) => (dg(v).length === 20 ? "" : "O número do processo tem 20 números.") },
  valor: { nome: "Valor em dinheiro", p: "Valor dos honorários", ex: "3.500,00", dica: "0,00", num: 1, extenso: true, le: (v, c) => { const n = L.lerValor(v); return isNaN(n) ? "" : c.extenso === false ? L.reais(n) : L.reaisCompleto(n); }, ok: (v) => (isNaN(L.lerValor(v)) ? "Escreva o valor. Exemplo: 1.500,00" : "") },
  data: { nome: "Data", p: "Data do documento", ex: "", le: (v, c) => (/^\d{4}-/.test(v) ? (c.extenso ? L.dataExtenso(v) : L.dataCurta(v)) : "") },
  opcoes: { nome: "Escolher uma opção", p: "Estado civil", ex: "", le: limpa },
  advogado: { nome: "Quem assina (OAB)", p: "Quem assina", ex: "", le: (v) => { const a = (window.Acesso.escritorio.advogados || [])[Number(v)]; return v === "" || !a ? "" : oab(a); } },
  texto: { nome: "Outro texto", p: "", ex: "Texto de exemplo", le: limpa },
};
export const advogados = () => (window.Acesso.escritorio.advogados || []).map((a, i) => [String(i), oab(a)]);
export const escrito = (c, v) => (v == null || v === "" ? "" : TIPOS[c.tipo].le(v, c));
export const problema = (c, v) => { if (!String(v || "").trim()) return c.livre ? "" : "Falta preencher."; const f = TIPOS[c.tipo].ok; return f ? f(v) : ""; };
export const hoje = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const inicial = (c) => (c.tipo === "data" ? hoje() : c.tipo === "advogado" && advogados().length === 1 ? "0" : "");
export const exemplo = (c, n = 0) => (c.tipo === "nome" && n > 0 ? ["João Trovalengo", "Carlos Gurupelo", "Ana Pitutelo"][(n - 1) % 3] : (c.tipo === "data" ? hoje() : c.tipo === "opcoes" ? (c.opcoes || [])[0] || "" : c.tipo === "advogado" ? (advogados().length ? "0" : "") : TIPOS[c.tipo].ex));

const MES = "janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro";
const CARA = [["processo", /\b\d{7}-?\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g], ["cnpj", /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g], ["cpf", /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g], ["email", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g], ["valor", /R\$\s?\d[\d.]*,\d{2}(?:\s*\([^)]*(?:real|reais|centavos)[^)]*\))?/gi], ["telefone", /\(\d{2}\)\s?9?\d{4}[- ]?\d{4}/g], ["data", new RegExp("\\b\\d{1,2}º? de (?:" + MES + ") de \\d{4}|\\b\\d{2}/\\d{2}/\\d{4}\\b", "gi")]];
// "CONTRATANTE: MARIA CARAMBELO, inscrita no CPF…"
const ROTULOS = [["cliente", ["contratante", "outorgante", "cliente"]], ["custodiado", ["custodiado", "custodiada", "preso", "autuado"]], ["requerente", ["requerente", "impetrante", "paciente", "autor", "autora", "reclamante", "exequente"]], ["outro lado", ["requerido", "requerida", "réu", "ré", "reclamado", "reclamada", "executado", "executada", "acusado"]]].map(([q, l]) => [q, new RegExp("(?:^|[\\s(])(?:" + l.flatMap((x) => [x, x[0].toUpperCase() + x.slice(1), x.toLocaleUpperCase("pt-BR")]).join("|") + ")(?:\\([Aa]\\))?\\s*:\\s*((?:(?:Sr|Sra|SR|SRA)\\.\\s*)?)(\\p{Lu}[\\p{L}'.]*(?:\\s+(?:d[aeo]s?|e|\\p{Lu}[\\p{L}'.]*))+)", "u")]);
export const pareceCom = (s) => { const t = s.trim(); for (const [k, r] of CARA) { const m = t.match(new RegExp(r.source, r.flags.replace("g", ""))); if (m && m[0].length >= t.length - 2) return k; } if (/^(rua|av\.?|avenida|travessa|rodovia|praça)\s/i.test(t)) return "endereco"; if (/^(solteir|casad|divorciad|viúv)/i.test(t)) return "opcoes"; if (/^(\p{Lu}[\p{L}'.]*)(\s+(d[aeo]s?|e|\p{Lu}[\p{L}'.]*))+$/u.test(t)) return "nome"; return "texto"; };
export const extensoDe = (tipo, s) => (tipo === "valor" ? !s || /\(/.test(s) : tipo === "data" ? /[a-zç]{4}/i.test(s || "") : undefined);
export const tipoDoRotulo = (r) => { const s = r.toLocaleLowerCase("pt-BR"); return /\bcpf\b/.test(s) ? "cpf" : /cnpj/.test(s) ? "cnpj" : /\brg\b/.test(s) ? "rg" : /telefone|celular|whats/.test(s) ? "telefone" : /e-?mail/.test(s) ? "email" : /endere/.test(s) ? "endereco" : /processo/.test(s) ? "processo" : /valor|honor|preço/.test(s) ? "valor" : /^data|\bdata\b|vencimento/.test(s) ? "data" : /assina|advogad/.test(s) ? "advogado" : /nome|cliente|contratante|outorgante/.test(s) ? "nome" : "texto"; };

export function achados(d, fora) { // what usually changes, found by its looks. Only guesses: the person says yes or no.
  const out = new Map(), por = (tipo, texto, rotulo, o, de) => { const k = texto.toLocaleLowerCase("pt-BR"); if (fora.has(k) || out.has(k)) return; out.set(k, { k, tipo, texto, rotulo, p: o.p, de, ate: de + texto.length }); }, lista = paragrafos(d).filter((o) => o.parte === "document");
  for (const o of lista) { let s = o.texto;
    for (const [quem, r] of ROTULOS) { const m = s.match(r); if (m) { const t = m[2].replace(/[.\s]+$/, ""); por("nome", t, "Nome do " + quem, o, m.index + m[0].length - m[2].length); } }
    for (const [tipo, r] of CARA) for (const m of s.matchAll(r)) { por(tipo, m[0], tipo === "data" && /venc|pag|até/i.test(o.texto.slice(Math.max(0, m.index - 60), m.index)) ? "Data do pagamento" : TIPOS[tipo].p, o, m.index); s = s.slice(0, m.index) + " ".repeat(m[0].length) + s.slice(m.index + m[0].length); } }
  return [...out.values()];
}
