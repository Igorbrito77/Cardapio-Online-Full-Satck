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
- Chamada à API sempre pela instância de `src/services/api.js`, o único lugar com o endereço dela.
- Tela com muita responsabilidade se divide em componentes: `PaginaInicial` hoje reúne busca, seleção, dois modais e estilos.
- Aparência e textos de interface: skill `visual`.

## Invariantes
1. Só componente de função, com hooks.
2. Toda tela que busca dados trata carregando, vazio, erro e sucesso.
3. Sucesso só aparece depois da resposta da API. Durante o envio, o botão fica desabilitado.
4. A regra de negócio é garantida na API. A tela pode antecipar o aviso, nunca ser a única barreira.
5. Cada informação tem um só estado; o que dá para calcular a partir dele é calculado, não guardado.
6. Navegação interna usa `Link` ou `useNavigate`, NUNCA `window.location.href`, que recarrega a aplicação inteira.
7. O que está no `localStorage` não prova quem é o usuário: qualquer pessoa edita. Nunca guarde senha nele.
8. Dado pessoal NUNCA vai para o endereço da página.

## Pendências conhecidas
Não são achado em diff que não toque nelas; ao tocar, corrija ou pergunte.
- 2: nenhuma tela mostra carregando, vazio ou erro ao buscar.
- 3: `confirmar_pedido`, em `PaginaInicial`, mostra sucesso sem esperar.
- 5: em `PaginaInicial`, a seleção fica em um estado por categoria e, de novo, em `itensSelecionadosIds`.
- 6: todas as telas navegam com `window.location.href`.
- 7: o login é só o `usuario_id` no `localStorage`.

## Decisões em aberto
- Trocar o Create React App, que foi descontinuado, pelo Vite?
- Ativar o Tailwind? Está instalado e configurado, mas as diretivas estão comentadas em `src/index.css`.

Enquanto não forem decididas, siga o que existe: Create React App e CSS por componente.

## Armadilhas
1. O TypeScript fica na versão 4 no `package.json`, mesmo sem código TypeScript: o `react-scripts` 5 não aceita outra, e
   com a 7 o ESLint quebra.
2. Dependência nova só chega ao container ao reconstruir (comando no `CLAUDE.md`). Inclua o `package-lock.json` no commit.
3. O valor do `localStorage` é texto: sair grava `'0'`, que é verdadeiro em JavaScript. Converta com `Number` antes de comparar.
4. Variável comum (`let`) no corpo do componente volta ao valor inicial a cada renderização. As `*_anterior_id` de
   `PaginaInicial` só funcionam porque são lidas no mesmo clique.
5. O Jest 27 do Create React App não encontra `react-router/dom`: teste que importa o React Router falha até isso ser resolvido.
6. Rodar `npm run build` sem `BUILD_PATH=/tmp/build` cria a pasta `build/` como root na sua máquina.
