/* ==========================================================
   Segure a tecla (#segure)
   Um dia de trabalho escrito por extenso. Enquanto a tecla está apertada,
   a linha laranja risca o repetitivo, trecho por trecho, e sobra só o que
   precisa de gente. Inspirado na poesia de apagar (blackout poetry).
   - Segurar: 2,4 s até o fim. Soltar antes: volta rápido.
   - Toque curto, clique de leitor de tela ou "reduzir movimento": vai sozinho até o fim.
   ========================================================== */
(() => {
  const sec = document.querySelector("#segure");
  if (!sec) return;
  const tecla = sec.querySelector(".segure__tecla");
  const rotulo = sec.querySelector(".segure__rotulo");
  const aviso = sec.querySelector(".segure__aviso");
  const riscos = [...sec.querySelectorAll(".segure__texto s")];
  const calmo = !/[?&]movimento\b/.test(location.search) && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IDA = 2400, VOLTA = 350, TOQUE = 300;

  let p = 0, sentido = 0, quadro = 0, antes = 0, inicio = 0, apertada = false, pronto = false;

  function pintar() {
    tecla.style.setProperty("--seg", p.toFixed(3));
    riscos.forEach((s, i) => {
      const k = Math.max(0, Math.min(1, p * riscos.length - i));
      s.style.setProperty("--k", (k * 100).toFixed(1) + "%");
      s.classList.toggle("riscado", k > 0.6);
    });
  }
  function passo(agora) {
    const dt = Math.min(50, agora - antes);
    antes = agora;
    p = Math.max(0, Math.min(1, p + (sentido > 0 ? dt / IDA : -dt / VOLTA)));
    pintar();
    if (p === 1) terminar();
    quadro = (sentido > 0 && p < 1) || (sentido < 0 && p > 0) ? requestAnimationFrame(passo) : 0;
  }
  function ir(s) {
    sentido = s;
    if (calmo) { p = s > 0 ? 1 : 0; pintar(); if (p) terminar(); return; }
    if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  }
  function terminar() {
    pronto = true;
    sec.classList.add("feito");
    rotulo.textContent = "Ver de novo";
    aviso.textContent = "Sobrou: atender bem, fechar negócio e pensar no próximo passo.";
  }
  function recomecar() {
    pronto = false;
    p = 0;
    pintar();
    sec.classList.remove("feito");
    rotulo.textContent = "Segure para riscar";
    aviso.textContent = "";
  }

  function apertar() {
    if (apertada) return;
    apertada = true;
    inicio = performance.now();
    tecla.classList.add("apertada");
    if (pronto) recomecar();
    ir(1);
  }
  function soltar() {
    if (!apertada) return;
    apertada = false;
    tecla.classList.remove("apertada");
    if (!pronto && performance.now() - inicio > TOQUE) ir(-1);
  }

  tecla.addEventListener("pointerdown", (e) => { if (e.button === 0) apertar(); });
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", () => { if (apertada) { inicio = 0; soltar(); } }); // o dedo começou a rolar a página
  window.addEventListener("blur", soltar);
  tecla.addEventListener("contextmenu", (e) => e.preventDefault());
  tecla.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) apertar();
  });
  tecla.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); soltar(); } });
  tecla.addEventListener("blur", soltar);
  // leitores de tela disparam só o clique, sem ponteiro
  tecla.addEventListener("click", (e) => { if (e.detail === 0 && !apertada) { if (pronto) recomecar(); ir(1); } });

  window.segure = { mostrar() { if (pronto) recomecar(); ir(1); } }; // o Tec usa no chat
})();
