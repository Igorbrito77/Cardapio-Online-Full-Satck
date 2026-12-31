# Spec 002: Redesign das telas

Status: aprovada

## Motivação
As telas funcionam, mas parecem inacabadas e quase não servem no celular. Medido na aplicação em 29/12/2026:
- a 375 px, os campos do login ficam fora da tela, e o cardápio tem 1302 px de largura;
- a 1280 px, o cardápio também passa da largura da janela;
- "Finalizar Pedido" só aparece depois de rolar cerca de 2.400 px, e nada mostra o que já foi escolhido;
- três das 16 fotos não carregam: Frango grelhado, Purê de batata e Açaí na tigela;
- o texto do botão principal e o nome no cabeçalho têm contraste baixo (2,2:1 e 2,5:1, para um mínimo de 4,5:1);
- não dá para ver onde está o foco ao navegar pelo teclado.

O objetivo é montar um pedido no celular ou no computador sem se perder, em telas com a cara do castor: acolhedoras e de
comida caseira.

## Fora do escopo
- Regras do pedido, login e sessão, que continuam como na spec 001, exceto a RN20.
- Cadastro de usuário, preço, busca, detalhe, repetição e cancelamento de pedido.
- Tema escuro.
- Troca do Create React App e uso do Tailwind.

## Direção visual
Vale para todas as telas, junto com as invariantes da skill `visual`.

- **Cor (P1).** Fundo creme e cartões brancos. Cabeçalho marrom-escuro com detalhe dourado, as cores do logo. Caramelo na
  ação principal e no item escolhido. Contrastes calculados:

| Papel | Cor | Contraste |
|---|---|---|
| `--texto` | `#2B1D12` | 15,2:1 no fundo |
| `--texto-suave` | `#6A5747` | 6,4:1 no fundo |
| `--fundo` / `--superficie` | `#FBF6EC` / `#FFFFFF` | |
| `--borda-campo` | `#8C7560` | 4,0:1 no fundo (mínimo de 3:1 para contorno) |
| `--principal` / `--principal-forte` | `#8A4B14` / `#6B380D` | 6,8:1 e 9,6:1 com texto branco |
| `--principal-suave` | `#F8E7C6` | 13,4:1 com o texto |
| `--cabecalho` / `--destaque` | `#2B1D12` / `#E5A938` | 7,8:1 entre si |
| `--perigo` | `#B3261E` | 6,1:1 no fundo |
| `--foco` | `#1D5FBF` | 5,7:1 no fundo |

- **Letra.** Quicksand, que já é a da aplicação, em todas as telas.
- **Destaque.** A foto do prato chama mais atenção que o resto. Cabeçalho baixo, sem o castor cortado.

## Regras de negócio

### Todas as telas
- **RN01 -** Nenhuma tela rola na horizontal, de 320 px de largura para cima, e todo texto e botão fica alcançável.
- **RN02 -** Texto tem contraste de 4,5:1 ou mais, inclusive em botão. Título grande e contorno de campo, 3:1 ou mais.
- **RN03 - QUANDO** a pessoa navega pelo teclado **ENTÃO** ela alcança tudo o que é clicável, na ordem da tela, e vê onde está o foco.
- **RN04 -** Todo botão e item clicável tem pelo menos 44 px de altura e de largura.
- **RN05 - SE** a pessoa pediu menos movimento no sistema dela **ENTÃO** nada se move na tela por animação.
- **RN06 -** O cabeçalho mostra a marca, o nome de quem entrou e a opção "Sair". O logo leva aos pedidos.

### Entrar
- **RN07 -** E-mail e senha têm rótulo visível, que continua lá depois de preencher.
- **RN08 -** O texto "Não tenho cadastro" sai, porque não leva a lugar nenhum.
- **RN09 - ENQUANTO** a tela é estreita **ENTÃO** a marca fica acima do formulário, em tamanho que deixa o botão "Entrar" visível sem rolar, a partir de 375 x 667 px.

### Montar o pedido
- **RN10 -** Os itens aparecem em cartões com foto e nome, em quantas colunas couberem: pelo menos duas a partir de 360 px.
- **RN11 -** Cada categoria diz quanto dá para escolher: "Escolha quantos quiser" em Acompanhamentos e "Escolha até 1" nas outras.
- **RN12 - QUANDO** um item é escolhido **ENTÃO** o cartão muda de cor e ganha um ícone de marcado. O cartão inteiro é clicável.
- **RN13 - SE** a foto não carregar **ENTÃO** aparece uma imagem substituta do mesmo tamanho, e o nome continua legível.
- **RN14 - ENQUANTO** a pessoa monta o pedido **ENTÃO** o que já foi escolhido e o botão "Finalizar pedido" ficam sempre visíveis: ao lado do cardápio na tela larga e em uma barra embaixo no celular, que mostra a quantidade e abre a lista.
- **RN15 - QUANDO** a pessoa retira um item pelo resumo **ENTÃO** ele também é desmarcado no cardápio.
- **RN16 - SE** nada foi escolhido **ENTÃO** o resumo diz para escolher um item, e tentar finalizar mostra o aviso perto do botão, sem abrir a confirmação.
- **RN17 - QUANDO** a API confirma a gravação **ENTÃO** a tela mostra o número do pedido e leva a "Pedidos anteriores".
- **RN20 - SE** a sessão vencer com itens escolhidos e o mesmo usuário entrar de novo sem fechar nem recarregar a página **ENTÃO** ele volta ao cardápio com os itens marcados. Se outro usuário entrar, ou se a pessoa sair por conta própria, a escolha é descartada. (P3)

### Pedidos anteriores
- **RN18 -** Cada pedido mostra número, data e itens. No celular, vira um cartão; na tela larga, uma linha.
- **RN19 - SE** ainda não há pedidos **ENTÃO** a tela diz isso e mostra só um botão, "Fazer o primeiro pedido".

## Base técnica
- **BT01:** cores e sombras das telas vêm de tokens em `src/index.css`. Saem os estilos que nenhuma tela usa.
- **BT02:** a página se declara em português (`lang="pt-BR"`), e o ícone da aba vem do projeto, não de outro site.
- **BT03:** os testes da spec 001 continuam passando. Só muda neles o que esta spec alterar.
- **BT04:** as imagens de tela do `README.md` são refeitas.
- **BT05:** as 16 fotos têm licença livre, ficam no projeto e têm o crédito registrado. (P2)
- **BT06:** saem de `front-end/src/assets/` as 15 imagens sem uso. (P5)
- **BT07:** a skill `visual` recebe a paleta e as medidas, e perde as pendências resolvidas.

## Critérios de aceite

### Todas as telas
- **CA01 (RN01): sem rolagem horizontal**
  - **Dado** o login, o cardápio, a confirmação e os pedidos, com um alimento de nome longo (60 letras)
  - **Quando** são abertos em 320, 375, 768 e 1280 px
  - **Então** a largura do conteúdo não passa da largura da janela em nenhum deles
- **CA02 (RN02): contraste**
  - **Dado** as mesmas telas, com itens escolhidos e com aviso de erro
  - **Quando** o contraste de cada texto é medido
  - **Então** nenhum fica abaixo do mínimo
- **CA03 (RN03): só com o teclado**
  - **Dado** uma pessoa sem mouse
  - **Quando** ela entra, monta um pedido, confirma e sai
  - **Então** consegue tudo com Tab, Enter, Espaço e Esc, sempre vendo o foco, sem a barra do resumo cobrir o item focado
- **CA04 (RN04): área de toque**
  - **Dado** as telas em 375 px
  - **Quando** botões e cartões são medidos
  - **Então** todos têm pelo menos 44 x 44 px
- **CA05 (RN05): menos movimento**
  - **Dado** a preferência "reduzir movimento" ligada
  - **Quando** a pessoa escolhe um item e abre o resumo
  - **Então** a mudança é imediata
- **CA06 (RN06): cabeçalho**
  - **Dado** a pessoa no cardápio, em 320 px
  - **Quando** olha o cabeçalho e clica no logo
  - **Então** vê a marca inteira e o próprio nome, consegue sair pelo menu e chega aos pedidos pelo logo

### Entrar
- **CA07 (RN07, RN08, RN09): login no celular**
  - **Dado** a tela de login em 375 x 667 px
  - **Quando** ela abre
  - **Então** marca, dois campos com rótulo e botão "Entrar" aparecem sem rolar, e "Não tenho cadastro" não aparece

### Montar o pedido
- **CA08 (RN10): colunas**
  - **Dado** o cardápio com 16 itens
  - **Quando** é aberto em 360 px e em 1280 px
  - **Então** há duas colunas ou mais no primeiro e mais colunas no segundo
- **CA09 (RN11): quanto escolher**
  - **Dado** o cardápio aberto
  - **Quando** a pessoa lê os títulos
  - **Então** Acompanhamentos diz "Escolha quantos quiser", e as outras três, "Escolha até 1"
- **CA10 (RN12): item escolhido**
  - **Dado** Lasanha escolhida
  - **Quando** a pessoa clica em Peixe frito
  - **Então** o ícone de marcado passa para Peixe frito e some de Lasanha, e o leitor de tela recebe a mesma informação
- **CA11 (RN13): foto que falha**
  - **Dado** um alimento com endereço de foto inválido
  - **Quando** o cardápio abre
  - **Então** a imagem substituta aparece, e o cartão tem o mesmo tamanho dos outros
- **CA12 (RN14): resumo sempre visível**
  - **Dado** Arroz e Lasanha escolhidos
  - **Quando** a pessoa rola a página do começo ao fim, em 375 px e em 1280 px
  - **Então** "Finalizar pedido" e o resumo ficam visíveis o tempo todo, e o último item não fica escondido atrás da barra
- **CA13 (RN15): retirar pelo resumo**
  - **Dado** Arroz e Lasanha escolhidos
  - **Quando** a pessoa retira Arroz no resumo
  - **Então** Arroz fica desmarcado no cardápio, e o pedido enviado só tem Lasanha
- **CA14 (RN16): nada escolhido**
  - **Dado** nenhum item escolhido
  - **Quando** a pessoa tenta finalizar
  - **Então** vê o aviso sem precisar rolar, e nenhum pedido é enviado
- **CA15 (RN17): pedido gravado**
  - **Dado** um pedido confirmado pela API com o número 12
  - **Quando** a resposta chega
  - **Então** a tela mostra "Pedido nº 12 finalizado", e o pedido está em "Pedidos anteriores"
- **CA19 (RN20): sessão vencida no meio do pedido**
  - **Dado** Igor com Arroz e Lasanha escolhidos e a sessão vencida
  - **Quando** ele confirma, é levado ao login e entra de novo
  - **Então** volta ao cardápio com os dois marcados, e nada foi enviado antes de ele confirmar outra vez
  - **E** se quem entra é o João, mesmo que tenha o mesmo nome, ou se Igor tinha saído por conta própria, nada vem marcado

### Pedidos anteriores
- **CA16 (RN18): histórico no celular**
  - **Dado** um pedido com oito itens
  - **Quando** a pessoa abre os pedidos em 320 px e em 1280 px
  - **Então** lê número, data e os oito itens nos dois
- **CA17 (RN19): primeiro pedido**
  - **Dado** um usuário sem pedidos
  - **Quando** ele entra
  - **Então** vê o aviso e um só botão de pedir, que leva ao cardápio

### Base técnica
- **CA18 (BT01, BT02, BT03): verificação**
  - **Dado** o fim da implementação
  - **Quando** se roda `./scripts/check.sh` e se procura cor fixa nos componentes
  - **Então** tudo passa, e não há cor fora dos tokens

## Decisões
Aprovadas em 29/12/2026.
- **P1:** a cor principal é o caramelo da tabela, e não o verde.
- **P2:** as 16 fotos são trocadas por outras de licença livre, guardadas no projeto, com o crédito registrado. Os endereços no banco mudam por migration.
- **P3:** a escolha volta depois do login, nas condições da RN20.
- **P4:** a janela de confirmação continua, porque ainda não dá para cancelar um pedido.
- **P5:** as 15 imagens sem uso são apagadas. O git guarda o resto.
