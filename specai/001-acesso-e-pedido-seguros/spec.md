# Spec 001: Acesso e pedido seguros

Status: aprovada

## Motivação
Hoje o sistema não protege quem o usa nem garante o pedido. Comportamentos vistos na aplicação em execução ou no código:
- enviar só o e-mail, sem a senha, basta para entrar;
- qualquer pessoa, sem login, lê as senhas de todos (`GET /user`) e os pedidos de qualquer um (`GET /pedido/:user_id`);
- as senhas ficam em texto puro no banco e aparecem no log da API a cada login;
- a tela mostra "Pedido Finalizado!" mesmo quando a gravação falha;
- a API aceita pedido vazio ou com duas proteínas, porque só a tela confere.

Esta spec corrige isso e deixa os testes funcionando, para o redesign partir de uma base confiável.

## Fora do escopo
- Redesign. As telas só mudam no necessário para as regras abaixo, com a aparência atual.
- Cadastro de usuário, troca e recuperação de senha. Entram em spec própria.
- Perfis de acesso, como cozinha ou administrador.
- Um pedido por dia, horário limite, preço, alteração e cancelamento de pedido.
- Troca do Create React App e uso do Tailwind.
- Exigir login na API para consultar o cardápio: ele não tem dado privado. A tela continua exigindo.

## Regras de negócio

### Entrar
- **RN01 - QUANDO** a pessoa informa e-mail e senha corretos **ENTÃO** o sistema abre uma sessão e mostra os pedidos dela.
- **RN02 - SE** faltar o e-mail ou a senha, ou um deles estiver vazio **ENTÃO** o acesso é recusado, na tela e na API.
- **RN03 - SE** o e-mail não existir ou a senha estiver errada **ENTÃO** a resposta é a mesma nos dois casos: "E-mail ou senha inválidos."
- **RN04 - QUANDO** o sistema compara e-mails **ENTÃO** ignora maiúsculas, minúsculas e espaços nas pontas. Dois usuários NUNCA têm o mesmo e-mail. A senha é comparada exatamente como foi digitada. (P3)

### Sessão
- **RN05 - SE** não houver sessão válida **ENTÃO** a API recusa criar e consultar pedidos.
- **RN06 - SE** não houver sessão válida **ENTÃO** as telas de cardápio e de pedidos levam ao login, com um aviso.
- **RN07 - QUANDO** a pessoa sai **ENTÃO** a sessão deixa de valer também na API, e não só no navegador.
- **RN08 - QUANDO** passam 8 horas do login **ENTÃO** a sessão vence e é preciso entrar de novo. (P1)
- **RN09 -** Quem é o usuário vem **SEMPRE** da sessão. Alterar dados guardados no navegador **NUNCA** dá acesso à conta de outra pessoa.

### Senhas e dados de usuário
- **RN10 -** A senha **NUNCA** é guardada de forma que possa ser lida, nem aparece em resposta ou log.
- **RN11 - QUANDO** a mudança for aplicada **ENTÃO** os usuários que já existem continuam entrando com a mesma senha.
- **RN12 -** A API **NUNCA** lista usuários, nem deixa criar ou alterar um sem controle de acesso. Os três endpoints que fazem isso hoje são retirados. (P2)

### Fazer e ver pedidos
- **RN13 - QUANDO** a pessoa faz ou consulta pedidos **ENTÃO** o sistema usa o usuário da sessão, e ela só vê os próprios.
- **RN14 - SE** o pedido não tiver alimento, tiver mais de uma proteína, bebida ou sobremesa, repetir um alimento ou incluir um que não existe **ENTÃO** a API recusa, diz o motivo e nada é gravado. (P5)
- **RN15 - SE** a gravação falhar no meio **ENTÃO** nada fica gravado: nunca existe pedido sem os seus itens.
- **RN16 - ENQUANTO** o pedido é enviado **ENTÃO** o botão fica desabilitado e mostra "Enviando...". "Pedido finalizado" só aparece depois da confirmação da API.
- **RN17 - SE** a API recusar ou falhar **ENTÃO** a tela mostra o motivo e mantém o que foi escolhido, para tentar de novo.
- **RN18 - SE** a API não responder **ENTÃO** a tela avisa que não dá para saber se o pedido foi gravado e orienta a conferir em "Pedidos anteriores" antes de repetir.
- **RN19 - QUANDO** a mudança for aplicada **ENTÃO** os pedidos já feitos continuam no histórico, com o mesmo número e os mesmos itens.

### Avisos
- **RN20 - QUANDO** uma regra desta spec gera um aviso **ENTÃO** ele aparece na própria tela, e não em janela do navegador (`alert`).

## Base técnica
- **BT01:** `./scripts/check.sh` passa por inteiro, e a seção "Linha de base" sai do `CLAUDE.md`.
- **BT02:** os testes gerados automaticamente dão lugar a testes das regras acima. Nenhum é apagado sem substituto, exceto o que testa arquivos que não existem mais.
- **BT03:** os testes que gravam dados usam um banco próprio, NUNCA o de desenvolvimento, e entram no `check.sh`.
- **BT04:** `npm ci` funciona na API, com o `package-lock.json` completo.

## Critérios de aceite

### Entrar
- **CA01 (RN01): acesso correto**
  - **Dado** o usuário de exemplo Igor
  - **Quando** ele entra com e-mail e senha corretos
  - **Então** vê a tela de pedidos, com o nome dele no cabeçalho
- **CA02 (RN02): login sem senha pela API**
  - **Dado** um pedido de login só com o e-mail de um usuário existente
  - **Quando** a API o recebe
  - **Então** responde com erro 400 e nenhuma sessão é aberta
- **CA03 (RN03): mesma resposta para e-mail e senha errados**
  - **Dado** um login com e-mail inexistente e outro com a senha errada
  - **Quando** a API recebe os dois
  - **Então** ambos têm o mesmo status, 401, e a mesma mensagem
- **CA04 (RN04): e-mail escrito de outro jeito**
  - **Dado** o usuário `igor@gmail.com`
  - **Quando** ele entra com " Igor@Gmail.com " e a senha correta
  - **Então** o acesso é aceito
- **CA05 (RN04): e-mail repetido**
  - **Dado** o usuário `igor@gmail.com`
  - **Quando** se tenta gravar no banco outro usuário com `IGOR@gmail.com`
  - **Então** o banco recusa

### Sessão
- **CA06 (RN05): API sem sessão**
  - **Dado** que não há sessão
  - **Quando** a API recebe a criação ou a consulta de pedidos
  - **Então** responde 401 e não devolve nem grava nada
- **CA07 (RN06): tela sem sessão**
  - **Dado** que não há sessão
  - **Quando** a pessoa abre direto o endereço do cardápio ou dos pedidos
  - **Então** cai no login, com o aviso de que precisa entrar
- **CA08 (RN07): sessão encerrada não volta a valer**
  - **Dado** uma sessão aberta, com a credencial copiada
  - **Quando** a pessoa sai e a credencial copiada é usada na API
  - **Então** a API responde 401
- **CA09 (RN08): sessão vencida**
  - **Dado** uma sessão aberta há mais de 8 horas
  - **Quando** a pessoa tenta ver os pedidos
  - **Então** a API responde 401, e a tela leva ao login com o aviso de que a sessão venceu
- **CA10 (RN09, RN13): troca de identidade**
  - **Dado** Igor logado
  - **Quando** ele troca o id guardado no navegador pelo de João, ou envia o id de João em um pedido
  - **Então** continua vendo só os próprios pedidos, e nada é gravado em nome de João

### Senhas e dados de usuário
- **CA11 (RN10): senha protegida**
  - **Dado** os usuários de exemplo
  - **Quando** se consulta a tabela de usuários e o log da API depois de um login
  - **Então** a senha digitada não aparece em nenhum dos dois
- **CA12 (RN11, RN19): dados que já existiam**
  - **Dado** um banco com usuários e pedidos de antes da mudança
  - **Quando** a mudança é aplicada
  - **Então** os usuários entram com a senha de sempre, e o histórico mostra os mesmos pedidos
- **CA13 (RN12): endpoints retirados**
  - **Dado** a API em execução
  - **Quando** ela recebe `GET /user`, `POST /user` ou `PUT /user/1`
  - **Então** responde 404

### Fazer e ver pedidos
- **CA14 (RN14): pedido inválido pela API**
  - **Dado** uma sessão aberta
  - **Quando** a API recebe, um de cada vez, um pedido vazio, com duas proteínas, com duas bebidas, com duas sobremesas, com alimento repetido e com alimento inexistente
  - **Então** recusa todos com 400, diz o motivo e a quantidade de pedidos no banco não muda
- **CA15 (RN14): vários acompanhamentos**
  - **Dado** uma sessão aberta
  - **Quando** a API recebe um pedido com os quatro acompanhamentos e uma proteína
  - **Então** o pedido é gravado com os cinco itens
- **CA16 (RN15): falha no meio da gravação**
  - **Dado** uma falha provocada ao gravar os itens
  - **Quando** a API processa o pedido
  - **Então** responde com erro, e não sobra pedido sem itens
- **CA17 (RN16): clique repetido**
  - **Dado** o resumo do pedido aberto e uma resposta demorada
  - **Quando** a pessoa clica duas vezes em "Confirmar"
  - **Então** só um pedido é enviado, e "Pedido finalizado" aparece apenas depois da resposta
- **CA18 (RN17, RN20): recusa mostrada na tela**
  - **Dado** o resumo do pedido aberto
  - **Quando** a API responde com erro
  - **Então** o motivo aparece na tela, sem `alert`, "Pedido finalizado" não aparece e a escolha continua marcada
- **CA19 (RN18): sem resposta**
  - **Dado** o resumo do pedido aberto
  - **Quando** a conexão cai durante o envio
  - **Então** a tela orienta a conferir em "Pedidos anteriores" antes de tentar de novo

### Base técnica
- **CA20 (BT01, BT02, BT03, BT04): verificação verde**
  - **Dado** o projeto recém-clonado
  - **Quando** se roda `npm ci` na API e depois `./scripts/check.sh`
  - **Então** tudo passa, e os dados do banco de desenvolvimento continuam iguais

## Decisões confirmadas
Nenhuma pergunta em aberto. As cinco recomendações foram aceitas pelo dono do projeto em 29/12/2026.

- [x] **P1 - Quanto tempo dura a sessão? (RN08)** 8 horas: cobre um turno e limita o risco em computador compartilhado, comum em refeitório. O custo é entrar de novo todo dia.
- [x] **P2 - Retirar os três endpoints de usuário? (RN12)** Sim. Nenhuma tela os usa, e o de criar não prevê senha. Eles voltam, com controle de acesso, na spec de cadastro. Até lá, usuário novo só por SQL.
- [x] **P3 - `Igor@gmail.com` e `igor@gmail.com` são a mesma conta? (RN04)** Sim. Antes, o banco aceitava e-mail repetido, e o login não teria como saber quem entrou.
- [x] **P4 - Limitar tentativas de login nesta spec?** Não, enquanto o sistema roda só na máquina local. Vira obrigatório antes de publicar.
- [x] **P5 - Pode repetir um acompanhamento, como arroz duas vezes? (RN14)** Não. A tela já não permite, e quantidade seria uma funcionalidade própria.
