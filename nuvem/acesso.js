// Runs before each tool: who I am, what I may do and the office's data, left here by the main page (app.html).
(function () {
  var a = null; try { a = JSON.parse(sessionStorage.getItem("sistema-acesso")); } catch (e) {}
  if (!a || window.top === window) { location.replace("../app.html"); a = a || { pode: {}, escritorio: {}, equipe: [] }; }
  var app = location.pathname.replace(/\/[^/]*$/, "").split("/").pop();
  var n = function (f) { return a.papel === "dono" || a.papel === "admin" ? (f === "documentos" ? 3 : 2) : Number((a.pode || {})[f] ?? (f === "prazos" ? (a.pode || {}).agenda : 0)) || 0; };
  window.Acesso = { nome: a.nome, admin: a.papel === "dono" || a.papel === "admin", escritorio: a.escritorio, equipe: a.equipe, nivel: n, mexe: n(app) >= 2 };
  if (n(app) < 2) document.documentElement.setAttribute("data-so-ver", "");
})();
