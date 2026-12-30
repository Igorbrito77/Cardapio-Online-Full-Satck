---
name: cardapio
description: >-
  Regras de negócio do Cardápio Diário: usuário, alimento, categoria e pedido. Use ao escrever spec ou plano, e ao
  implementar ou revisar qualquer regra desses temas. NÃO use para convenção de código (→ backend, frontend).
---

# Cardápio Diário

Estado: login com sessão, montagem do pedido, histórico, cadastro de funcionários, troca da própria senha e resumo do dia
existem. Cadastro de cardápio e de alimento, preço, alteração e cancelamento de pedido não existem.

## Conceitos
| Termo | O que é |
|---|---|
| Usuário | Quem faz pedidos. Entra com e-mail, que não se repete e ignora maiúsculas e espaços nas pontas, e senha |
| Perfil | Funcionário ou administrador. O administrador também pede, cadastra, edita e desativa funcionários e vê o resumo do dia. A conta dele não é editada nem desativada pela tela, mas a senha ele troca em "Trocar senha" |
| Conta desativada | Não entra, com a mesma resposta de senha errada, e perde as sessões. Os pedidos ficam, e o e-mail continua em uso |
| Sessão | O que mantém a pessoa logada. Dura até 8 horas. Acaba antes se ela sair, se a conta for desativada ou se a senha mudar; quando é ela quem troca, a sessão em uso continua |
| Alimento | Item que pode ser escolhido, com nome, foto e uma categoria |
| Categoria | Acompanhamento, Proteína, Bebida ou Sobremesa. O front separa os itens pelo nome exato, com acento |
| Pedido | Os alimentos, sem repetir, que um usuário escolheu em uma data. Cada usuário faz um por dia |
| Número do pedido | Sequencial e ano, como 007/2026. Vale para todos os usuários e recomeça a cada ano |
| Resumo do dia | Porções de cada item pedidas hoje e total de pedidos, sem dizer de quem |
| Dia e ano | Sempre os de Brasília |
| Pedidos de exemplo | Os 55 de 2025, dos cinco funcionários de exemplo. Vêm de migration, e não de uso real |

## Invariantes
1. Pedido tem pelo menos um alimento.
2. Pedido tem no máximo uma proteína, uma bebida e uma sobremesa. Acompanhamento não tem limite.
3. Pedido pertence a um usuário, e só ele vê os próprios pedidos.
4. Pedido só aparece como finalizado depois que a API confirma a gravação.

## Decisões tomadas
- O administrador redefine a senha de um funcionário e, com ela, poderia entrar como ele e ver os pedidos. Isso é aceito
  (30/12/2026): é a única saída para quem esquece a senha, e a pessoa percebe, porque a dela para de funcionar. A invariante 3
  continua valendo para todo o resto: nenhuma tela ou endpoint mostra ao administrador os pedidos de outra pessoa.

## Decisões em aberto
Não invente a resposta. Pergunte ao escrever a spec que tocar no tema.
- O cardápio muda a cada dia? Hoje a data aparece no título, mas os alimentos são sempre os mesmos.
- Há horário limite para pedir? Dá para alterar ou cancelar? Hoje, quem erra o pedido só pede de novo no dia seguinte.
- O pedido tem preço? A primeira versão da tela o mostrava, em código comentado.
- Quem entrega o prato precisa saber de quem ele é? O resumo do dia não diz, por causa da invariante 3.

## Armadilhas
1. O pedido é gravado em UTC, em coluna `timestamp` sem fuso: às 21h de Brasília, o banco já está no dia seguinte.
   Regra que depende do "dia" ou do ano usa `api/src/comum/dia.ts`. O banco antigo tem usuário com dois pedidos no mesmo dia.
2. A categoria é reconhecida pelo nome exato, na API (`ESCOLHA_UNICA`, em `pedido.service.ts`) e na tela (`CATEGORIAS`,
   em `PaginaInicial`). Renomear no banco desliga o limite e some com os itens da tela, sem erro: mude os três juntos.
