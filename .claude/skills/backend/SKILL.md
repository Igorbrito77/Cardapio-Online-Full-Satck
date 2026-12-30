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
- Todo endpoint tem `@ApiOperation` e `@ApiResponse`: o Swagger é o contrato com o front.

## Invariantes
1. Senha NUNCA é guardada em texto puro nem sai em resposta ou log.
2. Todo dado recebido é validado na API por um DTO com `class-validator`. Lista tem `@ArrayMaxSize`, e texto tem tamanho máximo.
3. Condição de `where` NUNCA recebe `undefined`: o TypeORM 0.3 ignora o campo em vez de falhar. Foi assim que o login
   passou a aceitar só o e-mail.
4. Falha SEMPRE sai como exceção HTTP do Nest, com o status certo. NUNCA `return { message: 'Erro...' }`, que chega ao
   front como 201.
5. O usuário de um dado privado vem do login, NUNCA de um id enviado pelo cliente. Id de outro recebe a mesma resposta
   de um que não existe.
6. Gravação em mais de uma tabela usa uma transação e só o `manager` dela.
7. Valor que vem de fora NUNCA é concatenado em SQL: vai como parâmetro (`:nome`).
8. Segredo novo NUNCA é commitado: fica no `.env`, entra no compose como `${NOME:?mensagem}` e no `.env.example` com
   valor fictício.
9. `synchronize` NUNCA é ligado.
10. Listagem nova tem limite no banco e ordem com desempate por `id`.

## Mudar o banco
Ainda não há migrations. O esquema está em `api/sql/create_tables.sql`, e os dados iniciais em `fill_tables.sql`; os dois
só rodam quando o banco é criado do zero.
1. Altere a entity e o `create_tables.sql` juntos.
2. Escreva no plano o `ALTER` que o banco existente precisa receber e mostre ao dev antes de rodar.
3. O Postgres não cria índice para chave estrangeira, e hoje nenhuma tem: avalie ao criar consulta por ela.

## Pendências conhecidas
Não são achado em diff que não toque nelas; ao tocar, corrija ou pergunte.
- 1: as senhas estão em texto puro, e `GET /user` devolve todas, sem login.
- 2: os DTOs têm as regras, mas nada as executa. Falta registrar o `ValidationPipe` e instalar o `class-transformer`,
  de que ele depende.
- 3: o login (`api/src/users/users.service.ts`).
- 4: os `catch` de `users.controller.ts` e `pedido.controller.ts`.
- 5: a API não tem autenticação nenhuma; o login só devolve o id.
- 6: `create`, em `api/src/pedido/pedido.service.ts`, grava o pedido e os itens separados.
- 8: usuário e senha do banco estão em `app.module.ts` e no compose. As variáveis `DB_*` do compose não são lidas.

## Decisões em aberto
- Adotar migrations do TypeORM?
- Como manter a sessão: cookie ou token?

## Armadilhas
1. Import que começa com `src/` funciona na API e quebra no Jest. Use caminho relativo.
2. `npm run lint` tem `--fix` e reescreve arquivos que você não tocou. Para só verificar, use o `check.sh`.
3. O `package-lock.json` da API não tem o `class-validator`, que está no `package.json`: `npm ci` falha.
4. `test/app.e2e-spec.ts` abre o `AppModule`, que aponta para o banco de desenvolvimento. Não escreva e2e que grava antes
   de haver um banco de teste.
5. A pasta `api/dist` é criada pelo container e pertence ao root.
