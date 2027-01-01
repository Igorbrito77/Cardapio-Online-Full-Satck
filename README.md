# Cardápio Online - Full Stack Project

**English** · [Português](README.pt-BR.md)

## 🧾 About the project

*Cardápio* is Portuguese for "menu". This is a **full stack** project for managing meal orders in places such as **snack bars** and **company**, **school** or **university cafeterias**. Employees log in, build their plate and place one order a day. The cafeteria **administrator** registers employees and sees how much of each item to prepare. Everything happens in a **web interface**, which is in Portuguese.

For now, it is a small application, built to connect a front end, a back end and a database. New features and more complex functionality may be added in the future.

### Logging in
<img src="/front-end/public/prints_readme/tela_login.png" alt="Login screen, with the beaver chef next to the form">

### Building an order
<img src="/front-end/public/prints_readme/tela4.png" alt="Menu shown as photo cards, with five items selected and the order summary on the side">
<img src="/front-end/public/prints_readme/tela5.png" alt="Dialog that confirms the items before the order is sent">

### Previous orders
<img src="/front-end/public/prints_readme/tela2.png" alt="Page 2 of 3 of the order list, with the number, date and items of each order">

### Administrator area
<img src="/front-end/public/prints_readme/tela9.png" alt="Daily summary, with the total number of orders and the portions of each item by category">
<img src="/front-end/public/prints_readme/tela8.png" alt="Employee list, with options to edit and deactivate each account">

### On mobile
<img src="/front-end/public/prints_readme/tela_celular_cardapio.png" width="300" alt="Menu in two columns, with the summary bar at the bottom"> <img src="/front-end/public/prints_readme/tela_celular_pedidos.png" width="300" alt="Previous orders shown as cards">

### API
<img src="/front-end/public/prints_readme/tela_swagger.png" alt="Swagger page with the API endpoints">

---

### 🤖 Latest update: Claude setup

The project was created without AI. In the latest update, it got a **Claude Code** setup, to help improve it faster
without losing the code style or the business rules:

- `CLAUDE.md`: project overview, commands and the steps every change follows  
- `.claude/skills/`: business rules and conventions for the API, the front end and the visual design  
- `.claude/agents/`: agents that review each delivery and record what was learned from it  
- `.claude/hooks/`: a guard that keeps `git push` manual  
- `specai/`: the spec and plan for each feature

These files are written in Portuguese.

---

### 💻 Front end

The front end was built with **ReactJS**. The interface offers:

- User authentication  
- Building a plate by selecting items  
- Previous orders, 10 per page  
- Changing your own password  
- Registering, editing and deactivating employees, for the administrator  
- A daily summary with the portions of each item, for the administrator  
- Full integration with the API to send and retrieve data

---

### 🧠 Back end

The API was built with **NodeJS** and **NestJS**. It is responsible for:

- Authenticating users and checking each one's role  
- Managing data for orders, dishes and categories  
- Querying and saving data in the database

---

### 🗄️ Database

Data is stored in a **PostgreSQL** database, with entities such as:

- Users  
- Orders
- Food items
- Food categories

---

### 🐳 Containers

The whole project runs in **Docker** containers, with a `docker-compose.yml` file that:

- Starts the PostgreSQL database with initial data  
- Builds and runs the NestJS API  
- Builds and runs the React front end  
- Connects the services automatically

## Running the project

With Docker installed, one command is enough:

```bash
docker compose up
```

Then open:

| What | Address |
|---|---|
| Web application | http://localhost:3000 |
| API Swagger | http://localhost:3077/api |

### Access

The database comes with these accounts, all with the password `123`:

| Role | Email | What they can do |
|---|---|---|
| **Administrator** | `admin@gmail.com` | Registers employees, sees the daily summary and also places orders |
| **Employee** | `igor@gmail.com` | Places orders and sees their own |
| **Employee** | `joao@gmail.com` | Same |
| **Employee** | `maria@gmail.com` | Same |
| **Employee** | `melissa@gmail.com` | Same |
| **Employee** | `caio@gmail.com` | Same |

Each account can place **one order a day**, based on Brasília time. To test more orders, log in with another account.

The employees already have sample orders from November and December 2025. Igor, Maria and João have more than 10 each, so
you can see the list split into pages.

### Registering an employee

1. Log in as the administrator and open the menu with your name, in the top corner.
2. Under **Funcionários** (Employees), click **Novo funcionário** (New employee) and fill in the name, email and a
   password with at least 8 characters.
3. Give the email and password to the employee. The system does not send emails, and the password cannot be viewed later.

Anyone who forgets their password can ask the administrator for a new one, set under **Editar** (Edit). When someone
leaves the company, their account can be deactivated without losing its history.

<details>
<summary>Recovering the administrator's password</summary>

The administrator changes their own password from the menu. If it is lost, nobody can reset it from the interface. Generate the hash of a new one, which starts with `scrypt`:

```bash
docker compose run --rm --no-deps api npm run --silent senha:hash
```

Then open the database:

```bash
docker compose exec db psql -U meuusuario -d banco_projeto_nest
```

And save the hash in the place shown:

```sql
update usuario set senha_hash = 'PASTE_THE_HASH_HERE' where email = 'admin@gmail.com';
```

</details>

### Checking the project

This checks types, lint, colors, build and tests, all in containers. The tests use their own database and never touch yours:

```bash
./scripts/check.sh
```

### Your data

`docker compose stop` stops everything and keeps the orders. `docker compose down` removes the database: next time, it
goes back to the initial data.
