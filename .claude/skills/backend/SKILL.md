---
name: backend
description: >-
  Convenções da API em `api/` (NestJS 11, REST, TypeORM 0.3, Postgres, Jest). Use ao criar ou alterar controller,
  service, entity, DTO, SQL ou teste em `api/`. NÃO use para regra de negócio do pedido (→ cardapio) nem para tela
  (→ frontend).
---

# Backend

Na dúvida sobre o framework, consulte https://docs.nestjs.com/llms.txt em vez de responder de memória.

## Organização
- Uma pasta por domínio em `api/src/<dominio>/`: `*.module.ts`, `*.controller.ts`, `*.service.ts`,
  `entities/*.entity.ts`, `dto/*.dto.ts` e o teste `*.spec.ts` ao lado do arquivo.
- Controller só recebe e devolve. Regra de negócio fica no service.
- O que vale para a API toda fica em `api/src/comum/`: erros, validação e leitura do ambiente. Erro novo de um domínio fica
  em `<dominio>.erros.ts`.
- Todo endpoint tem `@ApiOperation` e `@ApiResponse`: o Swagger é o contrato com o front.

## Invariantes
1. Senha NUNCA é guardada em texto puro nem sai em resposta ou log.
2. Todo dado recebido é validado na API por um DTO com `class-validator`. Lista tem `@ArrayMaxSize`, e texto tem tamanho máximo.
3. Condição de `where` NUNCA recebe `undefined`: o TypeORM 0.3 ignora o campo em vez de falhar. Foi assim que o login
   passou a aceitar só o e-mail.
4. Falha SEMPRE sai como exceção, com o status certo: uma classe que estende `ErroDaApi`, com `codigo` para o front e
   `message` pronta para a tela. NUNCA `return { message: 'Erro...' }`, que chega ao front como 201.
5. Todo endpoint exige sessão; só `@Publico()` abre um, e `@SoAdministrador()` restringe ao administrador. O usuário vem de
   `@UsuarioLogado()`, NUNCA de um id enviado pelo cliente. Id de outro recebe a mesma resposta de um que não existe.
6. Gravação em mais de uma tabela usa uma transação e só o `manager` dela.
7. Valor que vem de fora NUNCA é concatenado em SQL: vai como parâmetro (`:nome`).
8. Segredo novo NUNCA é commitado: fica no `.env`, entra no compose como `${NOME:?mensagem}` e no `.env.example` com
   valor fictício.
9. `synchronize` NUNCA é ligado.
10. Listagem nova vem em páginas, com `PaginaDto` e `paginar`, de `comum/paginacao.ts`, e ordem com desempate por `id`. O
    tamanho da página é fixo na API: quem chama não o escolhe.

## Mudar o banco
O esquema muda por migration do TypeORM. `api/sql/*.sql` é o ponto de partida, só roda em banco novo e não muda mais.
1. Crie `api/src/database/migrations/<timestamp>-<Nome>.ts` e registre a classe em `opcoes.ts`, em ordem cronológica.
   Altere a entity junto. Entity nova também entra em `opcoes.ts`.
2. As pendentes rodam quando a API sobe, inclusive quando o modo de desenvolvimento recarrega ao salvar. Com a API de pé,
   registrar a classe já altera o banco: pare a API, faça backup (`pg_dump -Fc`), mostre a migration ao dev e só então suba. Depois, compare contagem e `md5` de
   usuários, pedidos e itens antes e depois.
   Classe não registrada não roda, e o arquivo sozinho não avisa: o e2e de `test/migracao.e2e-spec.ts` é que acusa.
3. Migration já aplicada NUNCA é editada: a correção vai em outra.
4. O Postgres não cria índice para chave estrangeira. Só há os que alguma migration criou, como os de `pedido` e
   `pedido_alimento (pedido_id)` em `NumeroPorAno`: confira ao criar consulta por outra.

## Testes
- `*.spec.ts`, ao lado do arquivo, testa sem banco. `api/test/*.e2e-spec.ts` testa a API inteira, no serviço `db-teste`,
  um Postgres na memória que o `check.sh` sobe e apaga. Os arquivos rodam ao mesmo tempo, cada um no banco que passa a
  `subirApi`: use um nome novo em arquivo novo.
- O e2e só roda por `./scripts/check.sh api`. Fora do `db-teste` ele para antes de abrir a conexão, porque grava e apaga.
- No e2e, `subirApi` aplica as migrations antes dos testes: `alimento.url` já é `/fotos/<nome>.jpg`, caminho relativo servido pelo front, que sai na resposta como `foto_url`.
- `test/apoio.ts` tem `subirApi`, `entrar`, que devolve o cookie, `limparPedidosESessoes`, `restaurarContas` e
  `acertarRelogio`, para regra que depende do dia. A sessão também segue esse relógio: entre de novo depois de acertá-lo.
- As migrations criam pedidos de exemplo em 2025. Teste que conta pedidos chama `limparPedidosESessoes` antes, e o de migration
  olha só os que ele inseriu.
- Cada login leva cerca de 200 ms, pelo custo do hash. Em arquivo com muitos testes, reaproveite a sessão.

## Pendências conhecidas
Não são achado em diff que não toque nelas; ao tocar, corrija ou pergunte.
- 8: usuário e senha do banco estão no `docker-compose.yml`. São os da máquina local.
- 10: `GET /alimento` devolve o cardápio inteiro, de propósito: são 16 itens fixos, e a tela precisa de todos. Se o cadastro
  de alimento for criado, reveja.
- Antes de publicar: trocar a senha do administrador de exemplo, que está no `README.md`, limitar as tentativas de login e
  pôr `Secure` no cookie. Hoje o sistema só roda em `http`, na máquina local.

## Armadilhas
1. Import que começa com `src/` funciona na API e quebra no Jest. Use caminho relativo.
2. `npm run lint` tem `--fix` e reescreve arquivos que você não tocou. Para só verificar, use o `check.sh`.
3. A pasta `api/dist` é criada pelo container e pertence ao root.
4. O Postgres guarda microssegundos, e o JavaScript, milissegundos: teste que grava uma data e a compara logo depois
   precisa de folga.
5. `senhaHash` tem `select: false`: só vem do banco com `addSelect`, para não sair em resposta por engano.
6. Os níveis `query` e `error` do `logging` do TypeORM gravam os parâmetros da consulta, e o objeto do erro do banco
   também os traz. Não os ligue em `database/opcoes.ts` e, no log de um erro, escreva só a pilha, como em `comum/erros.ts`.
7. `array_agg` sem linhas devolve `null`, não lista vazia: use `coalesce(array_agg(...), '{}')`, como em
   `pedido.service.ts`.
8. O Postgres recusa o caractere `\0` em texto, e o erro vira 500: campo de texto novo que vai ao banco leva
   `@NotContains('\0')`, como em `sessao/dto/credenciais.dto.ts`.
9. `applyDecorators`, do Nest, aplica as regras de cima para baixo, ao contrário de decorators empilhados, em que a de
   baixo vem primeiro. A ordem decide qual mensagem sai: veja `users/dto/campos.ts`.
10. O número do pedido sai de `numeracao_pedido`, e essa linha fica travada até o fim da transação. É ela que impede dois
   pedidos simultâneos da mesma pessoa: a conferência de "já pediu hoje" precisa vir depois de pegar o número.
11. Conferir senha leva cerca de 200 ms, e nesse intervalo ela pode ser trocada, ou a conta, desativada. Quem confere e
    depois grava condiciona a gravação ao que conferiu, na mesma transação: ver `abrir`, em `sessao.service.ts`, e
    `trocarSenha`, em `users.service.ts`. Teste de corrida em ordem fixa: "003 RN12", em `test/senha.e2e-spec.ts`.
12. `MaxLength` não conta os seletores de variação (U+FE0F e U+FE0E), e o `varchar` conta: texto que vai para coluna
    com limite usa `CabeNaColuna`, de `users/dto/campos.ts`.
13. `comum/dia.ts` supõe `data` gravada em UTC, e isso vale porque o processo da API roda em UTC: NUNCA defina `TZ` no
    serviço `api`.
