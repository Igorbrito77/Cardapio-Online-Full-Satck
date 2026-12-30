---
name: frontend
description: >-
  Convenções do front em `front-end/` (React 19 em JavaScript, Create React App, React Router 7, axios). Use ao criar ou
  alterar tela, componente, rota, chamada à API ou teste em `front-end/`. NÃO use para regra de negócio do pedido
  (→ cardapio) nem para a API (→ backend).
---

# Frontend

## Organização
- Uma pasta por componente em `front-end/src/components/<Nome>/`, com `index.js` e `styles.css`. Rotas em `src/routes.js`.
- Chamada à API sempre pela instância de `src/services/api.js`, o único lugar com o endereço dela. Para buscar uma lista,
  `useBusca`; se ela pode crescer, `useListaPaginada` com o componente `Paginacao`; para o texto de um erro, `lerMensagem`.
- Quem está logado vem de `useSessao()`, em `src/sessao/`. Tela que exige login fica dentro de `RotaPrivada`,
  que confere a sessão a cada troca de tela e quando a janela volta ao foco. A que é só do administrador fica também em
  `RotaDeAdministrador`.
- Sessão vencida é tratada uma vez, em `api.js`, que leva ao login. A tela não precisa conferir 401.
- A mesma pessoa é reconhecida pelo `id` que a API devolve, nunca pelo nome, que se repete.
- Escolha do cardápio que sobrevive à sessão vencida: `lerEscolhaGuardada` e `anotarEscolha`, de `useSessao()`. Fica só na
  memória, e some ao sair, ao trocar de usuário ou ao recarregar a página. `ConfirmarPedido` a esvazia (`aoGravar`) assim
  que o `POST /pedido` é confirmado: sem isso, um 401 com a janela de sucesso aberta a devolveria marcada, e um novo
  "Finalizar" duplicaria o pedido.
- A página da lista fica no endereço (`?pagina=2`). Quem sai da lista para editar leva a página no `state` da navegação, para
  voltar a ela, como em `FormularioFuncionario`.
- Depois de gravar, `mudar`, de `useBusca`, aplica à lista o que a API devolveu.
- Se o pedido é de hoje, quem diz é a API (`pedido_de_hoje` na lista, ou `GET /pedido/hoje`). Um instante vira data na tela por `formatarDia`, de
  `src/services/data.js`, sempre em Brasília. A `data` do resumo já é um dia (`2026-12-31`): nela, só reordene o texto,
  porque `new Date` a lê como meia-noite em UTC, que aqui ainda é a véspera.
- Mensagem na tela: componente `Aviso`.
- Aparência e textos de interface: skill `visual`.

## Testes
O teste fica ao lado do componente. `simularApi`, em `src/testes/apiFalsa.js`, troca só a rede: o resto do `api.js` roda de
verdade. Lista em páginas é simulada com `paginado`. Procure os elementos pelo que a pessoa vê, como o texto e o papel, e
não pela classe CSS.

## Invariantes
1. Só componente de função, com hooks.
2. Toda tela que busca dados trata carregando, vazio, erro e sucesso.
3. Sucesso só aparece depois da resposta da API. Durante o envio, o botão fica desabilitado.
4. A regra de negócio é garantida na API. A tela pode antecipar o aviso, nunca ser a única barreira.
5. Cada informação tem um só estado; o que dá para calcular a partir dele é calculado, não guardado.
6. Navegação interna usa `Link` ou `useNavigate`, NUNCA `window.location.href`, que recarrega a aplicação inteira.
7. Quem é o usuário vem da API. NUNCA guarde a identidade ou a senha no `localStorage`: qualquer pessoa edita.
8. Dado pessoal NUNCA vai para o endereço da página.

## Decisões em aberto
- Trocar o Create React App, que foi descontinuado, pelo Vite?
- Ativar o Tailwind? Está instalado e configurado, mas as diretivas estão comentadas em `src/index.css`.

Enquanto não forem decididas, siga o que existe: Create React App e CSS por componente.

## Armadilhas
1. O TypeScript fica na versão 4 no `package.json`, mesmo sem código TypeScript: o `react-scripts` 5 não aceita outra, e
   com a 7 o ESLint quebra.
2. Dependência nova só chega ao container ao reconstruir (comando no `CLAUDE.md`). Inclua o `package-lock.json` no commit.
3. O Jest 27 do Create React App não lê o campo `exports` dos pacotes. Se um teste não encontrar um módulo que a tela
   encontra, aponte o arquivo em `moduleNameMapper`, no `package.json`, como foi feito com o `react-router/dom`.
4. Rodar `npm run build` sem `BUILD_PATH=/tmp/build` cria a pasta `build/` como root na sua máquina.
5. O `webpack` está fixo na 5.111.1 pelo `overrides` do `package.json`: com a 5.114.5, o servidor de desenvolvimento trava
   em "Compiling..." quando vários arquivos mudam juntos, até reiniciar. Antes de tirar o `overrides`, repita esse teste.
6. Abrir o endereço num teste confere a sessão na carga e esconde falha na troca de tela. Teste de sessão vencida navega
   por clique, como o CA09 do "Novo Pedido" em `App.test.js`.
7. Link para página estática de `public/` recarrega a aplicação e perde o que só está na memória, como a escolha do
   cardápio. Abra em outra aba (`target="_blank" rel="noopener noreferrer"`), como em `PaginaInicial`.
8. Botão que fica desabilitado no envio perde o foco no navegador, mas não no Jest. Se ele continua na tela depois, use
   `useFocoDeVolta`, de `src/services/`.
