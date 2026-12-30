---
name: cardapio
description: >-
  Regras de negócio do Cardápio Diário: usuário, alimento, categoria e pedido. Use ao escrever spec ou plano, e ao
  implementar ou revisar qualquer regra desses temas. NÃO use para convenção de código (→ backend, frontend).
---

# Cardápio Diário

Estado: login, montagem do pedido e histórico existem. Cadastro de usuário só tem endpoint, sem tela, e o DTO não prevê senha.
Cadastro de alimento, preço, área da cozinha e cancelamento não existem.

## Conceitos
| Termo | O que é |
|---|---|
| Usuário | Quem faz pedidos. Entra com e-mail e senha |
| Alimento | Item que pode ser escolhido, com nome, foto e uma categoria |
| Categoria | Acompanhamento, Proteína, Bebida ou Sobremesa. O front separa os itens pelo nome exato, com acento |
| Pedido | Os alimentos que um usuário escolheu em uma data. O `numero` é sequencial, único para todos os usuários |

## Invariantes
1. Pedido tem pelo menos um alimento.
2. Pedido tem no máximo uma proteína, uma bebida e uma sobremesa. Acompanhamento não tem limite.
3. Pedido pertence a um usuário, e só ele vê os próprios pedidos.
4. Pedido só aparece como finalizado depois que a API confirma a gravação.

## Pendências conhecidas
O código ainda não cumpre as invariantes nestes pontos. Não são achado em diff que não toque neles; ao tocar, corrija
ou pergunte.
- 1 e 2 só são garantidas na tela: a API grava qualquer lista.
- 3: `GET /pedido/:user_id` devolve os pedidos de qualquer usuário, sem login.
- 4: a tela mostra "Pedido Finalizado!" sem esperar a resposta, e a API responde 201 quando a gravação falha.

## Decisões em aberto
Não invente a resposta. Pergunte ao escrever a spec que tocar no tema.
- Um pedido por usuário por dia? Existe código comentado no login com essa regra.
- O cardápio muda a cada dia? Hoje a data aparece no título, mas os alimentos são sempre os mesmos.
- Há horário limite para pedir? Dá para alterar ou cancelar?
- O pedido tem preço? Há código comentado que o mostrava.
- Quem prepara vê os pedidos em qual tela, e com qual perfil de acesso?

## Armadilhas
1. O pedido é gravado em UTC, em coluna `timestamp` sem fuso: às 21h de Brasília, o banco já está no dia seguinte.
   Regra que depende do "dia" precisa converter para o horário local.
