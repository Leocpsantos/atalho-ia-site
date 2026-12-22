/* ==========================================================
   Atalho IA · site v7
   CONFIGURAÇÃO: número do WhatsApp, só dígitos (55 + DDD + número)
   ========================================================== */
const WHATSAPP = "5518996141788";
const MSG_PADRAO = "Olá! Vim pelo site da Atalho IA e quero conversar sobre uma solução para a minha empresa.";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function linkWhats(texto) {
  return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto || MSG_PADRAO);
}
function abrirWhats(texto) {
  // um <a> clicado abre uma única aba nova e mantém o site aberto
  const a = document.createElement("a");
  a.href = linkWhats(texto);
  a.target = "_blank";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---------- Links de WhatsApp ---------- */
$$("[data-wa]").forEach((a) => {
  a.href = linkWhats(MSG_PADRAO);
  a.target = "_blank";
  a.rel = "noopener";
});

/* ---------- Navegação ---------- */
const nav = $(".nav");
const menu = $("#menu");
const burger = $(".nav__burger");
const aoRolar = () => nav.classList.toggle("rolou", window.scrollY > 24);
aoRolar();
window.addEventListener("scroll", aoRolar, { passive: true });

function fecharMenu(devolverFoco) {
  if (!menu.classList.contains("aberto")) return;
  menu.classList.remove("aberto");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-label", "Abrir menu");
  if (devolverFoco) burger.focus();
}
burger.addEventListener("click", () => {
  const aberto = menu.classList.toggle("aberto");
  burger.setAttribute("aria-expanded", String(aberto));
  burger.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
});
$$("a", menu).forEach((a) => a.addEventListener("click", () => fecharMenu(false)));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target) && !burger.contains(e.target)) fecharMenu(false);
});

/* ---------- Demonstrações ---------- */
function contar(el) {
  const alvo = Number(el.dataset.alvo);
  const fmt = (n) => "R$ " + Math.round(n).toLocaleString("pt-BR");
  if (semMovimento) { el.textContent = fmt(alvo); return; }
  const t0 = performance.now();
  const passo = (t) => {
    const p = Math.min(1, (t - t0) / 1400);
    el.textContent = fmt(alvo * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

if ("IntersectionObserver" in window) {
  const ioDemo = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      const c = it.target;
      c.classList.add("ativo");
      if (c.classList.contains("cartao--painel")) contar($(".painel__num", c));
      ioDemo.unobserve(c);
    });
  }, { threshold: 0.35 });
  $$(".cartao").forEach((c) => ioDemo.observe(c));
} else {
  $$(".cartao").forEach((c) => c.classList.add("ativo"));
}

/* ---------- Paleta Ctrl+K ---------- */
const SVG_SETA = '<svg aria-hidden="true"><use href="#seta"/></svg>';
const COMANDOS = [
  { rotulo: "Montar um plano", acao: () => irPara("#plano"), dica: "" },
  { rotulo: "Projeto entregue", acao: () => irPara("#projeto"), dica: "" },
  { rotulo: "Setores atendidos", acao: () => irPara("#setores"), dica: "" },
  { rotulo: "Exemplos", acao: () => irPara("#demos"), dica: "" },
  { rotulo: "Um dia comum", acao: () => irPara("#segure"), dica: "" },
  { rotulo: "Como funciona", acao: () => irPara("#como"), dica: "" },
  { rotulo: "Perguntas frequentes", acao: () => irPara("#duvidas"), dica: "" },
  { rotulo: "Mapa do atalho", acao: () => { location.href = "mapa.html"; }, dica: "" },
  { rotulo: "Conversar no WhatsApp", acao: () => { fecharCmdk(); abrirWhats(MSG_PADRAO); }, dica: "↵" },
];
const cmdk = $("#cmdk");
const cmdkBusca = $("#cmdk-busca");
const cmdkLista = $("#cmdk-lista");
let cmdkSel = 0;
let cmdkFiltrados = COMANDOS;
let focoAntes = null;

function irPara(sel) {
  fecharCmdk(false);
  if (sel === "#topo") { window.scrollTo({ top: 0, behavior: semMovimento ? "auto" : "smooth" }); return; }
  const alvo = $(sel);
  alvo.scrollIntoView({ behavior: semMovimento ? "auto" : "smooth" });
  const titulo = $("h2[tabindex]", alvo);
  if (titulo) titulo.focus({ preventScroll: true });
}
function desenharCmdk() {
  const q = cmdkBusca.value.trim().toLowerCase();
  const tira = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  cmdkFiltrados = COMANDOS.filter((c) => tira(c.rotulo).includes(tira(q)));
  cmdkSel = Math.min(cmdkSel, Math.max(0, cmdkFiltrados.length - 1));
  cmdkLista.innerHTML = "";
  if (!cmdkFiltrados.length) {
    cmdkLista.innerHTML = '<li class="cmdk__vazio">Nada encontrado. Pressione Enter para falar conosco no WhatsApp.</li>';
    cmdkBusca.removeAttribute("aria-activedescendant");
    return;
  }
  cmdkFiltrados.forEach((c, i) => {
    const li = document.createElement("li");
    li.className = "cmdk__item";
    li.id = "cmdk-op-" + i;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", String(i === cmdkSel));
    li.innerHTML = SVG_SETA + "<span></span>" + (c.dica ? "<kbd>" + c.dica + "</kbd>" : "");
    li.querySelector("span").textContent = c.rotulo;
    li.addEventListener("click", () => c.acao());
    li.addEventListener("pointermove", () => { if (cmdkSel !== i) { cmdkSel = i; marcarCmdk(); } });
    cmdkLista.appendChild(li);
  });
  marcarCmdk();
}
function marcarCmdk() {
  $$(".cmdk__item", cmdkLista).forEach((li, i) => li.setAttribute("aria-selected", String(i === cmdkSel)));
  const ativo = $("#cmdk-op-" + cmdkSel);
  if (ativo) { cmdkBusca.setAttribute("aria-activedescendant", ativo.id); ativo.scrollIntoView({ block: "nearest" }); }
}
const fundoDaPagina = [$("main"), $(".nav"), $(".rodape"), $(".wa"), $(".skip")];
function abrirCmdk() {
  document.dispatchEvent(new Event("atalho:fechar-lista"));
  focoAntes = document.activeElement;
  cmdk.hidden = false;
  cmdkBusca.value = "";
  cmdkSel = 0;
  desenharCmdk();
  cmdkBusca.focus();
  document.body.style.overflow = "hidden";
  fundoDaPagina.forEach((el) => el && (el.inert = true));
}
function fecharCmdk(devolverFoco = true) {
  if (cmdk.hidden) return;
  cmdk.hidden = true;
  document.body.style.overflow = "";
  fundoDaPagina.forEach((el) => el && (el.inert = false));
  if (devolverFoco && focoAntes && focoAntes.focus) focoAntes.focus({ preventScroll: true });
}
cmdkBusca.addEventListener("input", () => { cmdkSel = 0; desenharCmdk(); });
cmdkBusca.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); cmdkSel = (cmdkSel + 1) % Math.max(1, cmdkFiltrados.length); marcarCmdk(); }
  if (e.key === "ArrowUp") { e.preventDefault(); cmdkSel = (cmdkSel - 1 + cmdkFiltrados.length) % Math.max(1, cmdkFiltrados.length); marcarCmdk(); }
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    if (cmdkFiltrados[cmdkSel]) cmdkFiltrados[cmdkSel].acao();
    else { fecharCmdk(); abrirWhats(MSG_PADRAO); }
  }
  if (e.key === "Tab") e.preventDefault();
});
$$("[data-abrir-paleta]").forEach((b) => b.addEventListener("click", abrirCmdk));
$$("[data-fechar-paleta]").forEach((b) => b.addEventListener("click", fecharCmdk));

/* ---------- Teclado global ---------- */
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key || "").toLowerCase() === "k") {
    e.preventDefault();
    cmdk.hidden ? abrirCmdk() : fecharCmdk();
    return;
  }
  if (e.key === "Escape") { fecharCmdk(); fecharMenu(true); }
});

/* ---------- Menu: marca a seção que está sendo lida ---------- */
const linksMenu = $$("a", menu);
if ("IntersectionObserver" in window) {
  const ioMenu = new IntersectionObserver((itens) => itens.forEach((it) => {
    const link = linksMenu.find((a) => a.hash === "#" + it.target.id);
    if (!link) return;
    if (it.isIntersecting) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }), { rootMargin: "-45% 0px -55% 0px" });
  linksMenu.forEach((a) => { const alvo = $(a.hash); if (alvo) ioMenu.observe(alvo); });
}

/* ---------- Botão flutuante: some quando já há um botão do WhatsApp à vista ---------- */
const wa = $(".wa");
if ("IntersectionObserver" in window) {
  const aVista = new Set();
  const ioWa = new IntersectionObserver((itens) => {
    itens.forEach((it) => (it.isIntersecting ? aVista.add(it.target) : aVista.delete(it.target)));
    wa.classList.toggle("oculto", aVista.size > 0);
  });
  [$(".hero"), $("#plano-folha"), $(".agente__pe"), $("#contato")].forEach((el) => el && ioWa.observe(el));
}

$("#ano").textContent = new Date().getFullYear();
