/* ==========================================================
   Atalho IA · O plano em uma página (#plano)
   A pessoa escreve o que toma tempo e a folha se preenche: o que a IA
   assume, o que fica com a equipe, por onde começar e o que vamos perguntar.
   Tudo roda no navegador, por palavras-chave (sem servidor): o texto só sai
   daqui se a pessoa enviar pelo WhatsApp. Sem preço e sem promessa de resultado.

   Para mudar ou incluir um assunto, edite PLANOS. A primeira regra que casar
   com o texto (sem acento) vale; o último item é o plano geral.
   ========================================================== */
(() => {
  const PLANOS = [
    { re: /contrat|clausul|jurid|process|edital|laudo|pdf|document/,
      ia: ["Ler o documento inteiro e separar prazos, valores e multas", "Montar um resumo em linguagem simples", "Avisar antes de cada vencimento"],
      gente: ["Conferir o resumo e decidir", "Negociar e assinar"],
      comeco: "Um lote pequeno de contratos já assinados. Você compara o resumo da IA com o que a equipe já sabe.",
      com: "PDF, Word, pasta na nuvem e agenda",
      perguntas: ["Quantos documentos chegam por mês?", "Quais informações não podem passar?"] },
    { re: /manuten|maquin|frota|trator|equipament|oficina|revis(ao|oes)|patrimon/,
      ia: ["Registrar horas e quilometragem enviadas pelo celular", "Comparar cada máquina com o plano de revisão", "Avisar a oficina com antecedência"],
      gente: ["Marcar a parada da máquina", "Aprovar peças e serviço"],
      comeco: "Um cadastro das máquinas mais usadas, com a última revisão e o aviso da próxima.",
      com: "Planilhas, WhatsApp e celular no campo",
      perguntas: ["Quantas máquinas entram no controle?", "Quem anota as horas hoje?"] },
    { re: /cobr|atras|boleto|inadimpl|fatura|nota|despesa|financ|pagament|caixa|conta/,
      ia: ["Ler notas e comprovantes e lançar os valores", "Separar o que vence, o que venceu e o que falta", "Preparar o lembrete para cada cliente"],
      gente: ["Aprovar cada cobrança antes do envio", "Combinar prazos e exceções"],
      comeco: "A leitura das notas que chegam por foto ou PDF, com o lançamento conferido por uma pessoa.",
      com: "Excel, sistema financeiro e WhatsApp",
      perguntas: ["Em que sistema os valores são lançados?", "Quem aprova uma cobrança?"] },
    { re: /agend|remarc|horario|consulta|confirm|lembr|visita|falta/,
      ia: ["Confirmar cada horário na véspera", "Oferecer novos horários a quem precisa remarcar", "Chamar a lista de espera quando abre uma vaga"],
      gente: ["Resolver os encaixes e as exceções", "Receber quem chega"],
      comeco: "A confirmação automática da véspera, só para uma agenda.",
      com: "Google Agenda, sistema de agenda e WhatsApp",
      perguntas: ["Quantos horários são marcados por semana?", "O que acontece hoje quando alguém falta?"] },
    { re: /pedido|digit|copiar|colar|cadastr|lanc|estoque|sistema|formular/,
      ia: ["Entender o pedido escrito, falado ou em foto", "Preencher a planilha ou o sistema", "Apontar o que veio incompleto"],
      gente: ["Conferir os pedidos marcados com dúvida", "Falar com o cliente quando faltar algo"],
      comeco: "Os pedidos que chegam por um canal só, lançados na planilha que você já usa.",
      com: "WhatsApp, Excel, Planilhas Google e sistema de gestão",
      perguntas: ["Por onde os pedidos chegam?", "Quais campos são obrigatórios?"] },
    { re: /planilh|excel|relator|grafic|indicador|numeros|fechamento|vendas|dados|painel|power ?bi/,
      ia: ["Juntar as planilhas e corrigir diferenças de formato", "Atualizar o painel sem ninguém copiar e colar", "Escrever um resumo do que mudou no mês"],
      gente: ["Conferir os números que fugirem do padrão", "Decidir o que fazer com eles"],
      comeco: "Um painel com os três números que você mais olha, a partir das planilhas de hoje.",
      com: "Excel, Planilhas Google e Power BI",
      perguntas: ["De onde vêm os dados hoje?", "Quem usa o relatório e para decidir o quê?"] },
    { re: /whats|client|atend|mensag|respond|duvida|pergunt|direct|instagram|chat|sac|telefone/,
      ia: ["Responder preço, horário e dúvidas que se repetem", "Entender o pedido e reunir as informações", "Chamar uma pessoa quando o assunto pede"],
      gente: ["Fechar negócio e tratar os casos delicados", "Dizer o que a IA pode e não pode responder"],
      comeco: "As dez perguntas mais comuns, com respostas aprovadas por você, em um só número.",
      com: "WhatsApp, Instagram, agenda e catálogo",
      perguntas: ["Quantas conversas chegam por dia?", "Quais respostas só uma pessoa pode dar?"] },
    { re: /\bsite|pagina|landing|divulg|post|legenda|texto|email|e-mail|proposta|orcament|conteudo|marketing/,
      ia: ["Escrever a primeira versão no tom da sua marca", "Adaptar o texto para cada canal", "Organizar os contatos que chegam pela página"],
      gente: ["Escolher, ajustar e aprovar", "Responder quem demonstrou interesse"],
      comeco: "Uma página que explica o que você faz e leva direto para o seu WhatsApp.",
      com: "Site, WhatsApp, e-mail e redes sociais",
      perguntas: ["Quem você quer que encontre a página?", "O que a pessoa deve fazer ao chegar?"] },
    { re: /./,
      ia: ["Receber a informação do jeito que ela chega hoje", "Organizar, conferir e preencher o que se repete", "Avisar quando algo foge do esperado"],
      gente: ["Decidir e aprovar", "Cuidar dos casos que pedem conversa"],
      comeco: "A etapa que mais se repete na semana. Uma só, para você ver funcionando antes de ampliar.",
      com: "WhatsApp, Excel, e-mail e os sistemas que você já usa",
      perguntas: ["Quem faz essa tarefa hoje e com que frequência?", "Que ferramentas entram no caminho?"] },
  ];

  const $ = (s) => document.querySelector(s);
  const folha = $("#plano-folha"), form = $("#plano-form"), campo = $("#pedido"), saida = $("#plano-saida"), aviso = $("#plano-aviso");
  if (!folha || !form) return;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chips = [...document.querySelectorAll("[data-pedido]")];
  const limpo = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let atual = null, exemplo = true;

  const lista = (el, itens) => { el.textContent = ""; itens.forEach((t) => { const li = document.createElement("li"); li.textContent = t; el.appendChild(li); }); };
  function escrever(texto) {
    const p = PLANOS.find((x) => x.re.test(limpo(texto)));
    atual = { texto, p };
    lista($("#plano-ia"), p.ia); lista($("#plano-gente"), p.gente); lista($("#plano-perguntas"), p.perguntas);
    $("#plano-comeco").textContent = p.comeco;
    $("#plano-com").textContent = p.com + ".";
    chips.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pedido === texto)));
    $("#plano-exemplo").hidden = !exemplo;
    if (!calmo && !exemplo) { saida.classList.remove("escreve"); void saida.offsetWidth; saida.classList.add("escreve"); }
  }
  function usar(texto, rolar) {
    texto = texto.trim();
    if (!texto) return;
    exemplo = false;
    campo.value = texto;
    escrever(texto);
    aviso.textContent = "Plano pronto para: " + texto + ".";
    if (rolar) scrollTo({ top: Math.max(0, scrollY + folha.getBoundingClientRect().top - 96), behavior: calmo ? "auto" : "smooth" });
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!campo.value.trim()) { aviso.textContent = "Escreva em poucas palavras o que toma o seu tempo."; form.classList.add("vazio"); campo.focus(); return; }
    usar(campo.value);
    campo.blur();
  });
  campo.addEventListener("input", () => { form.classList.remove("vazio"); });
  chips.forEach((b) => b.addEventListener("click", () => usar(b.dataset.pedido)));

  $("#plano-enviar").addEventListener("click", () => {
    const { texto, p } = atual;
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(
      "Olá! Montei um rascunho de plano no site da Atalho IA.\n\n*O que toma tempo:* " + texto +
      "\n*A IA assumiria:* " + p.ia.join("; ") + ".\n*Por onde começar:* " + p.comeco + "\n\nQuero conversar sobre isso."), "_blank", "noopener");
  });
  $("#plano-pdf").addEventListener("click", () => window.print());

  $("#plano-data").textContent = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  escrever(campo.value.trim() || "ler contratos para achar prazos");
  window.plano = { usar };
})();
