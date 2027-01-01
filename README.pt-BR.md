# Cardápio Online - Projeto Full Stack

[English](README.md) · **Português**

## 🧾 Descrição do Projeto

Este é um projeto **Full Stack** desenvolvido para gerenciar pedidos de refeições em ambientes como **lanchonetes**, **refeitórios empresariais**, **escolares** ou **universitários**. Os funcionários entram, montam o prato e fazem um pedido por dia. O **administrador** do refeitório cadastra os funcionários e vê quanto preparar de cada item. Tudo por meio de uma **interface web**.

Atualmente, é uma aplicação pequena, desenvolvida apenas para integrar front-end, back-end e banco de dados. No futuro, o sistema poderá receber novas funcionalidades e recursos mais complexos.

### Entrar
<img src="/front-end/public/prints_readme/tela_login.png" alt="Tela de login, com o castor cozinheiro ao lado do formulário">

### Montar o pedido
<img src="/front-end/public/prints_readme/tela4.png" alt="Cardápio em cartões com foto, com cinco itens escolhidos e o resumo ao lado">
<img src="/front-end/public/prints_readme/tela5.png" alt="Janela que confirma os itens antes de enviar o pedido">

### Pedidos anteriores
<img src="/front-end/public/prints_readme/tela2.png" alt="Página 2 de 3 da lista de pedidos, com número, data e itens de cada um">

### Área do administrador
<img src="/front-end/public/prints_readme/tela9.png" alt="Resumo do dia, com o total de pedidos e as porções de cada item por categoria">
<img src="/front-end/public/prints_readme/tela8.png" alt="Lista de funcionários, com as opções de editar e desativar cada conta">

### No celular
<img src="/front-end/public/prints_readme/tela_celular_cardapio.png" width="300" alt="Cardápio em duas colunas, com a barra do resumo embaixo"> <img src="/front-end/public/prints_readme/tela_celular_pedidos.png" width="300" alt="Pedidos anteriores em cartões">

### API
<img src="/front-end/public/prints_readme/tela_swagger.png" alt="Swagger com os endpoints da API">

---

### 🤖 Última atualização: estrutura do Claude

O projeto foi criado sem IA. Na última atualização, recebeu a estrutura do **Claude Code**, para ajudar a melhorá-lo mais
rapidamente, sem perder o padrão do código nem as regras de negócio:

- `CLAUDE.md`: visão geral do projeto, comandos e o passo a passo de cada mudança  
- `.claude/skills/`: regras de negócio e convenções da API, do front-end e do visual  
- `.claude/agents/`: agentes que revisam cada entrega e registram o que ela ensinou  
- `.claude/hooks/`: trava que mantém o `git push` manual  
- `specai/`: especificação e plano de cada funcionalidade

---

### 💻 Front-end

O front-end foi desenvolvido com **ReactJS**. A interface permite:

- Autenticação de usuários  
- Montagem do prato com seleção de itens  
- Visualização de pedidos anteriores, 10 por página  
- Troca da própria senha  
- Cadastro, edição e desativação de funcionários, pelo administrador  
- Resumo do dia, com as porções de cada item, para o administrador  
- Integração completa com a API para envio e consulta de dados

---

### 🧠 Back-end

A API foi construída com **NodeJS** e **NestJS**. Ela é responsável por:

- Autenticar usuários e conferir o perfil de cada um  
- Gerenciar os dados dos pedidos, pratos e categorias  
- Realizar consultas e persistência no banco de dados

---

### 🗄️ Banco de Dados

Os dados são armazenados em um banco **PostgreSQL**, estruturado com entidades como:

- Usuários  
- Pedidos
- Alimentos
- Categorias de alimentos

---

### 🐳 Containerização

Todo o projeto foi containerizado com **Docker**, incluindo um arquivo `docker-compose.yml` que:

- Sobe o banco de dados PostgreSQL com dados iniciais  
- Builda e executa a API NestJS  
- Builda e executa o front-end React  
- Faz a conexão entre os serviços automaticamente

## Passos para executar o projeto:

Com isso, a instalação é extremamente simples:

```bash
docker compose up
```

Em seguida, acesse:

| O quê | Endereço |
|---|---|
| Aplicação web | http://localhost:3000 |
| Swagger da API | http://localhost:3077/api |

### Acesso

O banco já vem com estas contas, todas com a senha `123`:

| Perfil | E-mail | O que faz |
|---|---|---|
| **Administrador** | `admin@gmail.com` | Cadastra funcionários, vê o resumo do dia e também faz pedidos |
| **Funcionário** | `igor@gmail.com` | Faz pedidos e vê os próprios |
| **Funcionário** | `joao@gmail.com` | Idem |
| **Funcionário** | `maria@gmail.com` | Idem |
| **Funcionário** | `melissa@gmail.com` | Idem |
| **Funcionário** | `caio@gmail.com` | Idem |

Cada conta faz **um pedido por dia**, no horário de Brasília. Para testar mais pedidos, entre com outra.

Os funcionários já vêm com pedidos de exemplo, de novembro e dezembro de 2025. Igor, Maria e João têm mais de 10, o que
mostra a lista em páginas.

### Cadastrar um funcionário

1. Entre como administrador e abra o menu com o seu nome, no canto de cima.
2. Em **Funcionários**, clique em **Novo funcionário** e preencha nome, e-mail e senha, com 8 caracteres ou mais.
3. Passe o e-mail e a senha para a pessoa. O sistema não envia e-mail, e a senha não pode ser vista depois.

Quem esquecer a senha pede uma nova ao administrador, em **Editar**. Quem sai da empresa pode ter a conta desativada, sem
perder o histórico.

<details>
<summary>Recuperar a senha do administrador</summary>

O administrador troca a própria senha pelo menu. Se ela for perdida, ninguém a redefine pela tela: gere o hash de uma nova, que começa com `scrypt`:

```bash
docker compose run --rm --no-deps api npm run --silent senha:hash
```

Depois, grave-o no banco, no lugar indicado:

```bash
docker compose exec db psql -U meuusuario -d banco_projeto_nest
```

```sql
update usuario set senha_hash = 'COLE_O_HASH_AQUI' where email = 'admin@gmail.com';
```

</details>

### Verificar o projeto

Confere tipos, lint, cores, build e testes, tudo em container. Os testes usam um banco próprio, sem tocar no seu:

```bash
./scripts/check.sh
```

### Seus dados

`docker compose stop` para tudo e mantém os pedidos. Já `docker compose down` remove o banco: na próxima vez, ele volta
aos dados iniciais.
