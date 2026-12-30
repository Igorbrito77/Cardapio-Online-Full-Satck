---
name: visual
description: >-
  Padrão visual das telas em `front-end/`: cores, botões, cartões, formulários, larguras, textos de interface e foco. Use
  junto com a `frontend` ao criar tela ou componente, ao mexer em CSS ou na aparência, e ao revisar layout. NÃO use para
  estrutura de código, chamada à API ou teste (→ frontend) nem para regra de negócio (→ cardapio).
---

# Padrão visual

Estado: o padrão quase não existe no código. `front-end/src/index.css` só tem os tokens que as mensagens usam; as outras
cores estão soltas nos arquivos, e há três verdes diferentes nos botões principais. Esta skill traz os princípios; a
paleta, as fontes e as medidas serão decididas na spec do redesign e registradas aqui. Até lá, NÃO invente paleta nova em mudança pequena: siga as cores da tela.

## Identidade
A marca é o castor cozinheiro (`front-end/src/assets/castor.png`), com marrom, dourado, preto e creme. O tom é acolhedor
e de comida caseira. A foto do prato é a protagonista: o resto da tela não disputa atenção com ela.

## Papéis de cor
Quando a paleta for definida, cada papel vira um token em `front-end/src/index.css`.

| Token | Para |
|---|---|
| `--texto`, `--texto-suave` | Texto; informação de apoio |
| `--fundo`, `--superficie` | Página; cartão e bloco |
| `--borda` | Contorno e divisória |
| `--principal`, `--principal-forte` | Ação principal; a mesma com o mouse em cima |
| `--principal-suave` | Fundo do item selecionado |
| `--perigo` | Erro e ação destrutiva |
| `--foco` | Contorno de foco |

## Textos de interface
- Botão é verbo: "Finalizar pedido". Durante o envio, vira "Enviando..." e fica desabilitado.
- Carregando: "Carregando cardápio...". Falha: "Não foi possível carregar o cardápio.", com "Tentar de novo".
- Lista vazia diz o próximo passo: "Você ainda não fez pedidos.", com "Fazer o primeiro pedido".
- Categoria diz quanto dá para escolher: "Escolha 1" ou "Escolha quantos quiser".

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
Medidas em 29/12/2026. São o ponto de partida do redesign, não achado em diff que não toque nelas.
- No celular, o formulário de login fica fora da tela, e o cardápio tem 1302 px de largura.
- Branco sobre `#30C912` (`.button`) tem contraste de 2,2:1; o nome do usuário no cabeçalho, 2,5:1.
- "Finalizar Pedido" fica no fim de uma página de 2.500 px, sem resumo do que foi escolhido.
- O item escolhido no cardápio só se distingue pela borda verde, sem ícone.
- Foto do alimento sem `object-fit: cover` nem imagem substituta: link quebrado mostra o ícone do navegador.
- As cores e a sombra de `ConfirmarPedido` são fixas no componente, sem token.
- Os campos do login não têm rótulo visível, só `aria-label`.
- `src/index.css` tira o contorno de foco de todos os elementos (`outline: 0`).
- `public/index.html` está com `lang="en"`.

## Armadilhas
1. As fotos dos alimentos são links de outros sites, e alguns já não abrem. Confira no navegador: há link que responde
   fora dele e não carrega na tela, e o contrário.
2. A fonte em uso é a Quicksand, carregada em `public/index.html`. A Roboto importada em `src/index.css` não é usada.
3. `.button` e `form input` são estilos globais de `src/index.css` e valem em todas as telas, com 60 px de altura.
4. Um clique no fundo, ou um botão que fica desabilitado, tira o foco da janela sobre a página: com `onKeyDown` nela, o
   Esc para de funcionar. Ouça Esc e Tab no `document`, como em `components/ConfirmarPedido`.
