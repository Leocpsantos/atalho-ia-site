/* ==========================================================
   Atalho IA · interações extras
   1. Atalhos de teclado do site (? mostra a lista)
   2. Perguntas frequentes abrindo com animação
   ========================================================== */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const digitando = (el) => !!(el && el.closest && el.closest("input, textarea, select, [contenteditable='true']"));

  /* ---------- Aviso rápido (toast) ---------- */
  const aviso = document.createElement("div");
  aviso.className = "aviso";
  aviso.setAttribute("role", "status");
  aviso.setAttribute("aria-live", "polite");
  document.body.appendChild(aviso);
  let timerAviso = 0;
  function avisar(tecla, texto) {
    aviso.innerHTML = "";
    if (tecla) {
      const k = document.createElement("kbd");
      k.textContent = tecla;
      aviso.appendChild(k);
    }
    aviso.appendChild(document.createTextNode(texto));
    aviso.classList.add("visivel");
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => aviso.classList.remove("visivel"), 1800);
  }

  /* ==========================================================
     1. Atalhos de teclado
     ========================================================== */
  const irPara = (sel) => () => {
    const el = $(sel);
    if (!el) return;
    el.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
    const t = $("h2[tabindex]", el);
    if (t) setTimeout(() => t.focus({ preventScroll: true }), calmo ? 0 : 600);
  };
  const ATALHOS = [
    { tecla: "1", nome: "Montar um plano", acao: irPara("#plano") },
    { tecla: "2", nome: "Projeto entregue", acao: irPara("#projeto") },
    { tecla: "3", nome: "Setores", acao: irPara("#setores") },
    { tecla: "4", nome: "Exemplos", acao: irPara("#demos") },
    { tecla: "5", nome: "Como funciona", acao: irPara("#como") },
    { tecla: "6", nome: "Dúvidas", acao: irPara("#duvidas") },
    { tecla: "0", nome: "Voltar ao topo", acao: () => window.scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" }) },
    { tecla: "/", nome: "Escrever o seu caso", acao: () => { irPara("#plano")(); setTimeout(() => { const c = $("#pedido"); if (c) { c.focus({ preventScroll: true }); c.select(); } }, calmo ? 0 : 700); } },
    { tecla: "M", nome: "Mapa do atalho", acao: () => { location.href = "mapa.html"; } },
    { tecla: "G", nome: "Tour guiado com o Tec", acao: () => window.tec && window.tec.tour() },
    { tecla: "Ctrl K", nome: "Buscar no site", acao: null },
    { tecla: "?", nome: "Mostrar esta lista", acao: null },
  ];

  const painel = document.createElement("div");
  painel.className = "atalhos";
  painel.hidden = true;
  painel.innerHTML = `
    <div class="atalhos__fundo" data-fechar></div>
    <div class="atalhos__caixa" role="dialog" aria-modal="true" aria-labelledby="atalhos-titulo">
      <header class="atalhos__cab">
        <h2 id="atalhos-titulo">Atalhos do teclado</h2>
        <button type="button" class="atalhos__fechar" data-fechar aria-label="Fechar">×</button>
      </header>
      <p class="atalhos__sub">Use as teclas para ir direto a cada parte do site.</p>
      <ul class="atalhos__lista"></ul>
    </div>`;
  document.body.appendChild(painel);
  const lista = $(".atalhos__lista", painel);
  ATALHOS.forEach((a) => {
    const li = document.createElement("li");
    const teclas = a.tecla.split(" ").map((t) => "<kbd>" + t + "</kbd>").join("");
    li.innerHTML = "<span></span><span class='atalhos__teclas'>" + teclas + "</span>";
    li.firstChild.textContent = a.nome;
    lista.appendChild(li);
  });

  let focoAntes = null;
  const fundo = ["main", ".nav", ".rodape", ".wa", ".skip", ".tec"].map((s) => $(s));
  function abrirAtalhos() {
    focoAntes = document.activeElement;
    painel.hidden = false;
    fundo.forEach((el) => el && (el.inert = true));
    $(".atalhos__fechar", painel).focus();
  }
  function fecharAtalhos() {
    if (painel.hidden) return;
    painel.hidden = true;
    fundo.forEach((el) => el && (el.inert = false));
    if (focoAntes && focoAntes.focus) focoAntes.focus({ preventScroll: true });
  }
  $$("[data-fechar]", painel).forEach((b) => b.addEventListener("click", fecharAtalhos));
  document.addEventListener("atalho:fechar-lista", fecharAtalhos);
  $$("[data-abrir-atalhos]").forEach((b) => b.addEventListener("click", abrirAtalhos));

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return;
    if (digitando(e.target)) return;
    const cmdk = $("#cmdk");
    if (cmdk && !cmdk.hidden) return;
    const tecla = e.key;

    if (tecla === "Escape") { fecharAtalhos(); return; }
    if (tecla === "?") { e.preventDefault(); painel.hidden ? abrirAtalhos() : fecharAtalhos(); return; }
    if (!painel.hidden) return;

    const a = ATALHOS.find((x) => x.acao && x.tecla.toLowerCase() === tecla.toLowerCase());
    if (!a) return;
    e.preventDefault();
    a.acao();
    avisar(a.tecla, a.nome);
  });

  /* ==========================================================
     2. Perguntas frequentes abrindo com animação
     ========================================================== */
  if (!calmo && "animate" in Element.prototype) {
    $$(".duvidas__lista details").forEach((d) => {
      const resumo = $("summary", d);
      const conteudo = $("p", d);
      let animacao = null;
      resumo.addEventListener("click", (e) => {
        e.preventDefault();
        if (animacao) animacao.cancel();
        if (d.open) {
          const h = conteudo.offsetHeight;
          animacao = conteudo.animate([{ height: h + "px", paddingBottom: "26px", opacity: 1 }, { height: "0px", paddingBottom: "0px", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4,0,.2,1)" });
          animacao.onfinish = () => { d.open = false; animacao = null; };
        } else {
          d.open = true;
          const h = conteudo.offsetHeight;
          animacao = conteudo.animate([{ height: "0px", paddingBottom: "0px", opacity: 0 }, { height: h + "px", paddingBottom: "26px", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
          animacao.onfinish = () => { animacao = null; };
        }
      });
    });
  }

})();
