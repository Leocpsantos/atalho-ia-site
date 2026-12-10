/* Vídeo de fundo do topo. Só carrega com movimento permitido, sem economia de dados e com a aba visível.
   O loop some e volta com um fade para esconder a emenda. Sem JS ou com "reduzir movimento", o topo continua como era. */
(function () {
  var caixa = document.querySelector(".hero__video");
  var v = caixa && caixa.querySelector("video");
  if (!v) return;
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&]movimento/.test(location.search);
  var poupa = navigator.connection && navigator.connection.saveData;
  if (reduz || poupa) return;

  var FADE = 0.7;
  var hero = document.getElementById("topo");
  var visivel = true, pronto = false;

  function tocar() {
    if (!pronto || !visivel || document.hidden) { v.pause(); return; }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  v.addEventListener("loadeddata", function () {
    pronto = true; caixa.hidden = false;
    requestAnimationFrame(function () { caixa.classList.add("on"); });
    tocar();
  });
  v.addEventListener("error", function () { caixa.hidden = true; });
  v.addEventListener("timeupdate", function () {
    var d = v.duration || 0;
    caixa.classList.toggle("some", d > 0 && v.currentTime > d - FADE);
  });
  document.addEventListener("visibilitychange", tocar);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; tocar(); }).observe(hero);
  }
  v.src = v.getAttribute("data-src");
  v.load();
})();
