# Site da Atalho IA (versão 7 em teste, ramo `premium`)

"A mesa de trabalho": HTML, CSS e JS puros, sem build e sem bibliotecas.

| Arquivo | O que faz |
|---|---|
| `mesa.js` | Topo: papéis sobre uma mesa, em WebGL2 puro. Ao rolar, eles se recolhem para baixo da folha do plano. Clicar num papel preenche o plano. Só desenha quando algo muda. |
| `plano.js` | A folha `#plano`: o texto da pessoa vira um plano de uma página (regras em `PLANOS`), com envio pelo WhatsApp e PDF pela impressão do navegador. |
| `setores.js` | A IA trabalhando, por setor. |
| `segure.js` | Segure e risque o que se repete. |
| `mapa.js` | Página `mapa.html`. |
| `mascote.js`, `tec-cerebro.js` | Tec, no canto e só quando chamado. |
| `script.js`, `interacoes.js` | Menu, busca (Ctrl K), atalhos de teclado e perguntas. |
| `assets/mesa/` | Papéis e foto reserva, gerados por `04-Codigo-fonte-canvas/mesa/` (`gerar-papeis.js` e `gerar-parada.js`). |

Cores com função: laranja é o atalho, azul-caneta (`#2446B8`) é o que uma pessoa escreve ou decide, o resto é Tinta, Areia e papel.

**Antes de levar para a oficial:** tire o `noindex` de `index.html` e `mapa.html` e recoloque no `<head>` o desvio de www e `.pages.dev` para `atalho.ia.br` (está no ramo `main`).
