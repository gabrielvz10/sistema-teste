// ONLY FOR TESTING: a year of invented cases in several areas, so the charts have something to show. Every id starts with "exemplo-".
import { daArea } from "./casos.js";
export function exemplos(hoje) {
  let k = 514735; const sorte = () => (k = (k * 16807) % 2147483647) / 2147483647, um = (l) => l[Math.floor(sorte() ** 1.5 * l.length)], z = (n) => String(n).padStart(2, "0");
  const N = "André,Bruno,Caio,Diego,Felipe,Gustavo,Igor,João,Leandro,Marcos,Natan,Otávio,Paulo,Renan,Tiago,Vitor,Wesley,Ana,Carla,Júlia".split(","), S = "Trovalengo,Bambalengo,Xarupelo,Gurupelo,Tiburungo,Patavengo,Carambelo,Fuzarengo,Pitutelo,Lambarengo,Zabelengo,Quitandelo,Jaburango,Sarapelo,Zumbarelo".split(",");
  // area, subjects, other sides, courts
  const A = [["Trabalhista", ["Horas extras", "Verbas da rescisão", "Vínculo de emprego", "Acidente de trabalho"], ["Mercado Zimbalango", "Oficina Trapezongo", "Padaria Bilungo"], ["Vara do Trabalho de Vitória", "Vara do Trabalho de Cariacica"]],
    ["Família e sucessões", ["Divórcio", "Pensão alimentícia", "Guarda dos filhos", "Inventário"], ["Rita Quitandelo", "Pedro Jaburango", "Lúcia Sarapelo"], ["Vara de Família da Serra", "Vara de Família de Vitória"]],
    ["Cível", ["Indenização", "Cobrança", "Contrato"], ["Condomínio Tirulengo", "Reforma Pirambelo"], ["Vara Cível de Vitória", "Vara Cível de Vila Velha"]],
    ["Previdenciário", ["Aposentadoria", "BPC", "Auxílio por incapacidade"], [""], ["Justiça Federal de Vitória"]],
    ["Consumidor", ["Nome negativado", "Cobrança indevida", "Produto com defeito"], ["Loja Catapimbo", "Telefonia Bilulengo"], ["Juizado Especial da Serra"]],
    ["Criminal", ["Furto (art. 155)", "Ameaça (art. 147)", "Estelionato (art. 171)"], [""], ["Fórum de Vitória"]]];
  const Q = [8, 11, 9, 13, 10, 14, 12, 16, 13, 17, 15, 21], l = [], [a, m, d] = hoje.split("-").map(Number);
  Q.forEach((q, i) => { const b = new Date(a, m - 1 - (11 - i), 1), fim = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), atual = i === 11;
    for (let j = 0; j < q; j++) { const dia = 1 + Math.floor((j + sorte()) / q * fim); if (atual && dia > d) continue;
      const f = b.getFullYear() + "-" + z(b.getMonth() + 1) + "-" + z(dia), [area, as, cs, fs] = um(A), x = sorte(), aberto = x > 0.92 - i * 0.045, y = sorte(), resultado = aberto ? "" : area === "Família e sucessões" && y > 0.75 ? "concluido" : y < 0.42 + i * 0.01 ? "ganhou" : y < 0.72 ? (area === "Criminal" ? "ganhou" : "acordo") : "perdeu";
      const cd = area === "Criminal", valor = um([2500, 3000, 2000, 3500, 4000, 5000, 6000]) + i * 50, pg = sorte(), exito = cd || ((area === "Trabalhista" || area === "Previdenciário") && pg < 0.4), pagamento = exito && (aberto || resultado === "perdeu") ? "exito" : pg < 0.66 || i < 7 ? "pago" : pg < 0.88 ? "parcelado" : "pendente";
      l.push(["exemplo-" + i + "-" + j, { autuado: (um(N) + " " + um(S)).toUpperCase(), area, fase: cd ? "" : aberto && j % 3 === 0 ? daArea(area).fora[1] : "Na Justiça", crime: um(as), contraria: um(cs), extras: {}, valor, estado: "ES", numeroProcesso: "", forum: um(fs), audienciaMarcada: !aberto, semAudiencia: false, dataAudiencia: aberto ? "" : f, horaAudiencia: aberto ? "" : z(9 + Math.floor(sorte() * 8)) + ":00", resultado, pagamento, ...(pagamento === "parcelado" ? { parcelasTotal: 4, valorPago: valor / 2 } : {}), dataFechamento: f, criadoEm: f + "T12:00:00.000Z", criadoPor: "Exemplo", qtdArquivos: 0 }]); } });
  return l;
}
