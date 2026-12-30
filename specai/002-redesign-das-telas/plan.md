# Plano 002: Redesign das telas

Status: aprovado
Spec: `specai/002-redesign-das-telas/spec.md`

## Impacto
- **Banco:** só `alimento.url`, nas 16 linhas de exemplo, por migration (D3). Usuários e pedidos não mudam.
- **API:** `POST` e `GET /sessao` passam a devolver também o `id` do próprio usuário (D4). `GET /alimento` ganha ordem fixa (D5). Nenhum endpoint novo.
- **Front:** as três telas, o cabeçalho, os avisos e a confirmação mudam de aparência. Componentes novos: `CartaoAlimento` e `ResumoDoPedido`. As rotas são as mesmas.
- **Volume e limites:** nada cresce no banco. O repositório ganha 16 fotos, de até 80 KB cada.
- **Invariantes tocadas:** `cardapio` 1 e 2 continuam garantidas na API. A 3 vale também para a escolha guardada (RN20), que é conferida pelo `id`. A 4 não muda: "finalizado" só aparece depois da resposta.

## Decisões técnicas
- **D1 - CSS por componente, com tokens.** Cores, sombras e contorno de foco ficam em `src/index.css`. Botões viram classes globais (`botao-principal`, `botao-secundario`), no lugar de `.button` e `.botao-novo-pedido-2`. O foco usa `--foco`; sobre o marrom do cabeçalho, onde o azul some (2,7:1), usa `--destaque`.
- **D2 - Um só resumo, e o CSS muda o lugar dele.** `ResumoDoPedido` fica ao lado do cardápio a partir de 1024 px e vira a barra de baixo antes disso. Duas versões na página fariam o leitor de tela ler tudo em dobro.
- **D3 - As fotos ficam em `front-end/public/fotos/`, e o banco guarda `/fotos/arroz.jpg`.** A migration só troca a linha que ainda tem o endereço original, então foto que você tenha mudado é mantida. Ela tem volta.
- **D4 - A API devolve o `id` de quem entrou.** Hoje ela só devolve o nome, e nomes se repetem. O `id` só serve para a tela comparar; a API continua sem aceitar id enviado por ela. A tela também passa a usá-lo no lugar do nome para perceber que outra aba trocou de usuário.
- **D5 - `GET /alimento` ordenado por `id`.** Sem ordem definida, a própria migration das fotos embaralharia o cardápio.
- **D6 - A escolha guardada fica só na memória da página.** Nada vai para o `localStorage`, onde outra pessoa no mesmo computador poderia ver.
- **D7 - Etapa `front-cores` no `check.sh`.** Falha se houver cor fixa em `src/components/`, para o padrão não se perder depois.

## Riscos
- **Fotos sem versão livre.** Conferi 10 dos 16 itens no Openverse, e todos têm opções. Faltam Coca-Cola, Guaracamp, Bolo no pote, Pavê de Bis, Sundae e Açaí. Guaracamp é o mais difícil, por ser marca. Sem foto fiel, uso uma parecida (copo de guaraná) ou a imagem substituta, e digo quais.
- **A API aplica a migration sozinha** quando o arquivo é salvo. O serviço `api` fica parado enquanto a fase 5 é escrita, com backup antes.
- **Os testes procuram textos que mudam**, como "Logout" e "Finalizar Pedido". Troca-se só o texto procurado; o comportamento verificado continua.

## Fases
Branch `feature/002-redesign-das-telas`, com um commit por fase. O primeiro leva a spec e o plano.

### Fase 1: Base visual e cabeçalho
> Atende: RN02, RN03, RN04, RN05, RN06, BT02, BT06

- [x] `src/index.css`: tokens da spec, botões, foco visível e `prefers-reduced-motion`. Saem `outline: 0`, a fonte Roboto e as regras sem uso
- [x] `Aviso` e `Cabecalho`: tokens, logo inteiro que leva aos pedidos, nome longo cortado com reticências e "Sair" no lugar de "Logout"
- [x] `public/index.html` e `manifest.json`: `lang="pt-BR"`, descrição, cores e ícones feitos a partir do castor
- [x] Remover as 15 imagens sem uso de `src/assets/`, `src/App.css` e `src/logo.svg`, depois de conferir de novo que nada os usa
- [x] Testes: logo leva aos pedidos; os de sair passam a procurar "Sair"
- [x] `./scripts/check.sh front` verde e cabeçalho conferido em 320 e 1280 px

### Fase 2: Login e pedidos anteriores
> Atende: RN01, RN07, RN08, RN09, RN18, RN19

- [x] `LoginForm`: rótulos visíveis, marca acima do formulário na tela estreita, sem "Não tenho cadastro"
- [x] `ListaPedido`: linha na tela larga e cartão no celular, com a mesma marcação. Sem pedidos, só o botão "Fazer o primeiro pedido"
- [x] Testes: rótulos; lista vazia com um só botão de pedir, que leva ao cardápio; pedido de oito itens
- [x] `./scripts/check.sh front` verde e as duas telas conferidas em 320, 375, 768 e 1280 px

### Fase 3: Cardápio, resumo e confirmação
> Atende: RN01, RN04, RN10, RN11, RN12, RN13, RN14, RN15, RN16, RN17

- [x] `CartaoAlimento`: cartão inteiro clicável, `aria-pressed`, ícone de marcado e imagem substituta do mesmo tamanho
- [x] `PaginaInicial`: grade que se adapta e "Escolha quantos quiser" ou "Escolha até 1" em cada categoria
- [x] `ResumoDoPedido` (D2): lista com botão de retirar, quantidade na barra, aviso de nada escolhido perto do botão. Espaço no fim da página para a barra não cobrir o último item nem o que tem foco
- [x] `ConfirmarPedido`: tokens no lugar das cores fixas e "Pedido nº 12 finalizado", com o número que a API já devolve
- [x] Testes: foto que falha, retirar pelo resumo, nada escolhido, número do pedido, limites por categoria. Os da spec 001 sobre envio, recusa, Esc e Tab continuam
- [x] `./scripts/check.sh front` verde e cardápio conferido em 320, 360, 375, 768 e 1280 px, com um nome de 60 letras

### Fase 4: Retomar a escolha
> Atende: RN20

- [x] API: `id` na resposta de `POST` e `GET /sessao`, no Swagger e nos testes (D4)
- [x] `src/sessao/`: guarda a escolha só quando a sessão se perde (D6), devolve ao mesmo `id` e descarta ao sair, ao trocar de usuário ou depois de usada
- [x] Testes: mesmo usuário, outro usuário de mesmo nome, saída por conta própria e nenhum envio automático
- [x] `./scripts/check.sh` verde

### Fase 5: Fotos
> Atende: RN13, BT05

- [x] Escolher as fotos: 15 das 16, porque o Guaracamp não tem versão livre; só com licença CC0, domínio público ou CC BY; cortar em 4:3 e reduzir
- [x] **Parada:** mostrar as fotos a você, com autor e licença, antes de gravar no banco
- [x] `front-end/public/fotos/creditos.html`, com autor, origem e licença de cada uma, e um link discreto "Créditos das fotos" no fim do cardápio, porque a CC BY pede crédito a quem vê
- [x] API: ordem em `GET /alimento` (D5) e migration `FotosDoProjeto` (D3), com o serviço `api` parado
- [x] Testes: ordem da lista; migration troca os 16 endereços, mantém um que foi alterado e desfaz
- [x] Backup, migration aplicada ao banco de desenvolvimento e comparação de usuários, pedidos e itens antes e depois
- [x] `./scripts/check.sh` verde, 15 fotos abrindo no navegador e o Guaracamp com a imagem substituta

### Fase 6: Medir e fechar
> Atende: RN01, RN02, RN03, RN04, RN05, BT01, BT03, BT04, BT07

- [x] `scripts/check.sh`: etapa `front-cores` (D7)
- [x] Medir no Firefox, em um banco descartável: largura, contraste e área de toque de cada tela, inclusive com erro, nome longo e itens escolhidos
- [x] Fluxo inteiro só pelo teclado, e com "reduzir movimento" ligado
- [x] `README.md`: imagens de tela novas
- [x] Skill `visual`: paleta, medidas e componentes; saem as pendências resolvidas. `frontend` e `backend`: o que mudou em sessão e fotos
- [x] `./scripts/check.sh` verde

## Onde cada critério é provado
| Critério | Teste automático | Navegador |
|---|---|---|
| CA01, CA02, CA04 | | fases 2 e 3, e tudo de novo na 6 |
| CA03, CA05 | | fase 6 |
| CA06 | fase 1 | fase 1 |
| CA07 | fase 2 | fase 2 |
| CA08, CA12 | | fase 3 |
| CA09, CA10, CA13, CA14, CA15 | fase 3 | fase 3 |
| CA11 | fase 3 | fase 5 |
| CA16, CA17 | fase 2 | fase 2 |
| CA18 | fase 6 | |
| CA19 | fase 4 | fase 6 |

## Verificação e colheita
- [x] `revisor-aceite`: todos os critérios provados em execução, sem falha
- [x] `revisor-invariantes`: sem violação; seis ressalvas, quatro corrigidas
- [x] `colhedor`: armadilhas de fotos estáticas, link para `public/` e escolha esvaziada ao gravar

Ressalvas aceitas:
- As medidas de tela são feitas no Firefox, com um roteiro fora do repositório. O `check.sh` não vê aparência, exceto cor fixa.
- Se a página for recarregada depois de a sessão vencer, a escolha se perde (D6).
