# Plano 001: Acesso e pedido seguros

Status: concluído
Spec: `specai/001-acesso-e-pedido-seguros/spec.md`

## Impacto

### Banco
Uma migration, `ProtegeAcesso`, sobre as tabelas que já existem. Pedidos, itens, alimentos e categorias não mudam.

| Mudança | Para |
|---|---|
| `usuario.senha` vira `usuario.senha_hash`, e cada senha é trocada pelo hash dela | RN10, RN11 |
| Índice único em `lower(trim(email))` de `usuario` | RN04 |
| Tabela nova `sessao`: `token_hash` varchar(64) como chave, `usuario_id`, `expira_em` timestamptz | RN05, RN07, RN08 |

### API
| Endpoint | Acesso | Resposta |
|---|---|---|
| `POST /sessao` com `{ email, senha }` | livre | 200 `{ nome }` e o cookie da sessão |
| `GET /sessao` | sessão | 200 `{ nome }`: diz à tela quem está logado |
| `DELETE /sessao` | livre | 204, e apaga a sessão no banco e o cookie |
| `GET /pedido` | sessão | 200, com os pedidos de quem está logado, no formato atual |
| `POST /pedido` com `{ alimento_ids }` | sessão | 201 `{ id, numero }` |
| `GET /alimento` | livre | como hoje |
| `POST /user/login`, `GET /user`, `POST /user`, `PUT /user/:id`, `GET /pedido/:user_id` | | retirados, 404 |

Todo erro tem o formato `{ statusCode, codigo, message }`, com `message` em português, pronta para a tela:

| Status e código | Quando |
|---|---|
| 400 `DADOS_INVALIDOS` | campo ausente, vazio, repetido ou de outro tipo, inclusive a lista de alimentos |
| 400 `PEDIDO_INVALIDO` | alimento que não existe ou mais de um item em categoria de escolha única, com o motivo |
| 401 `CREDENCIAIS_INVALIDAS` | e-mail ou senha errados |
| 401 `SEM_SESSAO` | nenhum cookie enviado |
| 401 `SESSAO_VENCIDA` | cookie enviado, mas vencido ou já encerrado |
| 404 `NAO_ENCONTRADO`, 500 `ERRO_INTERNO` | endereço que não existe; falha inesperada, sem detalhe para a tela |

### Front
| Arquivo | Mudança |
|---|---|
| `src/sessao/` (novo) | Contexto com os estados carregando, logado, visitante e erro, e a rota que exige sessão |
| `src/components/Aviso/` (novo) | Mensagem na tela, no lugar do `alert` |
| `src/services/api.js` | Envia o cookie, espera no máximo 15 segundos e trata o 401 em um lugar só |
| `LoginForm`, `Cabecalho`, `ListaPedido`, `PaginaInicial`, `routes.js` | Passam a usar a sessão e a navegar sem recarregar a aplicação |

As rotas continuam as mesmas: `/`, `/pedidos` e `/lista`.

### Volume e limites
- `sessao` cresce a cada login. As vencidas são apagadas no login seguinte de qualquer pessoa.
- `alimento_ids` aceita até 50 itens; e-mail, até 50 caracteres, como a coluna; senha, até 200.
- `GET /pedido` continua sem limite. Cada pessoa tem uns poucos pedidos por semana, e a paginação fica para o redesign.
  A ordem ganha desempate por `id`.

### Invariantes tocadas (skill `cardapio`)
- **1 e 2:** passam a ser garantidas na API, dentro da transação que grava.
- **3:** o usuário vem da sessão, e nenhum endpoint recebe id de usuário.
- **4:** a tela só mostra sucesso com a resposta 201 em mãos.

## Decisões técnicas
- **D1 - Migrations do TypeORM, a partir desta.** Resolve a decisão em aberto da skill `backend`. Converter senha exige código, e um `.sql` não roda em banco que já existe. `create_tables.sql` e `fill_tables.sql` ficam como ponto de partida; as migrations rodam por cima quando a API sobe, e o caminho é o mesmo em banco novo e antigo.
- **D2 - Sessão guardada no banco, com cookie `HttpOnly` e `SameSite=Strict`.** Resolve a outra decisão em aberto. Um token assinado (JWT) continuaria valendo depois de sair, o que contraria a RN07. O cookie não é lido por JavaScript, e o banco guarda só o hash do token. É o mesmo desenho do `lab-claude`.
- **D3 - Hash de senha com `scrypt`, do próprio Node.** Não acrescenta dependência. Medido no container: 162 ms por login. E-mail inexistente faz o mesmo cálculo, para o tempo de resposta não revelar quais contas existem.
- **D4 - Toda a API exige sessão, exceto o que for marcado como público.** Endpoint novo nasce protegido; esquecer a marca bloqueia, em vez de expor.
- **D5 - CORS só para o endereço do front.** Navegador não envia cookie com `origin: '*'`. O endereço vem de `FRONT_ORIGEM`, com `http://localhost:3000` no compose. Abrir por `127.0.0.1` ou pelo IP da rede não funciona; o endereço da API já é fixo em `localhost` hoje.
- **D6 - Conexão com o banco lida das variáveis `DB_*`.** Hoje elas existem no compose e são ignoradas, com a porta errada (5440, que é a externa). É isso que permite apontar os testes para outro banco. Usuário e senha locais continuam no compose, para o `docker compose up` seguir funcionando sem preparo.
- **D7 - Banco de teste separado, em memória.** Serviço `db-teste` no compose, em um perfil que o `docker compose up` não inicia. O `check.sh` sobe e remove. Testado: pronto em 2 segundos, com os mesmos arquivos SQL. Os testes se recusam a rodar se o banco não for esse.
- **D8 - Consultas SQL saem do log.** O `logging: true` grava os parâmetros, e foi assim que a senha apareceu. Ficam avisos e migrations. O nível `error` também saiu, na revisão, pelo mesmo motivo; a falha de uma consulta aparece pelo `FiltroDeErros`.
- **D9 - Jest do front corrigido por configuração.** Testado: mapear `react-router/dom` no `package.json` e definir `TextEncoder` no `setupTests.js` bastam. Não é preciso trocar o Create React App agora.
- **D10 - Comando para gerar o hash de uma senha.** Sem os endpoints de usuário, conta nova é criada por SQL, e ninguém escreve um hash à mão.

## Riscos
- **A migration não tem volta.** Hash não vira senha de novo. A volta é restaurar o backup da fase 2.
- **A API em execução aplica a migration sozinha**, porque recarrega quando um arquivo muda. O serviço `api` fica parado até o backup estar feito e a migration testada no `db-teste`.
- **Entre as fases 2 e 5 a aplicação fica incompleta:** o front antigo chama endpoints que não existem mais. O trabalho fica em uma branch e só vai para a `master` no fim.

## Fases

### Fase 1: Base de testes da API
> Atende: BT03, BT04 e parte de BT01 e BT02

- [x] `api/package.json` e `package-lock.json`: entra o `class-transformer`, e o `class-validator` volta ao lockfile. Testado: nenhuma outra versão muda, e `npm ci` passa
- [x] Formatação automática da API em um commit só dela, sem outra mudança junto, para não esconder o resto no diff
- [x] Os 36 erros de lint que sobram, quase todos imports sem uso, corrigidos à mão. Sai `alimento/dto/create-user.dto.ts`, que nada usa
- [x] `src/app.module.ts`: conexão por `DB_*` (D6) e log sem consultas (D8)
- [x] `docker-compose.yml`: `DB_PORT` 5432, `FRONT_ORIGEM` e o serviço `db-teste` (D7)
- [x] `test/apoio.ts`: sobe a aplicação igual à real e recusa outro banco que não o `db-teste`
- [x] `scripts/check.sh`: etapa `api-e2e`, que sobe e remove o `db-teste`; o lint passa a incluir `test/`
- [x] Imports `src/...` viram relativos, para o Jest encontrar
- [x] Testes: `GET /alimento` devolve os 16 itens com categoria. Sai `app.controller.spec.ts`, que testa arquivos inexistentes, e os de `alimento` são reescritos
- [x] `./scripts/check.sh` com `api-tipos`, `api-lint` e `api-e2e` verdes. Seguem na linha de base só os testes de `users`, `pedido` e do front

### Fase 2: Login e sessão na API
> Atende: RN01, RN02, RN03, RN04, RN05, RN07, RN08, RN09, RN10, RN11, RN12, RN19

- [x] Backup do banco de desenvolvimento com `pg_dump`, fora do repositório, e conferência de que não há e-mail repetido
- [x] `src/users/senha.ts`: gerar e conferir hash (D3), e o comando `npm run senha:hash` (D10)
- [x] `src/database/migrations/`: `ProtegeAcesso`, testada no `db-teste` antes de ser registrada
- [x] `src/users/entities/user.entity.ts`: `senhaHash` fora das consultas por padrão. Sai o `unique` da senha, que impediria duas pessoas de ter a mesma
- [x] `src/comum/validacao.ts`: `ValidationPipe` registrado no `AppModule`, que descarta campo desconhecido e responde `DADOS_INVALIDOS`
- [x] `src/sessao/`: entity, service, controller, cookie, DTO e o guard que protege toda a API (D2, D4)
- [x] `src/main.ts`: CORS restrito (D5)
- [x] Saem o controller, os DTOs e os testes gerados de `users`, e também o service e o módulo, que ficaram vazios
- [x] `src/comum/erros.ts`: surgiu na execução. Filtro que põe todo erro no formato combinado, inclusive o 404 e o 500 do Nest
- [x] Testes unitários de `senha.ts` e e2e de CA01 a CA06, CA08, CA09, CA11 e CA13
- [x] Teste e2e da migration (CA12): banco no estado antigo, com um pedido, recebe a migration; a senha continua valendo e o pedido continua igual
- [x] `./scripts/check.sh api` verde, fora os testes de `pedido`

### Fase 3: Pedido na API
> Atende: RN05, RN09, RN13, RN14, RN15

- [x] `src/pedido/dto/create-pedido.dto.ts`: só `alimento_ids`, de 1 a 50 inteiros sem repetição
- [x] `src/pedido/pedido.service.ts`: conferência das categorias e gravação do pedido e dos itens na mesma transação
- [x] `src/pedido/entities/pedido.entity.ts`: ganha o `numero`, para a resposta do pedido criado
- [x] `src/pedido/pedido.controller.ts`: usuário vindo da sessão e erro com o status certo
- [x] Testes e2e: CA06, CA10, CA14 e CA15. No CA16, um gatilho temporário no `db-teste` faz a gravação dos itens falhar
- [x] `./scripts/check.sh api` verde por inteiro

### Fase 4: Login e sessão no front
> Atende: RN01, RN02, RN03, RN06, RN07, RN08, RN09, RN13, RN20

- [x] `package.json` e `src/setupTests.js`: Jest com o React Router (D9). `App.test.js` passa a testar as rotas
- [x] `src/services/api.js`, `src/sessao/` e `src/components/Aviso/`
- [x] `LoginForm`: erro na tela, botão desabilitado durante o envio e aviso de sessão ausente ou vencida
- [x] `routes.js`: `/pedidos` e `/lista` exigem sessão
- [x] `Cabecalho`: nome vindo da sessão, e sair encerra também na API
- [x] As chaves antigas do `localStorage`, que incluem o e-mail, são apagadas e deixam de ser usadas
- [x] `ListaPedido`: busca sem id, com carregando, vazio e erro. Veio da fase 5, porque a sessão vencida aparece primeiro nela
- [x] `src/services/useBusca.js` e `src/testes/apiFalsa.js`: surgiram na execução
- [x] Testes: CA01, CA02, CA03, CA07, CA08 e CA09, e o CA10 na tela de pedidos
- [x] `./scripts/check.sh` verde por inteiro

### Fase 5: Pedido no front
> Atende: RN13, RN16, RN17, RN18, RN20

- [x] `PaginaInicial`: carregando e erro ao buscar o cardápio; a lista enviada passa a ser calculada da seleção, sem o segundo estado
- [x] `src/components/ConfirmarPedido/` (novo), com o resumo que ficava em `PaginaInicial`: "Enviando...", um envio por vez, erro dentro do resumo com a escolha mantida, e o aviso da RN18 quando não há resposta
- [x] Testes: CA17, CA18 e CA19
- [x] `./scripts/check.sh` verde por inteiro

### Fase 6: Aplicar e conferir
> Atende: RN11, RN19, BT01, BT02

- [x] Migration aplicada ao banco de desenvolvimento, com contagem de usuários, pedidos e itens antes e depois
- [x] Fluxo completo no navegador, em 1280 px e 375 px: entrar, pedir, conferir o histórico, sair e tentar voltar
- [x] CA20 a partir de um clone novo do repositório
- [x] `README.md`: endereço certo do Swagger (`/api`), usuários de exemplo e como criar um usuário
- [x] Skills e `CLAUDE.md`: saem a linha de base, as pendências resolvidas e as decisões tomadas em D1 e D2

## Onde cada critério é provado
| Critério | API | Tela |
|---|---|---|
| CA01, CA02, CA03, CA08, CA09 | fase 2 | fase 4 |
| CA04, CA05, CA11, CA12, CA13 | fase 2 | |
| CA06 | fases 2 e 3 | |
| CA07 | | fase 4 |
| CA10 | fase 3 | fase 4 |
| CA14, CA15, CA16 | fase 3 | |
| CA17, CA18, CA19 | | fase 5 |
| CA20 | fase 6 | fase 6 |

## Verificação e colheita
- [x] `revisor-aceite`: uma lacuna, na RN06. Com a sessão vencida, "Novo Pedido" ainda abria o cardápio. Corrigida
- [x] `revisor-invariantes`: cinco violações pequenas corrigidas, com teste nas de comportamento. Ícone de seleção e imagem substituta ficaram para o redesign, na skill `visual`
- [x] `colhedor`: sete armadilhas novas nas skills

Fora do plano: o `webpack` do front ficou fixo na 5.111.1, porque a 5.114.5 travava o servidor de desenvolvimento.

Ressalvas aceitas:
- Login e cardápio continuam com os problemas visuais conhecidos (campos sem rótulo, contraste, celular). São da spec do redesign.
- Sem limite de tentativas de login (P4 da spec) e com cookie sem a marca `Secure`, porque o sistema roda em `http` na máquina local. Os dois são obrigatórios antes de publicar.
