/* ==========================================================
   Atalho IA · A IA trabalhando, por setor
   O visitante escolhe o setor e vê duas coisas ao mesmo tempo: a conversa
   no WhatsApp e os passos que a IA executa por trás. O último passo é
   sempre de uma pessoa da equipe. São exemplos fixos, sem servidor.
   Todo o conteúdo entra de uma vez (a altura não muda); só a opacidade anima.

   Para mudar ou incluir um setor, edite SETORES e o botão no index.html.
   Falas: ["cli" | "ia", texto] · passos: ["faz" | "gente", texto]
   ========================================================== */
(() => {
  const SETORES = {
    juridico: { nome: "Jurídico",
      cena: [["cli", "Bom dia! Segue o contrato para análise."], ["faz", "Lê as 14 páginas do contrato"], ["faz", "Separa prazo, multa e renovação"], ["ia", "Recebemos! O contrato já está na fila. A equipe retorna ainda hoje."], ["faz", "Anota o prazo no painel"], ["gente", "O advogado revisa o resumo e responde"]],
      antes: "Abrir documento por documento e procurar prazos.", depois: "Documentos separados e prazos avisados sozinhos." },
    contabil: { nome: "Contabilidade",
      cena: [["cli", "Oi, mandei as notas de novembro."], ["faz", "Identifica o cliente e o mês"], ["faz", "Arquiva cada nota na pasta certa"], ["ia", "Chegaram 12 notas. Falta só o extrato do banco. Pode enviar por aqui?"], ["faz", "Agenda a cobrança do extrato"], ["gente", "O contador confere e fecha o mês"]],
      antes: "Cobrar e organizar papéis de cada cliente à mão.", depois: "Arquivos chegam classificados por cliente e mês." },
    agro: { nome: "Agro e usinas",
      cena: [["cli", "Trator 6110 fechou o dia com 1.480 horas."], ["faz", "Lança as horas no controle da máquina"], ["faz", "Compara com o plano de revisão"], ["ia", "Anotado! Faltam 20 horas para a revisão dos 1.500."], ["faz", "Avisa a oficina com antecedência"], ["gente", "O responsável marca a parada"]],
      antes: "Planilha solta para cada máquina e cada safra.", depois: "Um painel com revisões e números da safra." },
    comercio: { nome: "Comércio",
      cena: [["cli", "Tem essa camisa no tamanho M?"], ["faz", "Reconhece o produto da foto"], ["faz", "Consulta o estoque"], ["ia", "Tem sim! Azul e branca, no M. Quer que a gente separe uma?"], ["faz", "Reserva a peça por 24 horas"], ["gente", "O vendedor fecha a venda"]],
      antes: "Responder preço e estoque o dia inteiro.", depois: "Atendimento no WhatsApp que responde na hora." },
    saude: { nome: "Saúde",
      cena: [["cli", "Preciso remarcar a consulta de quinta."], ["faz", "Encontra a consulta na agenda"], ["faz", "Busca os próximos horários livres"], ["ia", "Sem problema! Tem sexta às 9h ou segunda às 14h. Qual prefere?"], ["faz", "Libera a quinta para a lista de espera"], ["gente", "A recepção acompanha a agenda pronta"]],
      antes: "Ligar um por um para confirmar consultas.", depois: "Confirmação e lembrete automáticos." },
    educacao: { nome: "Educação",
      cena: [["cli", "Quando é a reunião de pais do 5º ano?"], ["faz", "Consulta o calendário da escola"], ["faz", "Confere a turma do aluno"], ["ia", "É na terça, às 19h, na sala 8. Quer receber um lembrete no dia?"], ["faz", "Programa o lembrete"], ["gente", "A secretaria cuida só dos casos especiais"]],
      antes: "Recados repetidos para cada família.", depois: "Comunicação organizada e materiais no lugar." },
    marketing: { nome: "Marketing",
      cena: [["cli", "Preciso da legenda do lançamento para hoje."], ["faz", "Lê o material e o tom da marca"], ["faz", "Escreve três opções de legenda"], ["ia", "Prontas! Mandei três versões, da mais curta à mais completa."], ["faz", "Deixa o post agendado como rascunho"], ["gente", "A equipe escolhe, ajusta e aprova"]],
      antes: "Começar todo texto e relatório do zero.", depois: "Rascunhos no tom da marca e relatórios prontos." },
    servicos: { nome: "Serviços",
      cena: [["cli", "Vocês fazem instalação de ar-condicionado?"], ["faz", "Entende o pedido e a região"], ["faz", "Olha a agenda da equipe"], ["ia", "Fazemos! Me manda uma foto do local? Já dá para adiantar o orçamento."], ["faz", "Monta o orçamento com a foto e as medidas"], ["gente", "O técnico revisa e envia o valor"]],
      antes: "Agenda no papel e cliente que esquece.", depois: "Agendamento online e lembrete na véspera." },
  };

  const $ = (s) => document.querySelector(s);
  const painel = $("#agente"), msgs = $("#agente-msgs"), passos = $("#agente-passos"), cta = $("#agente-cta");
  if (!painel) return;
  const abas = [...document.querySelectorAll(".setor-tab")];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let atual = "juridico", itens = [], timers = [], visivel = false, tocado = false;

  const novo = (tag, classe, texto, pai) => { const n = document.createElement(tag); n.className = classe; n.textContent = texto; pai.appendChild(n); return n; };

  function montar() {
    const s = SETORES[atual];
    timers.forEach(clearTimeout); timers = [];
    msgs.textContent = passos.textContent = "";
    itens = s.cena.map(([tipo, texto]) => {
      if (tipo === "cli" || tipo === "ia") {
        const m = novo("p", "msg msg--" + tipo, "", msgs);
        novo("span", "sr", tipo === "cli" ? "Cliente: " : "IA: ", m);
        m.appendChild(document.createTextNode(texto));
        return m;
      }
      const li = novo("li", "passo-ia" + (tipo === "gente" ? " passo-ia--gente" : ""), "", passos);
      novo("span", "passo-ia__ico", "", li).setAttribute("aria-hidden", "true");
      if (tipo === "gente") novo("b", "mono", "sua equipe", li);
      li.appendChild(document.createTextNode(texto));
      return li;
    });
    $("#agente-antes").textContent = s.antes;
    $("#agente-depois").textContent = s.depois;
    cta.href = "https://wa.me/5518996141788?text=" + encodeURIComponent("Olá! Vim pelo site da Atalho IA. Quero conhecer os atalhos para o setor: " + s.nome + ".");
    painel.setAttribute("aria-labelledby", "st-" + atual);
    if (calmo) itens.forEach((n) => n.classList.add("on", "feito"));
  }
  function tocar() {
    if (calmo) return;
    tocado = true;
    timers.forEach(clearTimeout); timers = [];
    itens.forEach((n) => n.classList.remove("on", "feito"));
    let t = 250;
    itens.forEach((n) => {
      const passo = n.classList.contains("passo-ia");
      timers.push(setTimeout(() => n.classList.add("on"), t));
      if (passo) timers.push(setTimeout(() => n.classList.add("feito"), t + 620));
      t += passo ? 800 : 900;
    });
  }
  function escolher(id, focar) {
    atual = id;
    abas.forEach((b) => { const sim = b.dataset.setor === id; b.setAttribute("aria-selected", String(sim)); b.tabIndex = sim ? 0 : -1; if (sim && focar) b.focus(); });
    montar(); tocar();
  }
  abas.forEach((b, i) => {
    b.addEventListener("click", () => escolher(b.dataset.setor));
    b.addEventListener("keydown", (e) => {
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      escolher(abas[(n + abas.length) % abas.length].dataset.setor, true);
    });
  });
  $("#agente-replay").addEventListener("click", tocar);
  if (calmo) $("#agente-replay").hidden = true;

  montar();
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !tocado) tocar(); }, { threshold: 0.25 }).observe(painel);
  else itens.forEach((n) => n.classList.add("on", "feito"));
})();
