/* ==========================================================
   Atalho IA · A mesa de trabalho (topo e #plano)
   Os papéis que tomam o dia ficam espalhados numa mesa. Conforme a página
   rola, eles se recolhem para baixo da folha do plano (#plano-folha).
   - WebGL2 puro, sem biblioteca. As sombras são calculadas (retângulo
     desfocado), por isso ficam suaves como numa foto.
   - Duas passadas: as sombras, que são o caro, vão para um mapa de luz com
     metade da resolução; a cor sai na resolução cheia. Custa 1/4 do total.
   - Em movimento, se a placa de vídeo não acompanha, a resolução cai e
     volta à nítida ao parar. Sem placa de vídeo, ou se nem assim ela
     acompanhar, entra a foto reserva.
   - Só desenha quando algo muda: parada, a mesa não gasta nada.
   - Cada papel é um problema: clicar nele preenche o plano (plano.js).
   - Com "reduzir movimento", os papéis ficam parados. Sem WebGL, entra a
     imagem assets/mesa/mesa-parada.webp (CSS).
   As imagens dos papéis saem de 04-Codigo-fonte-canvas/mesa/.
   ========================================================== */
(() => {
  const mesa = document.querySelector("#mesa");
  const tela = document.querySelector("#mesa-tela");
  const folha = document.querySelector("#plano-folha");
  if (!mesa || !tela || !folha) return;
  const calmo = !/[?&]movimento\b/.test(location.search) && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = tela.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
  const info = gl && gl.getExtension("WEBGL_debug_renderer_info");
  const porSoftware = gl && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
  if (!gl || porSoftware) return mesa.classList.add("sem-webgl");

  /* Papéis, de baixo para cima. w e h: tamanho em "alturas de A4".
     largo: [x, y, giro em graus] em fração da tela, no computador.
     alto: o mesmo no celular, com y contado do fim do texto até o fim do topo.
     sob: onde a ponta aparece sob a folha do plano [lado, posição 0-1, quanto aparece 0-1, giro].
     cantos: quanto cada canto levanta (se, sd, ie, id), em px. */
  const PAPEIS = [
    { id: "relatorio", w: .707, h: 1, largo: [.965, .37, 9], alto: [.90, .30, 8], sob: ["d", .60, .34, 1.5], cantos: [6, 20, 4, 10], pedido: "montar o relatório do mês" },
    { id: "ficha", w: .707, h: 1, largo: [.60, .87, -7], alto: [.14, .98, -9], sob: ["e", .66, .36, -1.2], cantos: [14, 4, 6, 4], pedido: "controlar a manutenção das máquinas" },
    { id: "planilha", w: 1, h: .707, largo: [.80, .76, 5], alto: [.66, .92, 6], sob: ["d", .24, .30, -1], cantos: [4, 16, 5, 14], pedido: "juntar as planilhas de vendas" },
    { id: "contrato", w: .707, h: 1, largo: [.70, .375, -5], alto: [.29, .44, -6], sob: ["e", .27, .40, 1], cantos: [26, 8, 5, 6], pedido: "ler contratos para achar prazos" },
    { id: "pedido", w: .60, h: .423, largo: [.93, .885, -11], alto: [1.0, .78, -12], sob: ["d", .84, .30, 2], cantos: [8, 10, 10, 26], pedido: "passar pedidos para a planilha" },
    { id: "agenda", w: .50, h: .70, largo: [.855, .43, 3], alto: [.72, .50, 4], sob: ["e", .90, .34, 2], cantos: [8, 30, 6, 12], pedido: "confirmar e remarcar horários" },
    { id: "recibo", w: .235, h: .616, largo: [.985, .62, 16], alto: [.97, .12, 18], sob: ["d", .43, .22, -3], cantos: [40, 50, 30, 46], pedido: "lançar notas e despesas no sistema" },
    { id: "fone", w: .30, h: .62, largo: [.745, .735, -13], alto: [.50, .80, -10], sob: ["e", .48, .20, -2], cantos: [0, 0, 0, 0], alto3d: 9, pedido: "responder clientes no WhatsApp" },
    { id: "n1", w: .25, h: .25, largo: [.81, .20, 6], alto: [.52, .16, 5], sob: ["e", .12, .16, -5], cantos: [2, 4, 26, 34], pedido: "cobrar notas em atraso" },
    { id: "n2", w: .25, h: .25, largo: [.605, .60, -8], alto: [.09, .70, -6], sob: ["d", .10, .16, 4], cantos: [2, 2, 36, 24], pedido: "confirmar consultas por telefone" },
    { id: "n3", w: .25, h: .25, largo: [.895, .70, -4], alto: [.82, .80, 3], sob: ["d", .72, .13, -4], cantos: [2, 2, 22, 38], pedido: "passar pedidos para a planilha" },
  ];
  const N = PAPEIS.length;

  /* ---------- Shaders ---------- */
  const COMUM = `#version 300 es
  precision highp float; precision highp int;
  #define N ${N}
  uniform vec4 uA[N]; // x, y, z, giro
  uniform vec4 uB[N]; // meia largura, meia altura, curva, vidro
  uniform vec4 uC[N]; // cantos
  uniform int uI;
  float alt(vec2 q, vec4 c, float b) {
    vec4 d = max(vec4(q.y - q.x, q.x + q.y, -q.x - q.y, q.x - q.y) - .55, 0.) / 1.45;
    return dot(c, d * d) + b * q.y * q.y;
  }`;
  const VS = COMUM + `
  layout(location=0) in vec2 q;
  uniform vec3 uCam; uniform vec2 uTilt, uMesa; // uCam: meia largura, meia altura, distância
  out vec3 P; out vec3 Nn; out vec2 uv;
  void main() {
    vec3 n = vec3(0., 0., 1.);
    if (uI < 0) P = vec3(q * uMesa, 0.);
    else {
      vec4 a = uA[uI], b = uB[uI], c = uC[uI];
      float h = alt(q, c, b.z), e = .06;
      vec2 g = vec2(alt(q + vec2(e, 0.), c, b.z) - alt(q - vec2(e, 0.), c, b.z), alt(q + vec2(0., e), c, b.z) - alt(q - vec2(0., e), c, b.z)) / (2. * e) / b.xy;
      float s = sin(a.w), k = cos(a.w); mat2 R = mat2(k, s, -s, k);
      P = vec3(a.xy + R * (q * b.xy), a.z + h);
      n = normalize(vec3(-(R * g) * 1.5, 1.));
    }
    Nn = n; uv = q * vec2(.5, -.5) + .5;
    float y = P.y * uTilt.x + P.z * uTilt.y, z = -P.y * uTilt.y + P.z * uTilt.x, w = uCam.z - z;
    gl_Position = vec4(P.x * uCam.z / uCam.x, y * uCam.z / uCam.y, 0., w);
  }`;
  const FS_COMUM = COMUM + `
  in vec3 P; in vec3 Nn; in vec2 uv;
  uniform sampler2D uT;
  out vec4 cor;
  const vec2 LUZ = vec2(-.62, .74); // quanto o raio anda em x,y para cada px de altura
`;
  // 1ª passada: quanto de sol (r) e de luz do ambiente (g) chega em cada ponto, e de que papel ele é (b)
  const FS_LUZ = FS_COMUM + `
  vec4 erf4(vec4 x) { vec4 s = sign(x), a = abs(x); x = 1. + (.278393 + (.230389 + .078108 * (a * a)) * a) * a; x *= x; return s - s / (x * x); }
  float ret(vec2 p, vec2 hs, float sg) { vec4 e = erf4(vec4(hs.x - p.x, hs.x + p.x, hs.y - p.y, hs.y + p.y) * .7071 / sg); return .25 * (e.x + e.y) * (e.z + e.w); }
  void main() {
    if (uI >= 0 && texture(uT, uv).a < .5) discard;
    float base = uI < 0 ? 0. : uA[uI].z, sol = 1., amb = 1.;
    for (int j = 0; j < N; j++) {
      vec4 a = uA[j]; if (a.z <= base || j == uI) continue;
      vec4 b = uB[j]; float s = sin(a.w), k = cos(a.w), dz = a.z - P.z; mat2 R = mat2(k, -s, s, k);
      vec2 q = R * (P.xy + LUZ * dz - a.xy);
      dz = max(dz + alt(clamp(q / b.xy, -1., 1.), uC[j], b.z), .5);
      q = R * (P.xy + LUZ * dz - a.xy);
      sol *= 1. - .94 * ret(q, b.xy, .9 + dz * .20);
      amb *= 1. - .55 * exp(-dz / 90.) * ret(R * (P.xy - a.xy), b.xy, 3. + dz * .9);
    }
    cor = vec4(sqrt(vec2(sol, amb)), float(uI + 2) / 255., 1.);
  }`;
  // 2ª passada: papel, janela e a luz da 1ª
  const FS = FS_COMUM + `
  uniform sampler2D uLuz; uniform vec2 uDoc, uEsc; uniform vec4 uJanela; uniform float uTom;
  // amplia o mapa de luz só com pontos do mesmo papel, para a sombra não vazar na borda
  vec2 luz() {
    vec2 p = gl_FragCoord.xy * uEsc - .5, i = floor(p), f = p - i, s = vec2(0.), t = vec2(0.); float w = 0., v = 0.;
    ivec2 m = textureSize(uLuz, 0) - 1;
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
      vec3 l = texelFetch(uLuz, clamp(ivec2(i) + ivec2(x, y), ivec2(0), m), 0).rgb;
      float k = (x == 0 ? 1. - f.x : f.x) * (y == 0 ? 1. - f.y : f.y) + .002;
      t += l.rg * k; v += k;
      if (abs(l.b * 255. - float(uI + 2)) < .5) { s += l.rg * k; w += k; }
    }
    s = w > 0. ? s / w : t / v;
    return s * s;
  }
  float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  // luz de janela: duas colunas por três linhas de vidro, inclinadas e com borda macia
  float janela(vec2 p) {
    p = (p - uJanela.xy) / uJanela.z; p = mat2(.88, -.47, .30, .95) * p;
    vec2 v = abs(fract(p * vec2(1., 1.) + .5) - .5);
    float m = .085, vidro = smoothstep(.5, .5 - m, v.x) * smoothstep(.5, .5 - m, v.y);
    return vidro * smoothstep(1.62, 1.40, abs(p.x + .5) + .6) * smoothstep(1.66, 1.40, abs(p.y));
  }
  void main() {
    vec2 sa = luz(); float sol = sa.x, amb = sa.y;
    float raio = janela(P.xy + LUZ * P.z);
    vec3 L = normalize(vec3(LUZ, 1.)); float d = max(dot(normalize(Nn), L), 0.) / L.z;
    vec3 alb; float al = 1.;
    if (uI < 0) {
      vec2 g = P.xy + uDoc; float r = ruido(g * .9) * .5 + ruido(g * vec2(.05, .011)) * .5;
      alb = vec3(.0125, .0275, .066) * (.80 + .42 * r);
      raio *= .8;
    } else { vec4 t = texture(uT, uv); vec2 bd = min(uv, 1. - uv) / fwidth(uv); al = t.a * clamp(min(bd.x, bd.y) + .3, 0., 1.); alb = pow(t.rgb / max(t.a, .001), vec3(2.2)) * .92; }
    vec3 c = alb * (vec3(.30, .37, .52) * amb + vec3(1.02, .90, .74) * (.10 + .82 * raio) * sol * d);
    if (uI >= 0 && uB[uI].w > 0.) c += vec3(.5, .56, .66) * .05 * smoothstep(.25, 1., uv.x + 1. - uv.y);
    c = c * (1. + c * .10) / (1. + c * .22); // segura o branco
    c = pow(c * uTom, vec3(1. / 2.2)) + (hash(gl_FragCoord.xy) - .5) / 255.;
    cor = vec4(c, 1.) * al;
  }`;
  function programa(fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(s)); });
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) { const U = {}; return { p, u: (n) => (n in U ? U[n] : (U[n] = gl.getUniformLocation(p, n))) }; }
    console.warn(gl.getProgramInfoLog(p));
    return null;
  }

  /* ---------- Preparação (refeita se o navegador perder o contexto) ---------- */
  const LADO = 22;
  let prog, sombra, mapa, alvoMapa, texturas = [], indices = 0;
  function preparar() {
    prog = programa(FS); sombra = programa(FS_LUZ);
    if (!prog || !sombra) { prog = null; return false; }
    mapa = gl.createTexture(); alvoMapa = gl.createFramebuffer(); lm = [0, 0];
    const v = [], ix = [];
    for (let y = 0; y <= LADO; y++) for (let x = 0; x <= LADO; x++) v.push(x / LADO * 2 - 1, y / LADO * 2 - 1);
    for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const a = y * (LADO + 1) + x, b = a + LADO + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    indices = ix.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const af = gl.getExtension("EXT_texture_filter_anisotropic");
    texturas = PAPEIS.map((p) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    });
    return true;
  }

  /* ---------- Medidas (só no carregamento e quando a tela muda) ---------- */
  const TILT = .40, sin = Math.sin, cos = Math.cos, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let W = 0, H = 0, D = 0, topo = 0, fim = 0, heroH = 0, destino = null;
  const noPlano = (mx, my, t) => { const y = my * D / (D * cos(t) - my * sin(t)); return [mx * (D + y * sin(t)) / D, y]; };
  function medir() {
    W = tela.clientWidth; H = tela.clientHeight;
    if (!W || !H) return;
    D = H * 1.9;
    const m = mesa.getBoundingClientRect(), f = folha.getBoundingClientRect();
    topo = m.top + scrollY; fim = topo + m.height; heroH = mesa.querySelector(".hero").offsetHeight;
    destino = { x: f.left + f.width / 2 - W / 2, y: f.top + scrollY - topo, w: f.width, h: f.height };
    const largo = W >= 900, A4 = largo ? lim(Math.min(heroH * .56, W * .33), 300, 560) : lim(W * .72, 230, 400);
    const base = Math.min(heroH, H * 1.15), larg = Math.min(W, 1800);
    const texto = mesa.querySelector(".hero__nota").getBoundingClientRect().bottom + scrollY - topo + (innerWidth < 374 ? 44 : 14);
    PAPEIS.forEach((p, i) => {
      const [fx, fy, g] = largo ? p.largo : p.alto;
      p.hw = p.w * A4 / 2; p.hh = p.h * A4 / 2;
      // no celular nenhum papel sobe em cima do texto
      const piso = texto + p.hh * .95 + p.hw * Math.abs(sin(g * Math.PI / 180));
      const [x, y] = noPlano((fx - .5) * larg, H / 2 - (largo ? fy * base : Math.max(piso, texto + fy * (heroH + 60 - texto))), TILT);
      p.de = { x, y: H / 2 - y, g: -g * Math.PI / 180 }; // y no documento, a partir do topo da mesa
      const [lado, pos, sai, giro] = p.sob, s = lado === "e" ? -1 : 1;
      p.ate = { x: destino.x + s * (destino.w / 2 + p.hw * (2 * sai - 1)), y: destino.y + Math.min(destino.h * pos, 130 + pos * 760), g: -giro * Math.PI / 180 };
      p.z0 = 3 + i * 5 + (p.alto3d || 0);
      p.lev = p.lev || 0; p.levAlvo = 0;
    });
    precisa();
  }

  /* ---------- Quadro ---------- */
  const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4);
  const suave = (t) => t * t * (3 - 2 * t), sai = (t) => 1 - Math.pow(1 - t, 3.2);
  let quadro = 0, pS = 0, inicio = 0, antes = 0, sobre = -1, estado = null;
  function precisa() { if (!quadro) quadro = requestAnimationFrame(desenhar); }

  /* Resolução: nítida parada; em movimento, cai até a placa de vídeo acompanhar */
  function desistir() { prog = null; estado = null; clearTimeout(espera); apontar(-1); mesa.classList.add("sem-webgl"); }
  let escala = 1, travadas = 0, boas = 0, subidas = 0, continuo = false, tempos = [], espera = 0, nitida = false, lm = [0, 0];
  function ritmo(intervalo) {
    if (intervalo > 120 && !continuo) { tempos = []; return; } // vinha de uma pausa
    tempos.push(intervalo);
    if (tempos.length < 8) return;
    const meio = tempos.sort((a, b) => a - b)[4];
    tempos = [];
    if (meio < 18 && escala < 1 && subidas < 2) { if (++boas > 2) { escala = Math.min(1, escala * 1.25); subidas++; boas = 0; } return; }
    boas = 0;
    if (escala > .5) { if (meio > 21) escala = Math.max(.5, escala * .8); }
    else if (meio > 45 && ++travadas > 1) desistir();
  }
  function ajustarTela(q) {
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.8e6 / (W * H))) * q, w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } // trocar o tamanho limpa a tela: só quando muda
    const m = [Math.ceil(w / 2), Math.ceil(h / 2)];
    if (m[0] === lm[0] && m[1] === lm[1]) return;
    lm = m;
    gl.bindTexture(gl.TEXTURE_2D, mapa);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m[0], m[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, alvoMapa);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mapa, 0);
  }
  // desenha a mesa e os papéis, de baixo para cima, com o programa dado
  function passada(g, t, ordem) {
    gl.useProgram(g.p);
    gl.uniform4fv(g.u("uA[0]"), A); gl.uniform4fv(g.u("uB[0]"), B); gl.uniform4fv(g.u("uC[0]"), C);
    gl.uniform3f(g.u("uCam"), W / 2, H / 2, D); gl.uniform2f(g.u("uTilt"), cos(t), sin(t)); gl.uniform2f(g.u("uMesa"), W * 1.4, H * 1.8);
    gl.uniform1i(g.u("uT"), 0);
    gl.uniform1i(g.u("uI"), -1); gl.drawElements(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0);
    ordem.forEach((i) => {
      gl.bindTexture(gl.TEXTURE_2D, texturas[i]); gl.uniform1i(g.u("uI"), i);
      gl.drawElements(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0);
    });
  }

  function desenhar(agora) {
    quadro = 0;
    if (!prog || !W) return;
    const rol = scrollY - topo;
    if (rol > fim - topo || document.hidden) return; // fora da tela
    ritmo(agora - antes);
    if (!prog) return;
    const dt = Math.min(50, agora - antes || 16); antes = agora;
    if (!inicio) inicio = agora;
    const desl = Math.max(rol, 0) - Math.max(0, rol - (fim - topo - H)); // rolagem vista pela tela fixa
    const alvo = calmo ? 0 : lim((rol - H * .04) / Math.max(1, destino.y - H * .42 - H * .04));
    pS += (alvo - pS) * (1 - Math.exp(-dt / 90));
    if (Math.abs(alvo - pS) < .0006) pS = alvo;
    let segue = pS !== alvo;
    const t = TILT * (1 - suave(pS));

    PAPEIS.forEach((p, i) => {
      const e0 = calmo ? 1 : lim((agora - inicio - 80 - i * 75) / 950), ent = sai(e0);
      if (e0 < 1) segue = true;
      const atraso = (i % 6) * .055, e = suave(lim((pS - atraso) / (1 - .30))), arco = sin(Math.PI * e);
      p.lev += (p.levAlvo - p.lev) * (1 - Math.exp(-dt / 80));
      if (Math.abs(p.lev - p.levAlvo) > .3) segue = true;
      const x = p.de.x + (p.ate.x - p.de.x) * e, yDoc = p.de.y + (p.ate.y - p.de.y) * e;
      p.x = x + (1 - ent) * 120; p.y = desl + H / 2 - yDoc + (1 - ent) * 60;
      p.z = p.z0 + arco * (60 + i * 9) + (1 - ent) * 620 + p.lev;
      p.g = p.de.g + (p.ate.g - p.de.g) * e + (1 - ent) * (i % 2 ? .35 : -.3);
      A.set([p.x, p.y, p.z, p.g], i * 4);
      B.set([p.hw, p.hh, p.alto3d ? 0 : arco * 16 + (1 - ent) * 30, p.alto3d ? 1 : 0], i * 4);
      C.set(p.cantos.map((c) => c * (1 - .7 * e) + p.lev * .4 * (p.alto3d ? 0 : 1)), i * 4);
    });
    estado = { t, desl };

    ajustarTela(nitida ? 1 : escala);
    clearTimeout(espera);
    if (!nitida && escala < 1) espera = setTimeout(() => { nitida = true; precisa(); }, 200); // parou: volta à nítida
    nitida = false;

    const ordem = PAPEIS.map((p, i) => i).filter((i) => Math.abs(PAPEIS[i].y) - PAPEIS[i].hh * 1.5 <= H * 1.1).sort((a, b) => PAPEIS[a].z - PAPEIS[b].z);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, alvoMapa);
    gl.viewport(0, 0, lm[0], lm[1]); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); // o mapa não pode ser lido enquanto é escrito
    passada(sombra, t, ordem);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, tela.width, tela.height); gl.enable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mapa); gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(prog.p);
    const larg = W >= 900;
    gl.uniform1i(prog.u("uLuz"), 1); gl.uniform2f(prog.u("uEsc"), lm[0] / tela.width, lm[1] / tela.height);
    gl.uniform2f(prog.u("uDoc"), 5000, 9000 - desl);
    gl.uniform4f(prog.u("uJanela"), W * (larg ? .30 : .12), H * (larg ? .02 : -.22) + desl * .55, larg ? Math.min(W * .23, H * .42) : W * .5, 0);
    gl.uniform1f(prog.u("uTom"), 1);
    passada(prog, t, ordem);
    continuo = segue;
    if (segue) precisa();
  }

  /* ---------- Pegar um papel ---------- */
  const dica = document.querySelector("#mesa-dica");
  function qual(e) {
    if (!estado || e.target.closest("a, button, input, h1, h2, p, .plano__folha, .nav")) return -1;
    const r = tela.getBoundingClientRect();
    const [x, y] = noPlano(e.clientX - r.left - W / 2, H / 2 - (e.clientY - r.top), estado.t);
    let melhor = -1;
    PAPEIS.forEach((p, i) => {
      const dx = x - p.x, dy = y - p.y, c = cos(p.g), s = sin(p.g);
      if (Math.abs(dx * c + dy * s) < p.hw && Math.abs(-dx * s + dy * c) < p.hh && (melhor < 0 || p.z > PAPEIS[melhor].z)) melhor = i;
    });
    return melhor;
  }
  function apontar(i, e) {
    if (i !== sobre) {
      sobre = i;
      PAPEIS.forEach((p, k) => { p.levAlvo = k === i && !calmo ? 26 : 0; });
      mesa.style.cursor = i < 0 ? "" : "pointer";
      dica.classList.toggle("on", i >= 0);
      if (i >= 0) dica.firstElementChild.textContent = PAPEIS[i].pedido;
      precisa();
    }
    if (i >= 0 && e) dica.style.translate = Math.min(e.clientX + 18, innerWidth - 290) + "px " + (e.clientY + 20) + "px";
  }
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    mesa.addEventListener("pointermove", (e) => apontar(qual(e), e), { passive: true });
    mesa.addEventListener("pointerleave", () => apontar(-1));
  }
  mesa.addEventListener("click", (e) => { const i = qual(e); if (i >= 0 && window.plano) { apontar(-1); window.plano.usar(PAPEIS[i].pedido, true); } });

  /* ---------- Começo ---------- */
  Promise.all(PAPEIS.map((p) => new Promise((ok, erro) => { p.img = new Image(); p.img.onload = ok; p.img.onerror = erro; p.img.src = "assets/mesa/" + p.id + ".webp?v=7"; })))
    .then(() => {
      if (!preparar()) throw new Error("mesa");
      medir();
      mesa.classList.add("pronta");
      addEventListener("scroll", () => { apontar(-1); precisa(); }, { passive: true });
      addEventListener("resize", medir);
      document.addEventListener("visibilitychange", precisa);
      if ("ResizeObserver" in window) { const ro = new ResizeObserver(medir); ro.observe(mesa); ro.observe(mesa.querySelector(".hero__in")); }
      tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); prog = null; mesa.classList.add("sem-webgl"); }); // entra a foto reserva
      tela.addEventListener("webglcontextrestored", () => { if (preparar()) { mesa.classList.remove("sem-webgl"); precisa(); } });
    })
    .catch((e) => { console.warn("mesa:", e && e.message); mesa.classList.add("sem-webgl"); });
})();
