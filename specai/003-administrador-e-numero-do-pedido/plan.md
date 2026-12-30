# Plano 003: Administrador, cadastro de funcionários e número do pedido

Status: concluído
Spec: `specai/003-administrador-e-numero-do-pedido/spec.md`

## Impacto
- **Banco:** duas migrations, sem apagar usuário nem pedido.
  - `PerfisDeUsuario`: `usuario` ganha `perfil` (`funcionario` ou `administrador`, padrão `funcionario`) e `ativo` (padrão
    `true`), e o administrador de exemplo é incluído, com a senha já em hash.
  - `NumeroPorAno`: `pedido` ganha `sequencial` e `ano`, com o par único, e perde `numero`. Tabela nova `numeracao_pedido`
    (`ano`, `ultimo`), já preenchida a partir da renumeração. Índices em `pedido (usuario_id, data)` e `pedido (data)`.
- **API:**

| Endpoint | Quem usa | O que faz |
|---|---|---|
| `GET /funcionario`, `GET /funcionario/:id` | Administrador | Lista e consulta: `{ id, nome, email, ativo }` |
| `POST /funcionario`, `PUT /funcionario/:id` | Administrador | Cria e edita. Na edição, a senha é opcional |
| `PUT /funcionario/:id/ativo` | Administrador | Desativa e reativa |
| `GET /pedido/resumo-do-dia` | Administrador | `{ data, total_pedidos, itens: [{ nome, categoria, quantidade }] }` |
| `PUT /senha` | Quem está logado | Troca a própria senha |
| `POST` e `GET /sessao` | | Passam a devolver também o `perfil` |
| `POST /pedido` | | `numero` vira texto, "007/2026". Recusa o segundo do dia |
| `GET /pedido` | | `numero` em texto, em páginas e com `pedido_de_hoje` (fase 7) |
| `GET /pedido/hoje` | Quem está logado | `{ numero }` do pedido de hoje, ou `null` (fase 7) |

  Erros novos: 403 `SEM_PERMISSAO`, 404 `FUNCIONARIO_NAO_ENCONTRADO`, 409 `EMAIL_EM_USO`, 409 `JA_PEDIU_HOJE` e 400
  `SENHA_ATUAL_INCORRETA`.
- **Front:** telas novas em `/funcionarios`, `/funcionarios/novo`, `/funcionarios/:id`, `/resumo` e `/senha`. Mudam o login,
  o menu do cabeçalho, os pedidos anteriores, o cardápio e a confirmação. Peças novas: `Janela`, `CampoSenha` e
  `RotaDeAdministrador`.
- **Volume e limites:** `numeracao_pedido` ganha uma linha por ano. As listas de pedidos e de funcionários vêm de
  10 em 10 (fase 7). O resumo tem no máximo uma linha por alimento.
- **Invariantes tocadas:** `cardapio` 1 e 2 não mudam. A 3 vale também para o administrador: o resumo só tem quantidades, e
  nenhum endpoint devolve pedido de outra pessoa. A 4 não muda. Nenhuma precisa ser alterada.

## Decisões técnicas
- **D1 - O perfil é conferido na API, por `@SoAdministrador()`.** O `SessaoGuard`, que já vale para tudo, lê a marca e
  responde 403. No front, `RotaDeAdministrador` só evita mostrar uma tela que não vai funcionar.
- **D2 - O perfil nunca é aceito de fora.** O DTO não tem o campo, e o que vem a mais já é descartado. Os endpoints só acham
  contas de funcionário: id de administrador recebe o mesmo 404 de um que não existe.
- **D3 - Conta desativada é barrada em dois pontos:** no login, depois de conferir a senha, para o tempo de resposta não
  denunciar a situação; e a cada chamada, ao identificar a sessão. Desativar também apaga as sessões da pessoa.
- **D4 - O sequencial vem de `numeracao_pedido`, na mesma transação do pedido.** Um só comando cria a linha do ano ou soma 1.
  Uma sequence do Postgres não serve: não recomeça a cada ano e pula número quando o pedido é recusado.
- **D5 - "Já pediu hoje?" é conferido depois de pegar o número.** Essa linha fica travada até o fim da transação, então dois
  envios simultâneos passam um de cada vez, e o segundo já enxerga o primeiro. A recusa devolve o número. Um índice único
  por usuário e dia não serve, porque Igor já tem dois pedidos em 29/12.
- **D6 - O dia de Brasília é calculado em um só lugar,** `api/src/comum/dia.ts`, com o fuso `America/Sao_Paulo`. O front não
  refaz a conta: usa `pedido_de_hoje`. A coluna `data` continua em UTC.
- **D7 - A API monta "007/2026".** O front só mostra o texto.
- **D8 - `ConfirmarPedido` cede a janela para um componente `Janela`:** foco, Tab, Esc e cortina. O aviso do login usa a
  mesma peça, em vez de copiar esse código.
- **D9 - As migrations não têm volta.** Para desfazer, restaura-se o backup, como na `ProtegeAcesso`.

## Riscos
- **A API aplica a migration sozinha ao salvar o arquivo.** Nas fases 2 e 4, o serviço `api` fica parado enquanto a migration
  é escrita. Antes de subir: backup com `pg_dump`, e a migration mostrada a você.
- **Conta de administrador com senha pública.** `admin@gmail.com` / `123` serve para uso local. Entra na lista do que resolver
  antes de publicar o sistema, na skill `backend`.
- **Testes que mudam de propósito.** Alguns fazem dois pedidos seguidos com o mesmo usuário, comparam `numero` como número,
  exigem que "Não tenho cadastro" não apareça ou conferem que a migration mantém a tabela `pedido` igual. Mudam só nisso.
- **Testar à mão fica mais lento:** cada conta só pede uma vez por dia. Há seis contas de exemplo, e o e2e usa outro banco.

## Fases
Branch `feature/003-administrador-e-numero-do-pedido`, a partir da `feature/002-redesign-das-telas`, que ainda não está na
`master`. Commit por fase, quando você pedir.

### Fase 1: Foto do Guaracamp
> Atende: RN20, BT06

- [x] `front-end/public/fotos/guaracamp.jpg`, a partir de `~/Imagens/guaracamp.jpeg` (447 x 447 px, 19 KB): corte em 4:3, com
  a tampa e o rótulo inteiros na altura, sem ampliar. O banco já aponta para esse endereço, então não há migration
- [x] `creditos.html`: item do Guaracamp e ajuste na frase que diz que todas as fotos vêm do Wikimedia Commons
- [x] Skill `visual`: sai a pendência do Guaracamp, e a armadilha 2 registra a exceção
- [x] `./scripts/check.sh front` verde e foto conferida no navegador, em 375 e 1280 px

### Fase 2: Perfis e contas na API
> Atende: RN01, RN02, RN04, RN05, RN09 a RN15, RN24 a RN29, BT02

- [x] Migration `PerfisDeUsuario` e a entity `User`. Se `admin@gmail.com` já existir, ela para com um aviso
- [x] `sessao/`: `@SoAdministrador()` (D1), `perfil` na resposta e conta desativada barrada (D3)
- [x] `users/`: módulo, controller, service, DTOs e erros de `/funcionario` e `/senha`. A troca de senha e o fim das sessões
  ficam na mesma transação
- [x] Testes e2e: CA02, CA03 e CA09 a CA14, CA23 a CA27; migration com os cinco usuários e o administrador (CA01)
- [x] **Parada:** mostrar a migration a você, fazer o backup, aplicar e comparar usuários e pedidos antes e depois
- [x] `./scripts/check.sh` verde

### Fase 3: Telas de conta
> Atende: RN03, RN05 a RN15, RN24 a RN29

- [x] `Janela` (D8), com os testes atuais da confirmação passando sem mudança
- [x] `LoginForm`: "Não tenho cadastro" abaixo de "Entrar", com a janela de orientação
- [x] `sessao/`: `perfil` e `RotaDeAdministrador`. `Cabecalho`: "Trocar senha" para todos; "Resumo do dia" e "Funcionários"
  para o administrador. O link do resumo entra na fase 5, junto com a tela
- [x] `Funcionarios`: lista com situação em texto, e não só em cor; editar, desativar e reativar. Cartão no celular e linha na
  tela larga
- [x] `FormularioFuncionario`, para criar e editar, e `TrocarSenha`, os dois com `CampoSenha` e o botão "Mostrar senha"
- [x] Testes: CA04, CA06, CA07, CA08, CA12, CA13, CA26 e CA27 na tela
- [x] `./scripts/check.sh` verde e telas conferidas em 320, 375, 768 e 1280 px, e só com o teclado

### Fase 4: Número do pedido e um pedido por dia
> Atende: RN03, RN04, RN16 a RN19, RN30 a RN32, BT01, BT02

- [x] `comum/dia.ts` (D6), com teste sem banco: 20h, 22h e 0h05 de Brasília, e a virada do ano
- [x] Migration `NumeroPorAno`: renumera por data e `id` dentro do ano de Brasília e preenche `numeracao_pedido`
- [x] `pedido.service.ts`: número (D4), recusa do segundo pedido (D5), `numero` em texto (D7) e `de_hoje`
- [x] `ListaPedido` e `PaginaInicial`: aviso "Você já fez o pedido de hoje: nº 007/2026." no lugar do botão e do cardápio.
  `ConfirmarPedido` mostra a recusa da API, para quem pediu em outra aba
- [x] Testes: CA05, CA15 a CA19 e CA28 a CA31. Os que dependem da hora usam relógio simulado
- [x] **Parada:** mostrar a migration a você, fazer o backup, aplicar e conferir que os pedidos 3, 5 e 6 viraram 001, 002 e
  003/2026, com as mesmas datas e os mesmos itens
- [x] `./scripts/check.sh` verde

### Fase 5: Resumo do dia
> Atende: RN05, RN08, RN21, RN22, RN23

- [x] `GET /pedido/resumo-do-dia`, com a soma feita no banco e sem nenhum dado de quem pediu
- [x] `ResumoDoDia`: total de pedidos, itens por categoria, botão "Atualizar", e os estados carregando, vazio e erro. Link no
  menu do administrador
- [x] Testes: CA02 e CA04 para o resumo, CA32 e CA33, e pedido de conta desativada continua contado (CA23)
- [x] `./scripts/check.sh` verde e tela conferida em 320, 375, 768 e 1280 px

### Fase 6: Documentação e fechamento
> Atende: BT03, BT04, BT05

- [x] `README.md`: tabela de acesso com perfil, e-mail e senha; cadastro pela tela no lugar do SQL; descrição e imagens novas
- [x] O comando `senha:hash` continua, citado só para recuperar a senha do administrador, que não é editável pela tela
- [x] Skill `cardapio`: estado, conceitos e decisões que saem de "em aberto" (um pedido por dia e quem vê os pedidos). As
  invariantes ficam como estão. Skills `backend` e `frontend`: perfil, dia de Brasília e `Janela`
- [x] Subir com um banco novo, em um projeto separado do compose, e seguir o `README.md` do começo (CA21, CA22)
- [x] `./scripts/check.sh` verde

### Fase 7: Listas em páginas e pedidos de exemplo
> Atende: RN33 a RN38. Pedida depois da revisão, para resolver o histórico sem limite

- [x] `comum/paginacao.ts`: 10 por página, valor fixo na API, com a página validada por DTO. `GET /pedido` e `GET /funcionario`
  passam a devolver `{ itens, total, pagina, paginas }`, com a contagem e o corte feitos no banco
- [x] `GET /pedido` ganha `pedido_de_hoje`, no lugar do `de_hoje` de cada item, que só serviria na página 1. `GET /pedido/hoje`,
  novo, atende o cardápio, que antes buscava o histórico inteiro
- [x] Migration `PedidosDeExemplo`, só com inclusões: em 2025, para a sequência de 2026 não mudar. Ensaio em uma cópia do banco,
  backup e comparação antes e depois
- [x] Front: `useListaPaginada`, com a página no endereço, e o componente `Paginacao`, em `ListaPedido` e `Funcionarios`
- [x] Testes: CA34 a CA38. Telas conferidas em 320, 375, 768 e 1280 px, e só com o teclado
- [x] `README.md`, skills e `./scripts/check.sh` verde

## Onde cada critério é provado
| Critério | Teste automático | Navegador |
|---|---|---|
| CA01, CA02, CA03, CA09, CA10, CA11, CA14, CA24, CA25 | fase 2 | |
| CA04, CA08, CA12, CA13, CA26, CA27 | fases 2 e 3 | fase 3 |
| CA06, CA07 | fase 3 | fase 3 |
| CA05, CA16, CA17, CA18, CA19, CA28, CA29, CA31 | fase 4 | |
| CA15, CA30 | fase 4 | fase 4 |
| CA20 | | fase 1 |
| CA23 | fases 2 e 5 | |
| CA32, CA33 | fase 5 | fase 5 |
| CA21, CA22 | | fase 6 |
| CA34, CA35, CA36, CA37 | fase 7 | fase 7 |
| CA38 | fase 7 | |

## Verificação e colheita
- [x] `revisor-aceite`: os 33 critérios passaram em execução; uma falha na RN12, corrigida
- [x] `revisor-invariantes`: sem violação; sete ressalvas, cinco corrigidas e duas para decisão do dono
- [x] `colhedor`: corrida entre conferir a senha e gravar, limite de texto, fuso e medição em tela estreita

O que mudou em relação ao plano:
- As duas migrations foram aplicadas juntas, no fim da fase 4, com um só backup. Antes, foram ensaiadas em uma cópia do
  banco. Usuários, pedidos e itens ficaram idênticos; só os números dos pedidos mudaram.
- Entrou um índice em `pedido_alimento (pedido_id)`, que o histórico e o resumo usam.
- Os testes e2e agora rodam ao mesmo tempo, cada arquivo no próprio banco dentro do `db-teste`.
- Quem valida o cadastro e a troca de senha é só a API. A tela mostra o motivo que ela devolve.
- O teste no navegador achou, e foram corrigidos: aviso que passava da tela com nome muito longo, número do pedido quebrado
  em duas linhas e foco do teclado perdido depois de "Desativar".

Corrigido depois da revisão:
- Login ou troca de senha em andamento escapava do encerramento das sessões, e a senha antiga ainda podia desfazer a troca.
- Data do pedido e do cardápio no fuso do navegador, e não no de Brasília.
- Nome e e-mail com caracteres invisíveis passavam do limite da coluna.
- Foco perdido em "Entrar" depois de um erro, e detalhes que faltavam no Swagger.
- Quem já pediu em outra aba via "Confirmar" de novo. Agora a janela leva aos pedidos.

Na fase 7, a medição achou rolagem horizontal em 320 px na lista de funcionários, corrigida: no celular, "Página 2 de 3" fica
acima dos botões.

Decidido depois da revisão:
- O administrador pode redefinir a senha de alguém, entrar como essa pessoa e ver os pedidos dela (RN04 e RN11). Aceito pelo
  dono do projeto em 30/12/2026 e registrado na skill `cardapio`.

Ressalvas aceitas:
- As medidas de tela foram feitas no Firefox, com um roteiro fora do repositório.
