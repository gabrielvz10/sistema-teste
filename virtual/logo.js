// The office's own logo on the walls, rug and screens; without one, its name written out.
export function logoDoEscritorio() {
  const e = window.Acesso.escritorio; if (e.logo) return e.logo;
  const c = document.createElement("canvas"), g = c.getContext("2d"), nome = e.nome || "Escritório"; c.width = 1200; c.height = 620;
  const linhas = [""]; let px = 190; const fonte = () => (g.font = "600 " + px + 'px "Sora", system-ui, sans-serif');
  const quebrar = () => { fonte(); linhas.length = 1; linhas[0] = ""; nome.split(/\s+/).forEach((p) => { const t = (linhas[linhas.length - 1] + " " + p).trim(); if (g.measureText(t).width > 1120 && linhas[linhas.length - 1]) linhas.push(p); else linhas[linhas.length - 1] = t; }); };
  do { quebrar(); px -= 8; } while ((linhas.length > 3 || linhas.some((l) => g.measureText(l).width > 1140)) && px > 50);
  g.fillStyle = "#dcae4a"; g.textAlign = "center"; g.textBaseline = "middle"; const alt = (px + 8) * 1.15; linhas.forEach((l, i) => g.fillText(l, 600, 310 + (i - (linhas.length - 1) / 2) * alt)); return c.toDataURL();
}
