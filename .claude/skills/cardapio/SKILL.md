---
name: cardapio
description: >-
  Regras de negócio do Cardápio Diário: usuário, alimento, categoria e pedido. Use ao escrever spec ou plano, e ao
  implementar ou revisar qualquer regra desses temas. NÃO use para convenção de código (→ backend, frontend).
---

# Cardápio Diário

Estado: login com sessão, montagem do pedido e histórico existem. Cadastro de usuário e de alimento, troca de senha, preço,
área da cozinha e cancelamento não existem: usuário novo entra por SQL, como explica o `README.md`.

## Conceitos
| Termo | O que é |
|---|---|
| Usuário | Quem faz pedidos. Entra com e-mail, que não se repete e ignora maiúsculas e espaços nas pontas, e senha |
| Sessão | O que mantém a pessoa logada. Vence 8 horas depois do login, ou quando ela sai |
| Alimento | Item que pode ser escolhido, com nome, foto e uma categoria |
| Categoria | Acompanhamento, Proteína, Bebida ou Sobremesa. O front separa os itens pelo nome exato, com acento |
| Pedido | Os alimentos, sem repetir, que um usuário escolheu em uma data. O `numero` é sequencial, único para todos os usuários |

## Invariantes
1. Pedido tem pelo menos um alimento.
2. Pedido tem no máximo uma proteína, uma bebida e uma sobremesa. Acompanhamento não tem limite.
3. Pedido pertence a um usuário, e só ele vê os próprios pedidos.
4. Pedido só aparece como finalizado depois que a API confirma a gravação.

## Decisões em aberto
Não invente a resposta. Pergunte ao escrever a spec que tocar no tema.
- Um pedido por usuário por dia? A primeira versão do login tinha essa regra, em código comentado.
- O cardápio muda a cada dia? Hoje a data aparece no título, mas os alimentos são sempre os mesmos.
- Há horário limite para pedir? Dá para alterar ou cancelar?
- O pedido tem preço? A primeira versão da tela o mostrava, em código comentado.
- Quem prepara vê os pedidos em qual tela, e com qual perfil de acesso?

## Armadilhas
1. O pedido é gravado em UTC, em coluna `timestamp` sem fuso: às 21h de Brasília, o banco já está no dia seguinte.
   Regra que depende do "dia" precisa converter para o horário local.
2. A categoria é reconhecida pelo nome exato, na API (`ESCOLHA_UNICA`, em `pedido.service.ts`) e na tela (`CATEGORIAS`,
   em `PaginaInicial`). Renomear no banco desliga o limite e some com os itens da tela, sem erro: mude os três juntos.
