// Who may read and write what. The same rules will be published in the real database, where nobody can go around them.
import { ler } from "./banco.js";
import { situacao, qualPlano } from "./plano.js";

export const FERRAMENTAS = ["virtual", "agenda", "custodias", "prazos", "cobrancas", "raiox", "documentos", "pix", "pdf"];
export const erro = (codigo) => Object.assign(new Error(codigo), { code: codigo });
const NEGADO = () => erro("permission-denied");
export const ehAdmin = (a) => !!a && (a.papel === "dono" || a.papel === "admin");
export const nivel = (a, f) => (!a ? 0 : ehAdmin(a) ? (f === "documentos" ? 3 : 2) : Number((a.pode || {})[f] ?? (f === "prazos" ? (a.pode || {}).agenda : 0)) || 0); // 0 no access, 1 sees, 2 sees and changes; in documentos, 3 also creates the models. Who joined before Prazos existed gets there what they had in Agenda.

const DE_QUEM = { custodias: "custodias", prazos: "prazos", compromissos: "agenda", contratos: "cobrancas", modelos: "documentos", "modelos-arquivos": "documentos", timbres: "documentos", "escritorio-virtual": "virtual", "escritorio-virtual-fotos": "virtual", "escritorio-telao": "virtual", "escritorio-telao-sinais": "virtual" };

// op: "ler" | "gravar" | "apagar"; cam: full path; novo/antigo: the data; eu: { uid, email } or null
export async function conferir(op, cam, eu, novo, antigo) {
  const p = cam.split("/"), email = eu && eu.email, meu = email ? await ler("acessos/" + email) : null;
  if (p[0] === "codigos") { // the client opens a hearing by typing the code: one at a time, never the list
    if (op === "ler" && p.length === 2) return;
    const dado = novo || antigo; if (meu && dado && dado.escritorio === meu.escritorio && nivel(meu, "virtual") >= 2 && (!antigo || antigo.escritorio === meu.escritorio)) return;
    throw NEGADO();
  }
  if (p[0] === "acessos") {
    if (!email) throw NEGADO();
    if (op === "ler") { if (p[1] === email) return; const d = p.length === 2 ? antigo : null; if (p.length === 1 || !d || (meu && d.escritorio === meu.escritorio)) return; throw NEGADO(); }
    if (p[1] === email && op === "gravar" && antigo && ["papel", "escritorio", "pode", "email"].every((k) => JSON.stringify(novo[k]) === JSON.stringify(antigo[k]))) return; // my own name and last visit
    if (!ehAdmin(meu) || (antigo && (antigo.escritorio !== meu.escritorio || antigo.papel === "dono")) || p[1] === email) throw NEGADO();
    if (op === "gravar" && (novo.escritorio !== meu.escritorio || !["admin", "equipe"].includes(novo.papel))) throw NEGADO();
    if (op === "gravar" && !antigo) { const a = await ler("assinaturas/" + meu.escritorio) || {}; if (qualPlano(a.plano) === "individual" || a.depois === "individual") throw NEGADO(); } // one person only
    return;
  }
  if (p[0] === "assinaturas") { if (op === "ler" && meu && p[1] === meu.escritorio) return; throw NEGADO(); } // only the payment service writes here
  if (p[0] !== "escritorios" || !p[1]) throw NEGADO();
  if (!email) { // the client, with a code of this office that is still valid
    const s = novo || antigo; if (p[2] !== "escritorio-telao-sinais" || !p[3] || !s || !s.codigo) throw NEGADO();
    const c = await ler("codigos/" + s.codigo); if (c && c.escritorio === p[1] && c.sessao === s.sessao && (!antigo || antigo.codigo === s.codigo)) return;
    if (op === "apagar") return; throw NEGADO();
  }
  if (!meu || meu.escritorio !== p[1]) throw NEGADO();
  if (p.length === 2) { if (op === "ler" || (op === "gravar" && ehAdmin(meu) && novo.dono === antigo.dono)) return; throw NEGADO(); }
  if (!situacao(await ler("assinaturas/" + p[1])).liberado) throw erro("permission-denied");
  const f = DE_QUEM[p[2]], n = nivel(meu, f); if (!f) throw NEGADO();
  if (op === "ler") { if (n || (p[2] === "custodias" && p.length <= 4 && (nivel(meu, "agenda") || nivel(meu, "virtual")))) return; throw NEGADO(); }
  if (f === "virtual") { // being in the room and asking for the video only takes level 1; putting a hearing on air takes level 2
    if (!n) throw NEGADO();
    if (p[2] === "escritorio-telao" && n < 2) throw NEGADO();
    if (p[2] === "escritorio-telao" && antigo && antigo.uid !== eu.uid && antigo.ativo && Date.now() - antigo.ativo < 150000) throw NEGADO();
    if (p[2] === "escritorio-virtual" && p[3] !== eu.uid && !(op === "apagar" && ehAdmin(meu))) throw NEGADO();
    if (p[2] === "escritorio-virtual-fotos" && p[3] !== eu.uid && !ehAdmin(meu)) throw NEGADO();
    return;
  }
  if (n < (f === "documentos" ? 3 : 2)) throw NEGADO();
}
