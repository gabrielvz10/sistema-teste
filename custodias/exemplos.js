// ONLY FOR TESTING: a year of invented custodies, so the charts have something to show. Every id starts with "exemplo-".
export function exemplos(hoje) {
  let k = 7; const sorte = () => (k = (k * 16807) % 2147483647) / 2147483647, um = (l) => l[Math.floor(sorte() ** 1.5 * l.length)], z = (n) => String(n).padStart(2, "0");
  const N = "André,Bruno,Caio,Diego,Felipe,Gustavo,Igor,João,Leandro,Marcos,Natan,Otávio,Paulo,Renan,Tiago,Vitor,Wesley,Ana,Carla,Júlia".split(","), S = "Trovalengo,Bambalengo,Xarupelo,Gurupelo,Tiburungo,Patavengo,Carambelo,Fuzarengo,Pitutelo,Lambarengo,Zabelengo,Quitandelo,Jaburango,Sarapelo,Zumbarelo".split(",");
  const C = ["Tráfico de drogas", "Furto", "Roubo", "Receptação", "Porte ilegal de arma", "Lesão corporal", "Ameaça", "Estelionato"], F = ["Fórum de Vitória", "Fórum da Serra", "Fórum de Vila Velha", "Fórum de Cariacica", "Fórum de Guarapari", "Fórum de Linhares"], Q = [8, 11, 9, 13, 10, 14, 12, 16, 13, 17, 15, 21], l = [];
  const [a, m, d] = hoje.split("-").map(Number);
  Q.forEach((q, i) => { const b = new Date(a, m - 1 - (11 - i), 1), fim = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), atual = i === 11;
    for (let j = 0; j < q; j++) { const dia = 1 + Math.floor((j + sorte()) / q * fim); if (atual && dia > d) continue; const f = b.getFullYear() + "-" + z(b.getMonth() + 1) + "-" + z(dia), x = sorte(), solto = x < 0.6 + i * 0.012, espera = atual && dia > d - 4, valor = um([2500, 3000, 2000, 3500, 4000, 5000, 6000]) + i * 50, pg = sorte();
      l.push(["exemplo-" + i + "-" + j, { autuado: (um(N) + " " + um(S)).toUpperCase(), valor, estado: "ES", numeroProcesso: "", crime: um(C), forum: um(F), audienciaMarcada: true, dataAudiencia: f, horaAudiencia: z(9 + Math.floor(sorte() * 8)) + ":00", resultado: espera ? "" : solto ? "alvara" : "presa", pagamento: !solto || espera ? "pendente" : pg < 0.62 || i < 8 ? "pago" : pg < 0.85 ? "parcelado" : "pendente", ...(solto && !espera && i >= 8 && pg >= 0.62 && pg < 0.85 ? { parcelasTotal: 4, valorPago: valor / 2 } : {}), dataFechamento: f, criadoEm: f + "T12:00:00.000Z", criadoPor: "Exemplo", qtdArquivos: 0 }]); } });
  return l;
}
