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
iniciais. Pergunte antes. O `check.sh` não toca nele: testa em outro, o `db-teste`. As migrations pendentes são aplicadas
quando a API sobe.

## Fluxo de uma feature
1. **Spec:** escreva `spec.md` a partir de `specai/_templates/spec.md`. O que estiver ambíguo vira pergunta, não suposição.
2. **Plano:** com a spec aprovada, escreva `plan.md` a partir do template. Cada fase diz quais regras (RN) atende.
3. **Execução:** com o plano aprovado, implemente uma fase por vez.
4. **Verificação:** rode `./scripts/check.sh` ao fim de cada fase. No fim da feature, ofereça os agentes `revisor-aceite` e `revisor-invariantes`.
5. **Colheita:** ofereça o agente `colhedor` para guardar nas skills o que foi aprendido.

Correção pequena, ajuste de texto ou de estilo não precisa de spec: faça e verifique.

## Regras
- Uma tarefa só está pronta com `./scripts/check.sh` verde. Se algo falhar, mostre a saída; nunca pule ou apague teste
  para passar.
- Regra de negócio nova ou alterada vem com teste.
- As invariantes da skill `cardapio` só mudam com autorização explícita. Se o pedido conflitar com uma delas, pare e avise.
- `synchronize` do TypeORM fica desligado.
- O README tem duas versões, `README.md` em inglês e `README.pt-BR.md` em português. Mudou uma, atualize a outra.
- Commit só quando for pedido. O push é sempre manual, e um hook bloqueia.
