// The Avisos page: turning on Telegram, choosing when to be told, seeing the message before it goes out.
// Test version: there is no server yet, so whoever connects a real robot sends from this browser, while this tab is open.
import { collection, doc, updateDoc, onSnapshot } from "./nuvem/firebase-firestore.js";
import { nivel, ehAdmin } from "./nuvem/regras.js";
import { hoje, somaDias, iso } from "./nuvem/plano.js";
import { calcular, ajuste, primeiro, tempo } from "./nuvem/avisos.js";

const LIDO = "st-avisos-mandados", FONTES = ["prazos", "custodias", "contratos"], NOMES = { prazos: "Prazos", custodias: "Custódias", cobrancas: "Cobranças" };
export function criarAvisos({ el, svg, recado, dialogo, cabeca, campo, erroBox, mostrarErro, guardar, estado }) {
  const fs = {}, dados = { prazos: [], custodias: [], contratos: [] }; let soltas = [], pintar = () => {};
  let robo = null; try { robo = JSON.parse(sessionStorage.getItem("st-robo")); } catch (e) {}
  const pode = (p, f) => nivel(p, f) > 0, eu = () => estado().eu, meu = () => eu().telegram;
  const lista = () => { const { esc, equipe } = estado(); return calcular({ ...dados, cfg: esc.avisos, equipe, pode }); };

  function ligarFontes() {
    if (soltas.length) return;
    for (const f of FONTES) if (nivel(eu(), f === "contratos" ? "cobrancas" : f)) soltas.push(onSnapshot(collection(fs, f), (s) => { dados[f] = s.docs.map((d) => ({ id: d.id, ...d.data() })); pintar(); }, console.error));
  }
  function soltar() { soltas.forEach((f) => f()); soltas = []; for (const f of FONTES) dados[f] = []; pintar = () => {}; }

  // ---------- the real robot (only for testing) ----------
  async function tg(metodo, o = {}, token = robo && robo.token) { // form body: Telegram takes it straight from the browser
    let r; try { r = await (await fetch("https://api.telegram.org/bot" + token + "/" + metodo, { method: "POST", body: new URLSearchParams(o) })).json(); } catch (e) { throw new Error("rede"); }
    if (!r.ok) throw Object.assign(new Error(r.description || "erro"), { cod: r.error_code }); return r.result;
  }
  const limpo = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const mandar = (chat, a) => tg("sendMessage", { chat_id: chat, parse_mode: "HTML", text: "<b>" + limpo(a.titulo) + "</b>\n" + a.linhas.map(limpo).join("\n") });
  const queixa = (e) => recado(e.message === "rede" ? "Não consegui falar com o Telegram. Confira a internet." : e.cod === 403 ? "O Telegram desta pessoa bloqueou o robô." : "O Telegram não aceitou a mensagem. Tente de novo.");
  let andando = false;
  async function rodar() { // what is due now goes out once per person
    if (!robo || andando || !eu() || !estado().esc) return; andando = true;
    try {
      let m = {}; try { m = JSON.parse(localStorage.getItem(LIDO)) || {}; } catch (e) {} const t = Date.now(); for (const k in m) if (t - m[k] > 2 * 864e5) delete m[k];
      for (const a of lista()) if (a.quando <= t && t - a.quando < 36e5) for (const em of a.para) {
        const p = estado().equipe.find((x) => x.email === em), k = a.id + "|" + em; if (!p || !p.telegram || !p.telegram.chat || m[k]) continue;
        try { await mandar(p.telegram.chat, a); m[k] = t; } catch (e) { if (e.message !== "rede") m[k] = t; console.error("aviso", e.message); }
        localStorage.setItem(LIDO, JSON.stringify(m));
      }
    } finally { andando = false; }
  }
  setInterval(rodar, 15000);
  const seguir = () => { if (robo) { ligarFontes(); rodar(); } };

  // ---------- turning on ----------
  const gravarMeu = (v) => updateDoc(doc(fs, "acessos", eu().email), { telegram: v });
  const bolha = (a, minha) => el("div.tg-msg" + (minha ? ".minha" : ""), a.titulo && el("b", a.titulo), a.linhas.map((l) => el("span", l)));
  const nomeRobo = () => (robo ? robo.nome : "Avisos do escritório"), ola = () => ({ titulo: "Tudo certo, " + primeiro(eu().nome) + "!", linhas: ["Os avisos do escritório vão chegar aqui."] });
  function ligarMeu() {
    if (robo) return ligarReal();
    const corpo = el("div.tg-corpo"), acoes = el("div.acoes"), d = dialogo(el("div.miolo", el("h2", "Ligar meu Telegram"), el("p.dica", "O Telegram abre nesta conversa. É só apertar Iniciar, uma vez."), el("div.tg", el("div.tg-topo", el("div.av", svg(SINO)), el("div", el("b", nomeRobo()), el("small", "robô"))), corpo), acoes));
    const ini = el("button.prim.tg-ini", { onclick: async () => {
      ini.remove(); vazio.remove(); corpo.append(bolha({ linhas: ["/start"] }, true)); await gravarMeu({ exemplo: true }); setTimeout(() => { corpo.append(bolha(ola())); acoes.replaceChildren(el("button.prim", { onclick: () => d.close() }, "Pronto")); }, 500);
    } }, "Iniciar"), vazio = el("p.tg-vazio", "Aqui chegam os prazos, custódias e cobranças do escritório.");
    corpo.append(vazio, ini); acoes.append(el("button", { onclick: () => d.close() }, "Cancelar"), el("span.dica", "Exemplo de como vai ser."));
  }
  function ligarReal() {
    const cod = Math.random().toString(36).slice(2, 10), link = "https://t.me/" + robo.user + "?start=" + cod, est = el("p.dica", { role: "status" }, "Esperando você apertar Iniciar…"); let fim = false;
    const d = dialogo(el("div.miolo", el("h2", "Ligar meu Telegram"), el("p", "Abra a conversa com o robô e aperte ", el("b", "Iniciar"), "."), el("div.acoes", el("a.bt.prim", { href: link, target: "_blank", rel: "noopener" }, "Abrir o Telegram"), el("button", { onclick: () => d.close() }, "Cancelar")), el("p.dica", "No celular, procure por @" + robo.user + " no Telegram e aperte Iniciar."), est));
    d.addEventListener("close", () => { fim = true; });
    (async () => { while (!fim) {
      try {
        const ups = await tg("getUpdates", { offset: robo.visto || 0, timeout: 0 });
        if (ups.length) { robo.visto = ups[ups.length - 1].update_id + 1; sessionStorage.setItem("st-robo", JSON.stringify(robo)); }
        const u = ups.map((x) => x.message).filter((m) => m && m.chat.type === "private" && /^\/start\b/.test(m.text || "")).pop();
        if (u && !fim) { await gravarMeu({ chat: String(u.chat.id), nome: u.from.username ? "@" + u.from.username : u.from.first_name || "" }); await mandar(u.chat.id, ola()); fim = true; d.close(); recado("Telegram ligado. Olhe a mensagem que chegou."); return; }
      } catch (e) { est.textContent = e.message === "rede" ? "Sem conexão com o Telegram. Tentando de novo…" : "O Telegram respondeu com erro. Tentando de novo…"; }
      await new Promise((r) => setTimeout(r, 2000));
    } })();
  }

  // ---------- the page ----------
  const quandoTxt = (q) => { const d = iso(q), h = q.toTimeString().slice(0, 5); return (d === hoje() ? "Hoje" : d === somaDias(hoje(), 1) ? "Amanhã" : q.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "").replace(/^./, (c) => c.toUpperCase())) + ", " + h; };
  function pagina() {
    ligarFontes(); const { esc } = estado(), adm = ehAdmin(eu()), c = ajuste(esc.avisos), salvar = () => guardar({ avisos: c }).then(() => pintar());
    const fichas = (itens) => el("div.fichas", itens.map(([t, v, muda]) => el("label", el("input", { type: "checkbox", checked: v, disabled: !adm, onchange: (e) => { muda(e.target.checked); salvar(); } }), el("span", t))));
    const na = (o, k, v) => (on) => { o[k] = on ? [...new Set([...o[k], v])].sort((a, b) => b - a) : o[k].filter((x) => x !== v); };
    const dias = (o, l) => l.map((k) => [k === 0 ? "No dia" : k === 1 ? "1 dia antes" : k + " dias antes", o.dias.includes(k), na(o, "dias", k)]);
    const tipo = (k, texto, ...x) => { const o = c[k], miolo = el("div.aviso-miolo", { hidden: !o.ligado }, ...x); return pode(eu(), k) && el("div.aviso-tipo", el("label.chave", el("span", el("b", NOMES[k]), el("small", texto)), el("input", { type: "checkbox", role: "switch", checked: o.ligado, disabled: !adm, ariaLabel: "Avisar sobre " + NOMES[k].toLowerCase(), onchange: (e) => { o.ligado = e.target.checked; miolo.hidden = !o.ligado; salvar(); } })), miolo); };
    const para = el("select", { disabled: !adm, onchange: () => { c.prazos.para = para.value; salvar(); } }, el("option", { value: "quem" }, "Só quem vai fazer"), el("option", { value: "todos" }, "Todos que usam Prazos")); para.value = c.prazos.para;
    const hora = el("select", { disabled: !adm, onchange: () => { c.hora = hora.value; salvar(); } }, ["06:00", "07:00", "08:00", "09:00", "10:00", "12:00", "18:00", "20:00"].map((h) => el("option", h))); hora.value = c.hora;
    const quando = el("div.bloco", el("h2", "Quando avisar"), el("p.dica", adm ? "Vale para todo o escritório. Salva sozinho." : "Quem administra o escritório escolhe estes horários."),
      el("div", tipo("prazos", "Pode marcar mais de um", fichas([...dias(c.prazos, [10, 5, 3, 2, 1, 0]), ["Todo dia, se atrasar", c.prazos.atraso, (v) => { c.prazos.atraso = v; }]]), campo("Quem recebe", para)),
        tipo("custodias", "Antes de cada audiência", fichas([["Na véspera", c.custodias.vespera, (v) => { c.custodias.vespera = v; }], ...[180, 120, 60, 30].map((m) => [tempo(m) + " antes", c.custodias.min.includes(m), na(c.custodias, "min", m)])])),
        tipo("cobrancas", "Parcelas que ainda não foram pagas", fichas([...dias(c.cobrancas, [5, 3, 1, 0]), ["1 dia depois, se não pagar", c.cobrancas.atraso, (v) => { c.cobrancas.atraso = v; }]]))),
      el("div.hora-aviso", campo("Horário dos avisos do dia", hora, "As custódias com horas ou minutos antes saem na hora certa delas.")));
    const topo = el("div"), prox = el("div.bloco"), teste = el("div");
    pintar = () => { if (!topo.isConnected && topo.dataset.foi) return; topo.dataset.foi = 1; if (!eu() || !estado().esc) return; topo.replaceChildren(blocoMeu(adm)); prox.replaceChildren(...proximos(adm)); teste.replaceChildren(...(eu().papel === "dono" ? [blocoRobo()] : [])); };
    pintar(); return [cabeca("Avisos no Telegram", "O escritório avisa cada pessoa no celular, mesmo sem ninguém abrir o sistema."), topo, quando, prox, teste];
  }
  function blocoMeu(adm) {
    const t = meu(), eq = estado().equipe, lig = eq.filter((p) => p.telegram), falta = eq.filter((p) => !p.telegram), nomes = (l) => l.map((p) => primeiro(p.nome)).join(", ");
    return el("div.bloco", el("div.tg-meu", el("div", el("h2", "Seu Telegram"), el("p", t ? [el("span.selo.ok", "Ligado"), " " + (t.exemplo ? "de exemplo" : t.nome)] : "Ligue uma vez e pronto. Leva menos de um minuto.")),
      el("div.acoes", t ? [t.chat && robo && el("button", { onclick: () => mandar(t.chat, { titulo: "Mensagem de teste", linhas: ["Está funcionando."] }).then(() => recado("Mandei. Olhe o seu Telegram."), queixa) }, "Mandar um teste"), el("button.perigo", { onclick: () => gravarMeu(null) }, "Desligar")] : el("button.prim", { onclick: ligarMeu }, "Ligar meu Telegram"))),
      adm && eq.length > 1 && el("p.dica.tg-equipe", (lig.length ? "Já ligaram: " + nomes(lig) + ". " : "") + (falta.length ? "Ainda não ligaram: " + nomes(falta) + "." : "")));
  }
  function proximos(adm) {
    const t = Date.now(), l = lista().filter((a) => a.quando > t && (adm || a.para.includes(eu().email))).slice(0, 6), eq = estado().equipe;
    if (!l.length) return [el("h2", "Próximos avisos"), el("p.dica", "Nenhum aviso marcado. Quando houver prazo, custódia ou cobrança chegando, aparece aqui.")];
    const nomes = (x) => (x.para.length === eq.length && eq.length > 1 ? "toda a equipe" : x.para.map((e) => primeiro(eq.find((p) => p.email === e).nome)).join(", ")), testa = robo && meu() && meu().chat;
    return [el("h2", "Próximos avisos"), el("p.dica", "O que vai sair, quando e para quem."), el("ul.tg-lista", l.map((x) => el("li", el("small", quandoTxt(x.quando)), el("div", el("b", x.titulo), el("span", x.linhas[0]), el("small", "Para " + nomes(x))),
      testa && el("button", { onclick: () => mandar(meu().chat, x).then(() => recado("Mandei. Olhe o seu Telegram."), queixa) }, "Mandar agora para mim"))))];
  }
  function blocoRobo() {
    if (robo) return el("div.bloco.so-teste", el("h2", "Só para testar"), el("p", "O robô ", el("b", "@" + robo.user), " está conectado. Enquanto esta aba ficar aberta, os avisos chegam de verdade no horário certo."), el("div.acoes", el("button.perigo", { onclick: () => { robo = null; sessionStorage.removeItem("st-robo"); pintar(); recado("Robô desconectado."); } }, "Desconectar robô")));
    const cod = el("input", { type: "password", autocomplete: "off", spellcheck: false, placeholder: "Ex.: 123456789:AAE…" }), er = erroBox(), b = el("button.prim", { type: "submit" }, "Conectar robô");
    return el("form.bloco.so-teste", { noValidate: true, onsubmit: async (e) => {
      e.preventDefault(); const k = cod.value.trim(); if (!/^\d{5,}:[\w-]{20,}$/.test(k)) return mostrarErro(er, "Cole o código inteiro que o BotFather mandou. Ele tem números, dois-pontos e letras.", cod); b.disabled = true;
      try { const r = await tg("getMe", {}, k); robo = { token: k, user: r.username, nome: r.first_name }; sessionStorage.setItem("st-robo", JSON.stringify(robo)); if (meu() && meu().exemplo) await gravarMeu(null); document.activeElement.blur(); recado("Robô conectado. Agora ligue o seu Telegram."); pintar(); document.getElementById("palco").scrollTop = 0; }
      catch (x) { b.disabled = false; mostrarErro(er, x.message === "rede" ? "Não consegui falar com o Telegram. Confira a internet." : "O Telegram não reconheceu este código. Copie de novo no BotFather.", cod); }
    } }, el("h2", "Só para testar: receber de verdade"), el("p", "Crie um robô de teste e receba as mensagens no seu Telegram."),
      el("ol.passos-tg", el("li", "No Telegram, abra a conversa com ", el("a", { href: "https://t.me/BotFather", target: "_blank", rel: "noopener" }, "@BotFather"), " e mande /newbot."), el("li", "Escolha um nome e um usuário que termine em bot."), el("li", "Copie o código que ele mandar e cole aqui.")),
      campo("Código do robô", cod, "Fica só nesta aba e some quando você fechar. Não mande este código para ninguém."), er, el("div.acoes", b));
  }
  return { pagina, soltar, seguir, atualizar: () => pintar() };
}
export const SINO = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/>';
