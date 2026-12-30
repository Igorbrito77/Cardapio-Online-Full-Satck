# Cardápio Diário

Sistema de pedidos de refeição: a pessoa entra, monta o prato e vê os pedidos anteriores. Projeto de estudo, criado
sem IA e agora evoluído com ela. Responda em português do Brasil, direto ao ponto.

## Estrutura
- `api/`: NestJS 11, REST, TypeORM 0.3, Postgres 16. Antes de mexer, use a skill `backend`.
- `front-end/`: React 19 em JavaScript, com Create React App. No compose, o serviço se chama `manager`. Antes de mexer,
  use a skill `frontend` e, se a mudança aparece na tela, também a `visual`.
- `specai/`: uma pasta por feature, no formato `NNN-nome-curto/`, com `spec.md` e `plan.md`.
- Regras de negócio: skill `cardapio`.

## Comandos
Node e Postgres rodam só em container. Não rode `npm` direto na máquina.

| Para | Comando |
|---|---|
| Subir tudo | `docker compose up -d` (front em :3000, API em :3077, Swagger em :3077/api, banco em :5440) |
| Verificar tudo | `./scripts/check.sh` (ou só `api` / `front`) |
| Rodar um teste | `docker compose run --rm -T --no-deps api npm test -- <arquivo>` (no front, `-e CI=true manager`) |
| Aplicar mudança no `package.json` | `docker compose up -d --build --no-deps -V manager` (ou `api`) |

O banco fica em um volume anônimo: `docker compose down` ou `-V` no serviço `db` apagam os pedidos e voltam aos dados
iniciais. Pergunte antes.

## Fluxo de uma feature
1. **Spec:** escreva `spec.md` a partir de `specai/_templates/spec.md`. O que estiver ambíguo vira pergunta, não suposição.
2. **Plano:** com a spec aprovada, escreva `plan.md` a partir do template. Cada fase diz quais regras (RN) atende.
3. **Execução:** com o plano aprovado, implemente uma fase por vez.
4. **Verificação:** rode `./scripts/check.sh` ao fim de cada fase. No fim da feature, ofereça os agentes `revisor-aceite` e `revisor-invariantes`.
5. **Colheita:** ofereça o agente `colhedor` para guardar nas skills o que foi aprendido.

Correção pequena, ajuste de texto ou de estilo não precisa de spec: faça e verifique.

## Regras
- Uma tarefa só está pronta com `./scripts/check.sh` verde, fora o que está na linha de base. Se algo falhar, mostre a
  saída; nunca pule ou apague teste para passar.
- Regra de negócio nova ou alterada vem com teste.
- As invariantes da skill `cardapio` só mudam com autorização explícita. Se o pedido conflitar com uma delas, pare e avise.
- `synchronize` do TypeORM fica desligado.
- Commit só quando for pedido. O push é sempre manual, e um hook bloqueia.

## Linha de base do check.sh (29/12/2026)
Já falhavam antes desta estrutura. Não piore, e apague a linha quando corrigir.
- `api-tipos`: `app.controller.spec.ts` testa arquivos que não existem mais.
- `api-lint`: 255 erros, 221 deles de correção automática.
- `api-testes`: 7 de 7 arquivos falham. São os gerados pelo Nest, sem as dependências simuladas.
- `front-testes`: o Jest 27 do Create React App não encontra `react-router/dom`, e o teste ainda é o de exemplo.
