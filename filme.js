/* Filme de fundo (v1): um vídeo só, do topo ao contato, comandado pela rolagem.
   Os quadros (assets/filme/) vêm de 04-Codigo-fonte-canvas/video-site/gravar.js.
   - T (0 a 10.4) é o momento do filme. pontos() diz em que altura da página cada momento acontece.
   - Setores (faixa Areia) mostra o mesmo momento, na versão de dia: a borda da seção vira o corte entre noite e dia.
   - Com "reduzir movimento" ou economia de dados, fica só um quadro parado. Sem JS, o fundo liso de sempre. */
(function () {
  var FIM = 10.4, DIA0 = 6.9, DIA1 = 8.5, VERSAO = "1";
  var FORMATOS = { largo: { w: 1280, h: 720, n: 261, d: 41 }, alto: { w: 540, h: 960, n: 157, d: 25 } };
  // véu escuro por momento, para o texto continuar legível: [T, força]
  var VEU = {
    largo: [[0, .3], [.7, .46], [1.2, .46], [2, .4], [3.2, .4], [4, .62], [4.7, .7], [5.3, .7], [6, .2], [7.2, .2], [8.5, .3], [9.35, .6], [9.8, .72], [10.4, .76]],
    alto: [[0, .45], [.7, .6], [1.2, .6], [2, .5], [4, .7], [5.3, .76], [6, .3], [7, .25], [7.15, .66], [8.5, .55], [9.35, .7], [10.4, .78]]
  };
  var raiz = document.documentElement, areia = document.getElementById("setores");
  if (!window.fetch || !window.createImageBitmap) return;

  var parado = matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&]movimento/.test(location.search);
  if (navigator.connection && navigator.connection.saveData) parado = true;

  function tela(classe, pai, antes) {
    var c = document.createElement("canvas"); c.className = classe; c.setAttribute("aria-hidden", "true");
    pai.insertBefore(c, antes || null); return c;
  }
  var noite = tela("filme", document.body, document.body.firstChild);
  var dia = !parado && areia ? tela("filme filme--dia", areia, areia.firstChild) : null;

  var nome, F, vez = 0, seqN, seqD;

  /* ---------- sequência: baixa aos poucos, decodifica só o que está por perto ---------- */
  function Sequencia(pasta, total) {
    var blobs = new Array(total), prontos = new Map(), pedindo = new Set(), minha = vez;
    function url(i) { return "assets/filme/" + pasta + "/" + ("00" + i).slice(-3) + ".webp?v=" + VERSAO; }
    function baixar(i) {
      if (blobs[i]) return Promise.resolve();
      return fetch(url(i)).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { blobs[i] = b; if (minha === vez) pedir(); }).catch(function () {});
    }
    function perto(i) { // quadro já baixado mais próximo
      for (var d = 0; d < total; d++) { if (blobs[i - d]) return i - d; if (blobs[i + d]) return i + d; }
      return -1;
    }
    function decodificar(i) {
      if (i < 0 || i >= total || !blobs[i] || prontos.has(i) || pedindo.has(i)) return;
      pedindo.add(i);
      createImageBitmap(blobs[i]).then(function (b) {
        pedindo.delete(i);
        if (minha !== vez) { b.close(); return; }
        prontos.set(i, b); pedir();
      }, function () { pedindo.delete(i); });
    }
    function limpar(i) { prontos.forEach(function (b, k) { if (Math.abs(k - i) > 14) { b.close(); prontos.delete(k); } }); }
    return {
      total: total, baixar: baixar,
      // devolve os quadros para desenhar em p (fracionário): [base, seguinte, mistura]
      em: function (p, sentido) {
        var i = Math.min(total - 1, Math.floor(p)), f = p - i, k = perto(i);
        if (k < 0) return null;
        decodificar(k); decodificar(i + 1);
        for (var j = 2; j < 7; j++) decodificar(i + j * sentido);
        limpar(i);
        if (prontos.has(i)) return [prontos.get(i), prontos.get(i + 1), f];
        var melhor = null, dist = 1e9;
        prontos.forEach(function (b, q) { var d = Math.abs(q - i); if (d < dist) { dist = d; melhor = b; } });
        return melhor ? [melhor, null, 0] : null;
      },
      fim: function () { prontos.forEach(function (b) { b.close(); }); prontos.clear(); }
    };
  }

  /* ---------- onde cada momento acontece na página ---------- */
  var pts = [[0, 0]], faixa = [1e9, 1e9], passos = [].slice.call(document.querySelectorAll("#acorde .acorde__item"));
  function medir() {
    var vh = innerHeight, sy = scrollY, p = [[0, 0]];
    function cx(sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(); return { t: r.top + sy, h: r.height, b: r.bottom + sy }; }
    function meio(sel, T) { var r = cx(sel); if (r) p.push([r.t + r.h / 2 - vh / 2, T]); }
    function par(sel, A, B) { var r = cx(sel); if (!r) return; if (r.h > vh * 1.05) p.push([r.t - vh * .12, A], [r.b - vh * .92, B]); else p.push([r.t + r.h / 2 - vh / 2, (A + B) / 2]); }
    par("#demos", 1.95, 3.15);
    par("#calculadora", 3.85, 4.15);
    var pal = cx(".como__palco");
    if (pal && pal.h) p.push([pal.t + pal.h / 2 - vh * .8, 6], [pal.t + pal.h / 2 - vh * .45, 7]);
    var s = cx("#setores");
    if (s) { p.push([s.t - vh * .9, 7.15], [s.b - vh * .5, 8.2], [s.b, 8.5]); faixa = [s.t - vh, s.b]; }
    var j = cx("#projeto"); if (j) p.push([j.b - vh * .75, 8.8]);
    meio("#duvidas", 9.35);
    meio("#contato", 10);
    p.push([raiz.scrollHeight - vh, FIM]);
    var ok = [p[0]];
    for (var i = 1; i < p.length; i++) { var u = ok[ok.length - 1]; if (p[i][0] > u[0] + 1 && p[i][1] >= u[1]) ok.push(p[i]); }
    pts = ok;
  }
  function tab(t, x) {
    if (x <= t[0][0]) return t[0][1];
    for (var i = 1; i < t.length; i++) if (x <= t[i][0]) { var a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return t[t.length - 1][1];
  }

  /* ---------- desenho ---------- */
  function pintar(c, q, cor, forca, lateral) {
    var x = c.getContext("2d", { alpha: false });
    x.globalAlpha = 1; x.drawImage(q[0], 0, 0);
    if (q[1] && q[2] > .02) { x.globalAlpha = q[2]; x.drawImage(q[1], 0, 0); x.globalAlpha = 1; }
    if (lateral) { var g = x.createLinearGradient(0, 0, c.width, 0); g.addColorStop(0, "rgba(" + cor + "," + Math.min(.92, forca + .18) + ")"); g.addColorStop(.62, "rgba(" + cor + "," + forca + ")"); g.addColorStop(1, "rgba(" + cor + "," + forca * .7 + ")"); x.fillStyle = g; }
    else x.fillStyle = "rgba(" + cor + "," + forca + ")";
    x.fillRect(0, 0, c.width, c.height);
  }
  var T = null, alvo = 0, quadro = 0, antes = 0, ultimo = -1, aceso = -1;
  function pedir() { if (!quadro && !document.hidden) quadro = requestAnimationFrame(passo); }
  function passo(agora) {
    quadro = 0;
    var dt = Math.min(64, agora - antes || 16); antes = agora;
    var y = scrollY; alvo = parado ? .9 : tab(pts, y);
    if (T === null) T = alvo;
    var falta = alvo - T, sentido = falta < 0 ? -1 : 1;
    T = Math.abs(falta) < .002 ? alvo : T + falta * (1 - Math.exp(-dt / 110));

    var q = seqN.em(T / FIM * (seqN.total - 1), sentido);
    if (q) {
      pintar(noite, q, "10,18,32", parado ? .62 : tab(VEU[nome], T), nome === "largo" && T < 9.6);
      if (ultimo < 0) { noite.classList.add("on"); if (!parado) { raiz.classList.add("tem-filme"); medir(); } ultimo = 1; }
    }
    if (dia && seqD && y > faixa[0] - innerHeight && y < faixa[1] + innerHeight) {
      var qd = seqD.em(Math.max(0, Math.min(1, (T - DIA0) / (DIA1 - DIA0))) * (seqD.total - 1), sentido);
      if (qd) { pintar(dia, qd, "244,241,234", nome === "alto" ? .78 : .72, false); dia.classList.add("on"); }
    }
    // "Como funciona": as teclas acendem conforme as camadas se separam
    var n = T < 6.05 ? 0 : Math.min(4, 1 + Math.floor((T - 6.05) / .24));
    if (n !== aceso && !parado) { aceso = n; passos.forEach(function (e, i) { e.classList.toggle("on", i < n); }); }
    if (T !== alvo) pedir();
  }

  /* ---------- carga: primeiro quadro, depois de salto em salto até completar ---------- */
  function iniciar() {
    vez++; if (seqN) seqN.fim(); if (seqD) seqD.fim();
    nome = innerWidth / innerHeight < .9 ? "alto" : "largo"; F = FORMATOS[nome];
    noite.width = F.w; noite.height = F.h;
    seqN = Sequencia(nome, F.n); seqD = null;
    if (parado) { seqN.baixar(Math.round(.9 / FIM * (F.n - 1))); return; }
    if (dia) { dia.width = F.w; dia.height = F.h; seqD = Sequencia(nome + "-dia", F.d); }
    medir();
    var minha = vez, fila = [], vistos = {}, esqueleto = 0, ativos = 0;
    function por(s, i, id) { if (!vistos[id + i]) { vistos[id + i] = 1; fila.push([s, i]); } }
    // antes de rolar, só um esqueleto leve (1 quadro a cada 16); o resto vem na primeira rolagem, do mais perto para o mais longe
    [16, 8, 4, 2, 1].forEach(function (salto) {
      if (salto === 8) esqueleto = fila.length;
      var i; for (i = 0; i < F.n; i += salto) por(seqN, i, "n");
      if (seqD) for (i = 0; i < F.d; i += salto) por(seqD, i, "d");
    });
    function proximo() {
      if (minha !== vez || !fila.length || (!rolou && esqueleto <= 0)) return;
      var f = fila.shift(); esqueleto--; ativos++;
      f[0].baixar(f[1]).then(function () { ativos--; proximo(); });
    }
    continuar = function () { for (var k = ativos; k < 6; k++) proximo(); };
    seqN.baixar(Math.round(tab(pts, scrollY) / FIM * (F.n - 1))).then(function () { continuar(); });
  }

  var rolou = scrollY > 10, continuar = function () {};
  addEventListener("scroll", function () { if (!rolou && scrollY > 10) { rolou = true; continuar(); } pedir(); }, { passive: true });
  document.addEventListener("visibilitychange", pedir);
  var espera;
  function remedir() {
    clearTimeout(espera);
    espera = setTimeout(function () { if ((innerWidth / innerHeight < .9 ? "alto" : "largo") !== nome) iniciar(); else medir(); pedir(); }, 150);
  }
  addEventListener("resize", remedir);
  addEventListener("load", remedir);
  if (window.ResizeObserver) new ResizeObserver(remedir).observe(document.body);
  iniciar();
})();
