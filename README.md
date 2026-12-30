# Cardápio Online - Projeto Full Stack

## 🧾 Descrição do Projeto

Este é um projeto **Full Stack** desenvolvido para gerenciar pedidos de refeições em ambientes como **lanchonetes**, **refeitórios empresariais**, **escolares** ou **universitários**. A aplicação permite que usuários logados montem seus pratos personalizados, selecionem acompanhamentos e realizem seus pedidos de forma prática e intuitiva por meio de uma **interface web**.

Atualmente, é uma aplicação pequena, desenvolvida apenas para integrar front-end, back-end e banco de dados. No futuro, o sistema poderá receber novas funcionalidades e recursos mais complexos.

### Entrar
<img src="/front-end/public/prints_readme/tela1.png" alt="Tela de login, com o castor cozinheiro ao lado do formulário">

### Montar o pedido
<img src="/front-end/public/prints_readme/tela4.png" alt="Cardápio em cartões com foto, com cinco itens escolhidos e o resumo ao lado">
<img src="/front-end/public/prints_readme/tela5.png" alt="Janela que confirma os itens antes de enviar o pedido">

### Pedidos anteriores
<img src="/front-end/public/prints_readme/tela2.png" alt="Lista de pedidos com número, data e itens">

### No celular
<img src="/front-end/public/prints_readme/tela6.png" width="300" alt="Cardápio em duas colunas, com a barra do resumo embaixo"> <img src="/front-end/public/prints_readme/tela7.png" width="300" alt="Pedidos anteriores em cartões">

### API
<img src="/front-end/public/prints_readme/tela_api.png" alt="Swagger com os endpoints da API">

---

### 💻 Front-end

O front-end foi desenvolvido com **ReactJS**. A interface permite:

- Autenticação de usuários  
- Montagem do prato com seleção de itens  
- Visualização de pedidos anteriores  
- Integração completa com a API para envio e consulta de dados

---

### 🧠 Back-end

A API foi construída com **NodeJS** e **NestJS**. Ela é responsável por:

- Autenticar usuários  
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

### Usuários de exemplo

O banco já vem com cinco usuários, todos com a senha `123`:

`igor@gmail.com`, `joao@gmail.com`, `maria@gmail.com`, `melissa@gmail.com` e `caio@gmail.com`

### Criar um usuário

Ainda não há tela de cadastro, então o usuário é criado direto no banco. O sistema guarda o hash da senha, nunca a senha.

1. Gere o hash. O comando pede a senha e mostra uma linha que começa com `scrypt`:

   ```bash
   docker compose run --rm --no-deps api npm run --silent senha:hash
   ```

2. Abra o banco:

   ```bash
   docker compose exec db psql -U meuusuario -d banco_projeto_nest
   ```

3. Inclua o usuário, com o hash do passo 1 no lugar indicado:

   ```sql
   insert into usuario (nome, email, senha_hash) values ('Ana', 'ana@gmail.com', 'COLE_O_HASH_AQUI');
   ```

### Verificar o projeto

Confere tipos, lint, cores, build e testes, tudo em container. Os testes usam um banco próprio, sem tocar no seu:

```bash
./scripts/check.sh
```

### Seus dados

`docker compose stop` para tudo e mantém os pedidos. Já `docker compose down` remove o banco: na próxima vez, ele volta
aos dados iniciais.
