---
name: visual
description: >-
  Padrão visual das telas em `front-end/`: cores, botões, cartões, formulários, larguras, textos de interface e foco. Use
  junto com a `frontend` ao criar tela ou componente, ao mexer em CSS ou na aparência, e ao revisar layout. NÃO use para
  estrutura de código, chamada à API ou teste (→ frontend) nem para regra de negócio (→ cardapio).
---

# Padrão visual

Estado: o padrão foi definido na spec `002-redesign-das-telas` e vale em todas as telas. Os tokens e os botões ficam em
`front-end/src/index.css`; o resto, no `styles.css` de cada componente. A etapa `front-cores` do `check.sh` recusa, em
`.css`, `.js` e `.jsx` de `src/components/`, hexadecimal, `rgb(`/`hsl(` e nome de cor do CSS em propriedade de cor. Não vê valor
em outra linha, nem arquivo fora de `src/components/`: aí a revisão é por leitura.

## Identidade
A marca é o castor cozinheiro (`front-end/src/assets/castor.png`), com marrom, dourado, preto e creme. O tom é acolhedor
e de comida caseira. A foto do prato é a protagonista: o resto da tela não disputa atenção com ela.

## Papéis de cor
Contraste medido sobre o fundo em que cada cor é usada.

| Token | Cor | Para |
|---|---|---|
| `--texto`, `--texto-suave` | `#2B1D12`, `#6A5747` | Texto (15,2:1); informação de apoio (6,4:1) |
| `--sobre-escuro` | `#FFFFFF` | Texto sobre `--principal` e `--cabecalho` |
| `--fundo`, `--superficie` | `#FBF6EC`, `#FFFFFF` | Página; cartão e bloco |
| `--borda` | `#E8DDCB` | Divisória e cartão. Não serve para campo: o contraste é baixo |
| `--borda-campo` | `#8C7560` | Contorno de campo (4,0:1) |
| `--principal`, `--principal-forte` | `#8A4B14`, `#6B380D` | Ação principal; a mesma com o mouse em cima ou desabilitada |
| `--principal-suave` | `#F8E7C6` | Fundo do item escolhido e do lugar da foto |
| `--cabecalho`, `--destaque` | `#2B1D12`, `#E5A938` | Cabeçalho; detalhe dourado e foco sobre ele |
| `--perigo` | `#B3261E` | Erro e retirada de item |
| `--foco` | `#1D5FBF` | Contorno de foco. Some sobre o cabeçalho: lá, use `--destaque` |
| `--sombra`, `--sombra-forte`, `--cortina` | | Cartão; o que flutua sobre a página; fundo atrás da janela |

## Medidas
- Letra: Quicksand, nos pesos 400, 600 e 700, carregada em `public/index.html`. Título da tela com 28 px, e 36 px na larga.
- Larguras de mudança: 768 px (margens e títulos maiores, pedido em linha) e 1024 px (resumo ao lado do cardápio).
- Conteúdo com até 1180 px, na classe `pagina`.
- Toque: 44 x 44 px no mínimo; 48 px de altura em botão com texto e em campo.
- Cantos: 8 px em botão, campo e aviso; 12 px em cartão; 16 px em bloco e janela.
- Foto do alimento: 4:3, com até 80 KB.

## Componentes
| Para | Use |
|---|---|
| Ação principal e secundária | Classes `botao-principal` e `botao-secundario`, de `src/index.css` |
| Mensagem | `Aviso` |
| Alimento que se escolhe | `CartaoAlimento` |
| O que já foi escolhido | `ResumoDoPedido`: um só, e o CSS o põe ao lado ou embaixo. Dois fariam o leitor de tela ler em dobro |
| Janela sobre a página | `Janela`, que já cuida de foco, Tab, Esc e cortina |
| Campos de formulário | Classe `formulario`, de `src/index.css`, com `formulario-ajuda` para o texto de apoio |
| Senha | `CampoSenha`, com o botão que a mostra |
| Trocar de página em uma lista | `Paginacao`, abaixo dela |
| Voltar à tela anterior | Classe `voltar`, de `src/index.css` |

## Textos de interface
- Botão é verbo: "Finalizar pedido". Durante o envio, vira "Enviando..." e fica desabilitado.
- Carregando: "Carregando cardápio...". Falha: "Não foi possível carregar o cardápio.", com "Tentar de novo".
- Lista vazia diz o próximo passo: "Você ainda não fez pedidos.", com "Fazer o primeiro pedido".
- Categoria diz quanto dá para escolher: "Escolha até 1" ou "Escolha quantos quiser".

## Invariantes
1. Em tela nova ou refeita, cor e sombra SEMPRE por token. Faltou um tom? Crie o token, com o papel no nome.
2. No máximo uma ação principal visível por vez na tela.
3. Texto comum tem contraste de 4,5:1 ou mais, inclusive dentro de botão.
4. O contorno de foco NUNCA é removido sem outro no lugar.
5. Nenhuma tela rola na horizontal de 320 px para cima. Grade de cartões se adapta à largura, sem coluna fixa.
6. Seleção NUNCA depende só de cor: leva também um ícone, e o botão tem `aria-pressed`.
7. Todo campo tem `<label>` visível. O `placeholder` não o substitui.
8. Mensagem aparece na própria tela, NUNCA em `alert()`.
9. Janela sobre a página usa `<dialog>` ou `role="dialog"`, recebe o foco, fecha com Esc e devolve o foco.
10. Foto tem tamanho reservado, `object-fit: cover`, `alt` e uma imagem substituta para quando falhar.
11. Botão só com ícone tem `aria-label`. Ícones vêm do `react-icons`.
12. Animação que move algo é desligada em `prefers-reduced-motion`.

## Antes de entregar
O `check.sh` não vê aparência. Abra `http://localhost:3000` e confira:
- 1280 px e 375 px;
- carregando, vazio, erro e sucesso, e um nome de alimento bem mais longo que os do exemplo;
- a tela inteira só com Tab: ordem, contorno de foco e nada inalcançável.

## Pendências conhecidas
Não são achado em diff que não toque nelas.
- Bolo no pote, Pavê de Bis, Frango grelhado e Sundae de Morango têm foto parecida, não exata.

## Armadilhas
1. Endereço de foto que não existe em `public/` responde 200, com a página da aplicação no lugar. O status não prova que
   a foto abre: confira o `content-type` ou o navegador.
2. Foto nova só entra com licença CC0, domínio público ou CC BY, e com o crédito em `public/fotos/creditos.html`. A única
   exceção é a do Guaracamp, escolhida pelo dono do projeto (spec 003), e a página de créditos diz isso.
3. Barra presa na tela (`position: sticky`) cobre o item que recebe o foco: ele precisa de `scroll-margin`, como em
   `CartaoAlimento`. Se a altura da barra mudar, mude o valor junto.
4. Um clique no fundo, ou um botão que fica desabilitado, tira o foco da janela sobre a página: com `onKeyDown` nela, o
   Esc para de funcionar. Por isso `Janela` ouve Esc e Tab no `document`.
5. `public/fotos/creditos.html` é página estática, fora do bundle: não lê os tokens de `index.css` e repete três
   hexadecimais iguais a `--fundo`, `--texto` e `--principal`. É a única exceção à invariante 1: se esses tokens mudarem,
   mude a página junto.
6. Para medir tela em ambiente descartável: o Docker deste ambiente é snap e não enxerga `/tmp`, então copie os arquivos
   com `docker cp` e use portas fora de 3000, 3077 e 5440.
7. O Firefox sem janela não fica mais estreito que cerca de 500 px. Para medir 320 ou 375 px, abra a aplicação em um
   `iframe` na mesma origem; o teste de teclado é feito fora dele.
