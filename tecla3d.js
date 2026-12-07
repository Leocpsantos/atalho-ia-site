/* ==========================================================
   Tecla 3D (v1, 07/12/2026): a tecla da marca como protagonista.
   Uma tecla realista (Three.js, arquivo local em vendor/three) num canvas
   fixo atrás da página. A rolagem leva a tecla pelo site:
   - topo: pequena, no canto, acima da ponta da seta;
   - manifesto: cresce na lateral e gira meia volta;
   - demonstrações a dúvidas: pequena na lateral, acompanhando a leitura;
   - como funciona: vem para o palco e se desmonta em 4 camadas, uma por
     etapa (capa = conversa, mecanismo = proposta, mola = construção,
     placa com a seta = entrega), acendendo os passos da lista;
   - contato: ao lado da tecla Enter, apertada e acesa.
   O mouse inclina a tecla; um clique nela aperta.
   Desenha no máximo a 30 qps, só quando está na tela, e para com a aba
   oculta e durante a abertura. Com "reduzir movimento" não liga.
   Sem WebGL, a página fica como sempre foi.
   ========================================================== */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const raiz = document.documentElement;
const calmo = !/[?&]movimento\b/.test(location.search) && matchMedia("(prefers-reduced-motion: reduce)").matches;
const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
const lerp = (a, b, x) => a + (b - a) * x;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- texturas desenhadas em canvas ---------- */
function canvasTex(desenhar, tam = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = tam;
  desenhar(c.getContext("2d"), tam);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// símbolo da marca: L pontilhado cinza (caminho longo) e seta laranja (o atalho)
function desenharSeta(g, s, cor) {
  g.strokeStyle = cor; g.fillStyle = cor; g.lineCap = "round"; g.lineWidth = s * 0.07;
  g.beginPath(); g.moveTo(s * 0.22, s * 0.78); g.lineTo(s * 0.70, s * 0.30); g.stroke();
  g.beginPath(); g.moveTo(s * 0.80, s * 0.20); g.lineTo(s * 0.49, s * 0.27); g.lineTo(s * 0.73, s * 0.51); g.closePath(); g.fill();
}
const legenda = canvasTex((g, s) => {
  g.fillStyle = "#8A97AB";
  for (let i = 0; i <= 7; i++) { g.beginPath(); g.arc(s * 0.22, s * (0.78 - i * 0.08), s * 0.022, 0, 7); g.fill(); }
  for (let i = 1; i <= 7; i++) { g.beginPath(); g.arc(s * (0.22 + i * 0.08), s * 0.22, s * 0.022, 0, 7); g.fill(); }
  desenharSeta(g, s, "#FF6A2B");
});
const legendaBrilho = canvasTex((g, s) => { g.fillStyle = "#000"; g.fillRect(0, 0, s, s); desenharSeta(g, s, "#fff"); });
const placaTex = canvasTex((g, s) => {
  g.fillStyle = "#13294A"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#2B4C78"; g.lineWidth = 5; g.lineCap = "round";
  const trilhas = [[40, 120, 160, 120, 210, 170], [40, 390, 150, 390, 220, 320], [472, 90, 360, 90, 300, 150], [472, 420, 380, 420, 310, 350], [256, 30, 256, 120], [256, 482, 256, 390]];
  for (const t of trilhas) { g.beginPath(); g.moveTo(t[0], t[1]); for (let i = 2; i < t.length; i += 2) g.lineTo(t[i], t[i + 1]); g.stroke(); }
  g.fillStyle = "#C9A24A";
  for (const [x, y] of [[40, 120], [40, 390], [472, 90], [472, 420], [256, 30], [256, 482], [190, 256], [322, 256]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
  g.save(); g.translate(s * 0.25, s * 0.25); g.scale(0.5, 0.5); desenharSeta(g, s, "#FF6A2B"); g.restore();
});
const placaBrilho = canvasTex((g, s) => { g.fillStyle = "#000"; g.fillRect(0, 0, s, s); g.save(); g.translate(s * 0.25, s * 0.25); g.scale(0.5, 0.5); desenharSeta(g, s, "#fff"); g.restore(); });

/* ---------- geometria ---------- */
function quadradoArred(l, r) {
  const h = l / 2, s = new THREE.Shape();
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}
// extrusão em pé (eixo y), com base em y = 0 e topo afunilado
function bloco(l, r, alt, bisel, afunila = 1) {
  const g = new THREE.ExtrudeGeometry(quadradoArred(l, r), { depth: alt, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 5, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = 1 - (1 - afunila) * (p.getY(i) - y0) / (y1 - y0);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) - y0, p.getZ(i) * s);
  }
  g.computeBoundingBox();
  return g;
}
class Helice extends THREE.Curve {
  constructor(r, alt, voltas) { super(); this.r = r; this.alt = alt; this.voltas = voltas; }
  getPoint(t, alvo = new THREE.Vector3()) {
    const a = t * Math.PI * 2 * this.voltas;
    return alvo.set(Math.cos(a) * this.r, t * this.alt, Math.sin(a) * this.r);
  }
}

function montarTecla() {
  const tecla = new THREE.Group();
  const corpo = new THREE.Group();           // centraliza a tecla montada no próprio eixo
  corpo.position.y = -0.75;
  tecla.add(corpo);

  // 4) placa com a seta acesa
  const ladoPlaca = new THREE.MeshStandardMaterial({ color: 0x0D1D33, roughness: 0.7 });
  const topoPlaca = new THREE.MeshStandardMaterial({ map: placaTex, roughness: 0.55, emissive: 0xFF6A2B, emissiveMap: placaBrilho, emissiveIntensity: 0.6 });
  const placa = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 2.3), [ladoPlaca, ladoPlaca, topoPlaca, ladoPlaca, ladoPlaca, ladoPlaca]);
  placa.position.y = 0.05;
  const gPlaca = new THREE.Group(); gPlaca.add(placa);

  // 3) mola
  const mola = new THREE.Mesh(new THREE.TubeGeometry(new Helice(0.3, 0.62, 6), 220, 0.032, 8), new THREE.MeshStandardMaterial({ color: 0xD8DEE8, metalness: 1, roughness: 0.28 }));
  mola.position.y = 0.12;
  const gMola = new THREE.Group(); gMola.add(mola);

  // 2) mecanismo: carcaça escura, tampa translúcida e haste em cruz
  const gMec = new THREE.Group();
  const base = new THREE.Mesh(bloco(1.12, 0.12, 0.26, 0.03), new THREE.MeshStandardMaterial({ color: 0x2A3A52, roughness: 0.45 }));
  base.position.y = 0.1;
  const tampa = new THREE.Mesh(bloco(1.0, 0.1, 0.2, 0.03, 0.85), new THREE.MeshPhysicalMaterial({ color: 0xBFD0E6, roughness: 0.18, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1 }));
  tampa.position.y = 0.4;
  const matHaste = new THREE.MeshStandardMaterial({ color: 0xF4F1EA, roughness: 0.5 });
  const haste = new THREE.Group();
  haste.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.09), matHaste), new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.34), matHaste));
  haste.position.y = 0.72;
  gMec.add(base, tampa, haste);

  // 1) capa com o símbolo
  const gCapa = new THREE.Group();
  const capa = new THREE.Mesh(bloco(1.7, 0.3, 0.72, 0.1, 0.8), new THREE.MeshPhysicalMaterial({ color: 0x22385A, roughness: 0.42, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.3 }));
  const altCapa = capa.geometry.boundingBox.max.y;
  const topo = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), new THREE.MeshStandardMaterial({ map: legenda, transparent: true, roughness: 0.6, emissive: 0xFF6A2B, emissiveMap: legendaBrilho, emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2 }));
  topo.rotation.x = -Math.PI / 2;
  topo.position.y = altCapa + 0.002;
  gCapa.add(capa, topo);
  gCapa.position.y = 0.55;

  corpo.add(gPlaca, gMola, gMec, gCapa);
  const camadas = [gCapa, gMec, gMola, gPlaca];          // ordem das etapas 1 a 4
  const base0 = camadas.map((c) => c.position.y);
  const SEPARA = [2.0, 0.75, -0.45, -1.7];               // deslocamento de cada camada desmontada
  return {
    tecla, capa,
    ajustar(explode, aperto, brilho) {
      camadas.forEach((c, k) => {
        const e = suave(k * 0.12, 0.64 + k * 0.12, explode);
        c.position.y = base0[k] + SEPARA[k] * e;
        c.rotation.y = (k % 2 ? -1 : 1) * 0.35 * e;
      });
      gCapa.position.y -= 0.18 * aperto;
      haste.position.y = 0.72 - 0.18 * aperto;
      mola.scale.y = 1 - 0.3 * aperto;
      topo.material.emissiveIntensity = 0.25 + 1.6 * brilho;
      topoPlaca.emissiveIntensity = 0.6 + 2.2 * Math.max(brilho, explode);
    },
  };
}

/* ---------- roteiro pela página ---------- */
// fixo: posição na tela (x, y em fração; tam em fração da altura). preso: segue um elemento.
function roteiro(largo, fpx, W, H) {
  // fpx = margem lateral fora do conteúdo (1200px). Na lateral, só quando sobra margem; senão a tecla some até o próximo palco.
  const temMargem = fpx >= 110, xm = 1 - fpx / 2 / W;
  const lateral = { modo: "fixo", x: xm, y: 0.55, tam: temMargem ? Math.min(0.1, fpx * 0.75 / H) : 0, giro: 2 };
  return [
    { sel: "#topo", modo: "fixo", x: 0.87, y: 0.22, tam: largo ? 0.15 : 0, giro: 0 },
    { sel: ".manifesto", modo: "fixo", x: xm, y: 0.66, tam: temMargem ? Math.min(0.15, fpx * 0.95 / H) : 0, giro: 1 },
    { sel: "#demos", ...lateral }, { sel: "#mapa", ...lateral },
    { sel: ".como__palco", modo: "preso", fator: largo ? 0.62 : 0.5, giro: 2.25, palco: true },
    { sel: "#setores", ...lateral, giro: 3 }, { sel: "#duvidas", ...lateral, giro: 3 },
    { sel: ".enter", modo: "preso", fator: largo ? 1.25 : 0, dx: 1.9, giro: 4, contato: true },
  ];
}

function iniciar() {
  const tela = document.createElement("canvas");
  tela.className = "tecla3d";
  tela.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  document.body.prepend(tela);
  raiz.classList.add("tem-tecla3d");

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fino ? 1.5 : 1.25));

  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  cena.environment = pm.fromScene(sala, 0.04).texture;
  cena.environmentIntensity = 0.5;
  sala.dispose(); pm.dispose();

  const luz = new THREE.DirectionalLight(0xffffff, 1.7); luz.position.set(-4, 6, 5);
  const fria = new THREE.DirectionalLight(0x8FA9D6, 0.7); fria.position.set(5, 1, 2);
  const contra = new THREE.PointLight(0xFF6A2B, 30, 14, 2); contra.position.set(2.5, -1.5, -2.5);
  cena.add(luz, fria, contra);

  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  cam.position.set(0, 0, 14);
  const DIST = 14, ALT_VISTA = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(14));

  const modelo = montarTecla();
  cena.add(modelo.tecla);

  // estado atual (suavizado) e alvo
  const at = { x: 0, y: 0, tam: 0, giro: 0, explode: 0, aperto: 0, brilho: 0 };
  const alvo = { ...at };
  const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
  let pulso = 0, enterSobre = false;

  let W = 0, H = 0, largo = true, etapas = [];
  const passos = [...document.querySelectorAll("#acorde .acorde__item")];

  function medir() {
    W = window.innerWidth; H = window.innerHeight;
    largo = W >= 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fino ? 1.5 : 1.25));
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const y0 = window.scrollY;
    etapas = roteiro(largo, Math.max(0, (W - 1200) / 2), W, H).map((e) => {
      const el = document.querySelector(e.sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const topo = r.top + y0;
      return { ...e, topo, alt: r.height, cx: r.left + r.width / 2, larg: r.width, centro: topo + (e.modo === "preso" ? r.height / 2 : Math.min(r.height, H) / 2) };
    }).filter(Boolean).sort((a, b) => a.centro - b.centro);
    pedir();
  }

  // posição na tela de cada etapa para a rolagem atual
  function estadoDa(e, sy) {
    if (e.modo === "fixo") return { x: e.x * W, y: e.y * H, tam: e.tam * H, giro: e.giro, explode: 0, aperto: 0, brilho: 0 };
    const cy = e.topo - sy + e.alt / 2;
    const tam = e.alt * e.fator;
    const s = { x: e.cx + (e.dx || 0) * tam, y: cy + (e.dy || 0) * tam, tam, giro: e.giro, explode: 0, aperto: 0, brilho: 0 };
    if (e.palco) s.explode = suave(0.82, 0.38, cy / H);
    if (e.contato) { s.brilho = 1; s.aperto = enterSobre ? 1 : 0; }
    return s;
  }

  function calcularAlvo() {
    if (!etapas.length) return;
    const sy = window.scrollY, leitura = sy + H * 0.5;
    let i = 0;
    while (i < etapas.length - 1 && etapas[i + 1].centro <= leitura) i++;
    const a = etapas[i], b = etapas[Math.min(i + 1, etapas.length - 1)];
    const u = a === b ? 0 : suave(0.25, 0.75, (leitura - a.centro) / (b.centro - a.centro));
    const sa = estadoDa(a, sy), sb = estadoDa(b, sy);
    for (const k in sa) alvo[k] = lerp(sa[k], sb[k], u);
    // os passos da lista acendem junto com as camadas
    const pal = etapas.find((e) => e.palco);
    const ex = pal ? estadoDa(pal, sy).explode : 0;
    passos.forEach((p, k) => p.classList.toggle("on", ex > 0.18 + k * 0.2));
  }

  // ---------- laço de desenho (só quando precisa) ----------
  let pedido = 0, ultimo = 0, rodando = false;
  let QPS = 1000 / 30;
  function pedir() { if (!pedido && !document.hidden && rodando) pedido = requestAnimationFrame(quadro); }
  function quadro(agora) {
    pedido = 0;
    try { passo(agora); } catch (e) { desligar(); }
  }
  function passo(agora) {
    if (agora - ultimo < QPS - 2) { pedir(); return; }
    const dt = Math.min(0.1, (agora - ultimo) / 1000 || 0.033);
    ultimo = agora;
    calcularAlvo();
    const k = 1 - Math.exp(-dt * 7);
    let mexendo = false;
    for (const c in at) {
      const d = alvo[c] - at[c];
      at[c] += d * (c === "x" || c === "y" ? Math.min(1, k * 1.6) : k);
      if (Math.abs(d) > (c === "x" || c === "y" || c === "tam" ? 0.5 : 0.002)) mexendo = true;
    }
    mouse.ax += (mouse.x - mouse.ax) * k; mouse.ay += (mouse.y - mouse.ay) * k;
    pulso *= Math.exp(-dt * 5);

    const visivel = at.tam > 4 && at.y > -at.tam * 2 && at.y < H + at.tam * 2;
    tela.style.visibility = visivel ? "visible" : "hidden";
    if (visivel) {
      const px = ALT_VISTA / H;                    // unidades do mundo por pixel
      const t = agora / 1000;
      modelo.tecla.position.set((at.x - W / 2) * px, -(at.y - H / 2) * px, 0);
      modelo.tecla.scale.setScalar((at.tam * px) / (1.9 + 2.3 * at.explode));
      modelo.tecla.rotation.set(0.5 + mouse.ay * 0.25 + Math.sin(t * 0.6) * 0.03, at.giro * Math.PI - 0.6 + mouse.ax * 0.45 + Math.sin(t * 0.4) * 0.08, 0.04);
      modelo.ajustar(at.explode, Math.min(1, at.aperto + pulso), Math.max(at.brilho, pulso));
      renderer.render(cena, cam);
    }
    // continua enquanto se mexe; parada e visível, segue devagar (balanço leve)
    QPS = mexendo || pulso > 0.01 ? 1000 / 30 : 1000 / 20;   // parada, balança a 20 qps
    if (mexendo || pulso > 0.01 || visivel) pedir();
  }

  // ---------- eventos ----------
  addEventListener("scroll", pedir, { passive: true });
  let tResize = 0;
  addEventListener("resize", () => { clearTimeout(tResize); tResize = setTimeout(medir, 120); }, { passive: true });
  if ("ResizeObserver" in window) {
    let tObs = 0;
    new ResizeObserver(() => { clearTimeout(tObs); tObs = setTimeout(medir, 200); }).observe(document.body);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { ultimo = 0; pedir(); } });
  if (fino) {
    addEventListener("pointermove", (e) => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; pedir(); }, { passive: true });
  }
  const enter = document.querySelector(".enter");
  if (enter) {
    enter.addEventListener("pointerenter", () => { enterSobre = true; pedir(); });
    enter.addEventListener("pointerleave", () => { enterSobre = false; pedir(); });
    enter.addEventListener("focus", () => { enterSobre = true; pedir(); });
    enter.addEventListener("blur", () => { enterSobre = false; pedir(); });
  }
  // clique na tecla (fora de links e botões) aperta a tecla
  const raio = new THREE.Raycaster(), ponto = new THREE.Vector2();
  document.addEventListener("pointerdown", (e) => {
    if (tela.style.visibility !== "visible" || e.target.closest("a, button, input, textarea, select, label, summary, [role='button'], .paleta, .mapa")) return;
    ponto.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1);
    raio.setFromCamera(ponto, cam);
    if (raio.intersectObject(modelo.tecla, true).length) { pulso = 1; pedir(); }
  });
  // sem a tecla (contexto perdido, "reduzir movimento" ligado depois): a página volta ao normal
  function desligar() { rodando = false; tela.style.visibility = "hidden"; raiz.classList.remove("tem-tecla3d"); }
  tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); desligar(); });
  const movReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  if (movReduzido.addEventListener) movReduzido.addEventListener("change", (e) => { if (e.matches && !/[?&]movimento/.test(location.search)) desligar(); });

  medir();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  addEventListener("load", medir);

  let comecou = false;
  const comecar = () => {
    if (comecou || !raiz.classList.contains("tem-tecla3d")) return;
    comecou = true; rodando = true; calcularAlvo(); Object.assign(at, alvo); pedir();
  };
  if (raiz.classList.contains("com-intro") && !window.atalhoIntroFim) {
    document.addEventListener("atalho:intro-fim", comecar, { once: true });
    setTimeout(comecar, 8000);   // garantia: a abertura some sozinha em 7 s mesmo sem o evento
  } else comecar();
}

if (!calmo) {
  try { iniciar(); } catch (e) { raiz.classList.remove("tem-tecla3d"); const c = document.querySelector("canvas.tecla3d"); if (c) c.remove(); }
}
