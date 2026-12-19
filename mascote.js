/* ==========================================================
   Tec · mascote e assistente da Atalho IA
   - Uma tecla de atalho com olhos de LED. Fica parado no canto inferior
     esquerdo: respira, pisca, olha para o cursor e, de vez em quando,
     acena ou balança a antena. A posição é toda do CSS (styles.css).
   - Clique: abre o assistente com respostas prontas sobre a empresa
     (não é uma IA generativa; o que ele não sabe vai para o WhatsApp).
   - Tour: a página rola até cada seção e o Tec explica do canto.
   ========================================================== */
(function () {
  const WHATS = "5518996141788";
  // "reduzir movimento" do sistema desliga as animações; ?movimento na URL liga de novo (para testar)
  const calmo = !/[?&]movimento\b/.test(location.search) && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // any-*: notebooks com tela de toque também contam como "tem mouse"
  const fino = window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);

  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } };
  const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  function abrirWhats(texto) {
    const a = document.createElement("a");
    a.href = "https://wa.me/" + WHATS + "?text=" + encodeURIComponent(texto);
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ---------- O personagem ---------- */
  const SVG = `
  <svg class="tec__svg" viewBox="0 0 120 150" aria-hidden="true">
    <defs>
      <linearGradient id="tec-corpo" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="#2A4164"/><stop offset=".55" stop-color="#1B2B44"/><stop offset="1" stop-color="#15233A"/>
      </linearGradient>
      <radialGradient id="tec-brilho" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#FF6A2B" stop-opacity=".6"/><stop offset="1" stop-color="#FF6A2B" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse class="tec__sombra" cx="60" cy="144" rx="30" ry="4" fill="#060C16" opacity=".55"/>
    <g class="tec__perna tec__perna--e"><rect x="38" y="118" width="14" height="22" rx="7" fill="#15233A"/><rect x="35" y="134" width="20" height="9" rx="4.5" fill="#FF6A2B"/></g>
    <g class="tec__perna tec__perna--d"><rect x="68" y="118" width="14" height="22" rx="7" fill="#15233A"/><rect x="65" y="134" width="20" height="9" rx="4.5" fill="#FF6A2B"/></g>
    <g class="tec__corpo">
      <rect class="tec__braco tec__braco--e" x="4" y="66" width="12" height="30" rx="6" fill="#22344F"/>
      <rect class="tec__braco tec__braco--d" x="104" y="66" width="12" height="30" rx="6" fill="#22344F"/>
      <g class="tec__antena">
        <path d="M60 30 V12" stroke="#8A97AB" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>
        <circle class="tec__luz" cx="60" cy="8" r="11" fill="url(#tec-brilho)"/>
        <circle cx="60" cy="8" r="5.5" fill="#FF6A2B"/>
      </g>
      <rect x="12" y="36" width="96" height="88" rx="28" fill="#060C16"/>
      <rect x="12" y="28" width="96" height="86" rx="28" fill="url(#tec-corpo)"/>
      <rect x="13" y="29" width="94" height="84" rx="27" fill="none" stroke="#FFFFFF" stroke-opacity=".08"/>
      <rect x="24" y="42" width="72" height="46" rx="16" fill="#0A1220"/>
      <g class="tec__olhos">
        <rect class="tec__olho" x="38" y="54" width="11" height="18" rx="5.5" fill="#FF6A2B"/>
        <rect class="tec__olho" x="71" y="54" width="11" height="18" rx="5.5" fill="#FF6A2B"/>
      </g>
      <path class="tec__boca" d="M53 79 Q60 84 67 79" fill="none" stroke="#8A97AB" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M53 104 L67 90 M58 90 H67 V99" fill="none" stroke="#FF6A2B" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;

  const raiz = document.createElement("div");
  raiz.className = "tec";
  raiz.innerHTML = `
    <div class="tec__balao" id="tec-balao" role="status" aria-live="polite" hidden>
      <p class="tec__fala"></p>
      <div class="tec__acoes"></div>
    </div>
    <button class="tec__boneco" type="button" aria-label="Abrir o assistente da Atalho IA" aria-expanded="false" aria-controls="tec-chat">${SVG}</button>
    <section class="tec-chat" id="tec-chat" role="dialog" aria-label="Assistente da Atalho IA" hidden>
      <header class="tec-chat__cab">
        <span class="tec-chat__avatar">${SVG}</span>
        <span><b>Tec</b><small>assistente da Atalho IA</small></span>
        <button class="tec-chat__fechar" type="button" aria-label="Fechar o assistente">×</button>
      </header>
      <div class="tec-chat__msgs" aria-live="polite"></div>
      <div class="tec-chat__atalhos"></div>
      <form class="tec-chat__form" autocomplete="off">
        <label class="sr" for="tec-pergunta">Escreva a sua pergunta</label>
        <input id="tec-pergunta" type="text" maxlength="200" placeholder="Pergunte algo sobre a Atalho IA">
        <button type="submit" aria-label="Enviar pergunta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 L18 6 M9 6 H18 V15"/></svg></button>
      </form>
      <p class="tec-chat__nota mono">Respostas automáticas · dúvidas específicas vão para o WhatsApp</p>
    </section>`;
  document.body.appendChild(raiz);

  const boneco = $(".tec__boneco", raiz);
  const balao = $(".tec__balao", raiz);
  const fala = $(".tec__fala", raiz);
  const acoes = $(".tec__acoes", raiz);
  const chat = $(".tec-chat", raiz);
  const msgs = $(".tec-chat__msgs", raiz);
  const atalhos = $(".tec-chat__atalhos", raiz);
  const form = $(".tec-chat__form", raiz);
  const campo = $("#tec-pergunta");

  /* ---------- Posição ----------
     Fixo no canto, pelo CSS. Em telas sem margem livre ao lado do conteúdo,
     o Tec fica abaixado, só com os olhos de fora, e se levanta (classe
     "em-cena") quando fala, no tour ou com o chat aberto. */
  let emTour = false;
  function atualizarCena() {
    raiz.classList.toggle("em-cena", emTour || !chat.hidden || !balao.hidden);
  }

  /* ---------- Expressões ---------- */
  function piscar() {
    raiz.classList.add("piscando");
    setTimeout(() => raiz.classList.remove("piscando"), 160);
  }
  (function cicloPiscar() {
    setTimeout(() => { piscar(); cicloPiscar(); }, 2500 + Math.random() * 3500);
  })();
  function acenar() {
    if (calmo) return;
    raiz.classList.remove("acenando");
    void raiz.offsetWidth; // reinicia a animação
    raiz.classList.add("acenando");
    setTimeout(() => raiz.classList.remove("acenando"), 1300);
  }
  function feliz() {
    raiz.classList.add("feliz");
    setTimeout(() => raiz.classList.remove("feliz"), 1400);
  }

  function balancarAntena() {
    if (calmo) return;
    raiz.classList.add("antena");
    setTimeout(() => raiz.classList.remove("antena"), 1700);
  }
  // de vez em quando, um gesto pequeno (abaixado, os braços não aparecem: só a antena)
  const dePe = window.matchMedia("(min-width: 1360px)");
  if (!calmo) (function cicloGestos() {
    setTimeout(() => {
      if (!document.hidden && !raiz.classList.contains("em-cena")) {
        if (dePe.matches && !raiz.classList.contains("discreto") && Math.random() < 0.35) acenar(); else balancarAntena();
      }
      cicloGestos();
    }, 9000 + Math.random() * 8000);
  })();

  // olhos acompanham o cursor
  if (fino && !calmo) {
    const olhos = $(".tec__boneco .tec__olhos", raiz);
    let quadro = 0;
    document.addEventListener("pointermove", (e) => {
      if (quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        const r = olhos.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        olhos.style.transform = "translate(" + ((dx / d) * 4).toFixed(2) + "px," + ((dy / d) * 3).toFixed(2) + "px)";
      });
    }, { passive: true });
  }

  /* ---------- Balão de fala ---------- */
  function falar(texto, botoes) {
    // uma fala nova cancela o "fechar sozinho" da fala anterior (senão ele fecharia o convite)
    clearTimeout(timerRapido);
    raiz.classList.remove("convite");
    fala.textContent = texto;
    acoes.innerHTML = "";
    (botoes || []).forEach(([rotulo, acao, principal]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tec__btn" + (principal ? " tec__btn--principal" : "");
      b.textContent = rotulo;
      b.addEventListener("click", acao);
      acoes.appendChild(b);
    });
    balao.hidden = false;
    atualizarCena();
    balao.classList.remove("entra");
    void balao.offsetWidth;
    balao.classList.add("entra");
  }
  function calar() { balao.hidden = true; raiz.classList.remove("convite"); atualizarCena(); }

  /* ---------- Tour pelo site ---------- */
  const PASSOS = [
    { alvo: ".paleta", texto: "Comece por aqui: escreva o que toma o seu tempo e aperte Enter. A mensagem chega direto no nosso WhatsApp." },
    { alvo: ".bento", texto: "Estas são exemplos do que dá para construir: leitura de contratos, painéis e sistemas." },
    { alvo: ".calc__resultado", texto: "Na calculadora, você ajusta os números e vê quantas horas por mês uma tarefa repetitiva custa." },
    { alvo: "#acorde", texto: "O processo tem quatro passos. Você sabe o prazo e o valor antes de começar." },
    { alvo: ".agente", texto: "Escolha o seu setor e veja a IA trabalhando: o que o cliente vê e o que acontece por trás." },
    { alvo: ".enter", texto: "Quando quiser conversar, é só apertar esta tecla. Ou clique no Tec para tirar dúvidas." },
  ];
  let passo = -1;
  let destacado = null;

  function limparDestaque() {
    if (destacado) destacado.classList.remove("tec-destaque");
    destacado = null;
  }

  async function irParaPasso(i) {
    passo = i;
    calar();
    limparDestaque();
    const p = PASSOS[i];
    const el = document.querySelector(p.alvo);
    if (!el) { proximo(); return; }
    await enquadrar(el);
    if (!emTour || passo !== i) return;
    destacado = el;
    el.classList.add("tec-destaque");
    acenar();
    const ultimo = i === PASSOS.length - 1;
    falar((i + 1) + "/" + PASSOS.length + " · " + p.texto, [
      [ultimo ? "Concluir" : "Próximo", ultimo ? concluirTour : proximo, true],
      ["Sair", sairTour],
    ]);
  }
  function proximo() { if (passo < PASSOS.length - 1) irParaPasso(passo + 1); else concluirTour(); }

  function iniciarTour() {
    if (!document.querySelector(".paleta")) { location.href = "./"; return; } // página do mapa: o tour fica na inicial
    fecharChat();
    emTour = true;
    guardar("tec-visto", "1");
    irParaPasso(0);
  }
  function encerrar() {
    emTour = false;
    limparDestaque();
    calar();
  }
  function sairTour() { encerrar(); falarRapido("Tudo bem! Quando precisar, é só clicar no Tec."); }
  function concluirTour() {
    encerrar();
    feliz();
    falarRapido("Tour concluído! Clique no Tec se tiver alguma dúvida.");
  }
  let timerRapido = 0;
  function falarRapido(texto) {
    clearTimeout(timerRapido);
    falar(texto, []);
    timerRapido = setTimeout(calar, 4500);
  }

  /* ---------- Assistente: usa o cérebro (tec-cerebro.js) ---------- */
  const MSG_PADRAO = "Olá! Vim pelo site da Atalho IA e quero conversar.";

  /* ---------- Comandos: o Tec faz coisas no site (v3) ----------
     O cérebro (tec-cerebro.js) devolve { executar: { tipo, ... } } quando a
     pessoa pede algo ("me mostra a calculadora", "calcula 2 h com 3 pessoas",
     "abre o mapa de uma clínica"...). Aqui a página rola até lá, mostra o
     resultado e o Tec comenta do canto. */
  const aguardar = (ms) => new Promise((ok) => setTimeout(ok, ms));
  function rolarAte(el, folga = 90) {
    const topo = window.scrollY + el.getBoundingClientRect().top - folga;
    window.scrollTo({ top: Math.max(0, topo), behavior: calmo ? "auto" : "smooth" });
    return aguardar(calmo ? 60 : 950);
  }
  // centraliza o elemento no espaço acima do balão (scrollIntoView também rolaria seções com overflow)
  const ALTURA_BALAO = 240;
  function enquadrar(el) {
    const sobra = window.innerHeight - 90 - ALTURA_BALAO - el.getBoundingClientRect().height;
    return rolarAte(el, 90 + Math.max(0, sobra / 2));
  }
  function destacar(el, ms = 2800) {
    el.classList.add("tec-destaque");
    setTimeout(() => el.classList.remove("tec-destaque"), ms);
  }
  async function mostrarNoSite(alvo, foco, nome) {
    fecharChat();
    if (alvo === "#topo" && document.querySelector(".paleta")) {
      window.scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" });
      await aguardar(calmo ? 60 : 1000);
      feliz();
      falarRapido("Topo! Rápido assim é que é atalho.");
      return;
    }
    const sec = document.querySelector(alvo);
    if (!sec) { location.href = alvo === "#mapa" ? "mapa.html" : "./" + alvo; return; }
    await rolarAte(sec);
    const el = (foco && sec.querySelector(foco)) || sec.querySelector("h2") || sec;
    destacar(el);
    if (nome) falarRapido("Chegamos: " + nome + ".");
  }
  function ajustarControle(id, valor) {
    const el = document.getElementById(id);
    if (!el || valor == null) return;
    const min = Number(el.min), max = Number(el.max), passo = Number(el.step) || 1;
    el.value = String(Math.max(min, Math.min(max, Math.round(valor / passo) * passo)));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  async function preencherCalculadora(a) {
    fecharChat();
    const sec = document.querySelector("#calculadora");
    if (!sec) { location.href = "./#calculadora"; return; }
    await rolarAte(sec, 70);
    if (a.tarefa) { const chip = sec.querySelector('.calc__chip[data-tarefa="' + a.tarefa + '"]'); if (chip) chip.click(); }
    ajustarControle("calc-min", a.minutos);
    ajustarControle("calc-pes", a.pessoas);
    const res = sec.querySelector(".calc__resultado");
    if (res) { await enquadrar(res); destacar(res, 3400); falarRapido("Olha o resultado aí, em destaque."); }
  }
  async function montarMapa(a) {
    fecharChat();
    const sec = document.querySelector("#mapa");
    if (!sec) { location.href = "mapa.html?atalho&ex=" + encodeURIComponent(a.exemplo); return; }
    await rolarAte(sec, 70);
    const chip = sec.querySelector('[data-exemplo="' + a.exemplo + '"]');
    if (chip) chip.click();
    await aguardar(450);
    const botao = document.getElementById("mapa-atalho");
    if (botao) botao.click();
    const quadro = sec.querySelector(".mapa__quadro");
    if (quadro) { await enquadrar(quadro); destacar(quadro, 3400); falarRapido("Atalho desenhado: os passos laranja a IA assume."); }
  }
  async function abrirDuvida(a) {
    fecharChat();
    const d = Array.from(document.querySelectorAll(".duvidas__lista details")).find((item) => item.querySelector("summary").textContent.includes(a.chave));
    if (!d) return mostrarNoSite("#duvidas", ".duvidas__lista details", "as dúvidas");
    await rolarAte(d, 160);
    if (!d.open) d.querySelector("summary").click();
    destacar(d, 3000);
  }
  function fazerTec(o) {
    if (o === "acenar") acenar();
    else if (o === "abaixar") { fecharChat(); raiz.classList.add("discreto"); }
  }
  function executar(acao) {
    if (!acao) return;
    if (acao.tipo === "whats") abrirWhats(acao.mensagem || MSG_PADRAO);
    else if (acao.tipo === "tour") iniciarTour();
    else if (acao.tipo === "secao" || acao.tipo === "mostrar") mostrarNoSite(acao.alvo, acao.foco, acao.nome);
    else if (acao.tipo === "calc") preencherCalculadora(acao);
    else if (acao.tipo === "mapa") montarMapa(acao);
    else if (acao.tipo === "duvida") abrirDuvida(acao);
    else if (acao.tipo === "clicar") { const el = document.querySelector(acao.alvo); if (el) { fecharChat(); el.click(); } }
    else if (acao.tipo === "tec") fazerTec(acao.acao);
  }

  // reserva caso o cérebro não carregue
  function responderSimples(pergunta) {
    return {
      texto: "Essa é melhor responder numa conversa com a nossa equipe. Quer enviar a sua pergunta pelo WhatsApp?",
      acoes: [{ tipo: "whats", rotulo: "Enviar pelo WhatsApp", mensagem: "Olá! Vim pelo site da Atalho IA e tenho uma pergunta: " + pergunta }],
      sugestoes: [],
    };
  }
  function responder(pergunta) {
    try {
      return window.TecCerebro ? window.TecCerebro.responder(pergunta) : responderSimples(pergunta);
    } catch (e) {
      return responderSimples(pergunta);
    }
  }

  function adicionarMsg(tipo, texto, acoes) {
    const m = document.createElement("div");
    m.className = "tec-msg tec-msg--" + tipo;
    texto.split("\n\n").forEach((par, i) => {
      if (i) m.appendChild(document.createElement("br"));
      if (i) m.appendChild(document.createElement("br"));
      m.appendChild(document.createTextNode(par));
    });
    if (acoes && acoes.length) {
      const caixa = document.createElement("div");
      caixa.className = "tec-msg__acoes";
      acoes.forEach((a, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tec__btn" + (i === 0 ? " tec__btn--principal" : "");
        b.textContent = a.rotulo;
        b.addEventListener("click", () => executar(a));
        caixa.appendChild(b);
      });
      m.appendChild(caixa);
    }
    msgs.appendChild(m);
    msgs.scrollTop = msgs.scrollHeight;
  }

  // sugestões abaixo da conversa mudam conforme o assunto
  const SUGESTOES_INICIAIS = ["Me mostra a calculadora", "O que vocês fazem?", "Quanto custa?", "Fazer um tour pelo site", "Falar no WhatsApp"];
  function mostrarSugestoes(lista) {
    atalhos.innerHTML = "";
    (lista && lista.length ? lista : SUGESTOES_INICIAIS).slice(0, 4).forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tec-chip";
      b.textContent = s;
      b.addEventListener("click", () => {
        if (/^fazer um tour/i.test(s)) { iniciarTour(); return; }
        perguntar(s);
      });
      atalhos.appendChild(b);
    });
  }

  function digitarResposta(pergunta) {
    const d = document.createElement("div");
    d.className = "tec-msg tec-msg--tec tec-msg--digitando";
    d.innerHTML = "<i></i><i></i><i></i>";
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    raiz.classList.add("pensando");
    const r = responder(pergunta);
    // respostas mais longas "pensam" um pouco mais
    const espera = calmo ? 0 : Math.min(1400, 450 + r.texto.length * 4);
    setTimeout(() => {
      d.remove();
      raiz.classList.remove("pensando");
      adicionarMsg("tec", r.texto, r.acoes);
      mostrarSugestoes(r.sugestoes);
      if (r.naoEntendeu) piscar(); else if (!r.executar) feliz();
      if (r.executar) setTimeout(() => executar(r.executar), 1100);
    }, espera);
  }

  function perguntar(texto) {
    adicionarMsg("voce", texto);
    digitarResposta(texto);
  }

  mostrarSugestoes();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = campo.value.trim();
    if (!q) return;
    campo.value = "";
    perguntar(q);
  });

  let chatIniciado = false;
  function abrirChat() {
    if (emTour) encerrar();
    calar();
    raiz.classList.remove("discreto");
    chat.hidden = false;
    boneco.setAttribute("aria-expanded", "true");
    atualizarCena();
    if (!chatIniciado) {
      chatIniciado = true;
      adicionarMsg("tec", "Oi! Aqui é o Tec, assistente da Atalho IA. Pergunte do seu jeito sobre serviços, preço, prazo ou o seu setor.\n\nDica: conte quanto tempo uma tarefa leva, como \"2 horas por dia, 3 pessoas\", e o Tec faz a conta do mês.\n\nE dá pra pedir coisas: \"me mostra o projeto\", \"calcula 1 hora por dia com 3 pessoas\", \"abre o mapa de uma loja\" ou \"volta pro topo\".");
    }
    acenar();
    setTimeout(() => campo.focus({ preventScroll: true }), 50);
  }
  function fecharChat() {
    if (chat.hidden) return;
    chat.hidden = true;
    boneco.setAttribute("aria-expanded", "false");
    atualizarCena();
  }
  boneco.addEventListener("click", () => (chat.hidden ? abrirChat() : fecharChat()));
  $(".tec-chat__fechar", raiz).addEventListener("click", () => { fecharChat(); boneco.focus(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!chat.hidden) { fecharChat(); boneco.focus(); }
    else if (emTour) sairTour();
  });
  boneco.addEventListener("pointerenter", () => { if (!emTour) acenar(); });

  /* ---------- Entrada na primeira visita ---------- */
  function apresentar() {
    // no celular não há espaço livre no topo: o tour fica só no clique no Tec
    if (!fino || !document.querySelector(".paleta")) { guardar("tec-visto", "1"); return; }
    falar("Oi! Um tour de 30 segundos?", [
      ["Mostrar o site", iniciarTour, true],
      ["Agora não", () => { guardar("tec-visto", "1"); calar(); }],
    ]);
    raiz.classList.add("convite"); // ao lado do Tec, sem cobrir o título
    setTimeout(() => { if (raiz.classList.contains("convite")) { guardar("tec-visto", "1"); calar(); } }, 9000);
  }
  if (!ler("tec-visto")) {
    let rolou = false;
    // rolar a página responde o convite do tour com um "agora não"
    window.addEventListener("scroll", () => {
      rolou = true;
      if (raiz.classList.contains("convite")) { guardar("tec-visto", "1"); calar(); }
    }, { passive: true });
    const entrar = () => setTimeout(() => {
      if (!chat.hidden || emTour || rolou) return;
      acenar();
      apresentar();
    }, calmo ? 600 : 4400); // espera a cena do topo terminar
    // com a abertura, conta o tempo a partir de quando ela sai
    let entrou = false;
    const entrarUmaVez = () => { if (!entrou) { entrou = true; entrar(); } };
    if (document.documentElement.classList.contains("com-intro") && !window.atalhoIntroFim) {
      document.addEventListener("atalho:intro-fim", entrarUmaVez, { once: true });
      setTimeout(entrarUmaVez, 6000);
    } else entrarUmaVez();
  }

  window.tec = {
    tour: iniciarTour,
    comemorar(texto) { feliz(); acenar(); falarRapido(texto); },
  };
})();
