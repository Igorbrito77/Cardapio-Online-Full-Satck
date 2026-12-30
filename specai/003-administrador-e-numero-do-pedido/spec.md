# Spec 003: Administrador, cadastro de funcionários e número do pedido

Status: aprovada

Aprovada em 30/12/2026, com dois acréscimos: a foto escolhida para o Guaracamp e as quatro sugestões, que viraram as RN21 a
RN32. As decisões P6 a P9 surgiram ao detalhar as sugestões e foram confirmadas junto com o plano. Depois da revisão, o dono do
projeto pediu também as listas em páginas e os pedidos antigos de exemplo: RN33 a RN38.

## Motivação
O sistema é pensado para o refeitório de uma empresa: um administrador cuida das contas, e os funcionários entram para
montar o prato. Hoje falta parte disso:
- todos os usuários são iguais, sem diferença entre funcionário e administrador;
- conta nova só é criada por SQL, e quem não tem conta não encontra na tela de login o que fazer;
- o pedido aparece como "Pedido nº 6", um número corrido que não diz de que ano é;
- o Guaracamp é o único dos 16 itens sem foto;
- ninguém além do próprio funcionário vê o que foi pedido, então a cozinha não sabe quanto preparar;
- nada impede dois pedidos no mesmo dia, nem que alguém que saiu da empresa continue entrando.

## Fora do escopo
- Cadastro de cardápios e de alimentos pelo administrador. O cardápio continua fixo.
- Cadastro feito pela própria pessoa, e pedido de cadastro enviado pelo sistema.
- Envio do login ao funcionário. O administrador o entrega pessoalmente ou por e-mail, fora do sistema.
- Excluir conta, recuperar senha esquecida sem o administrador e obrigar a troca da senha no primeiro acesso.
- Alterar ou cancelar pedido, e horário limite para pedir.
- Resumo de outros dias, por período ou para impressão.
- Criar ou editar administrador pela tela, e mudar o perfil de uma conta.
- Ver, pela conta de administrador, os pedidos de outras pessoas.
- Busca nas listas, e escolher quantos itens cabem em cada página.
- Páginas no cardápio, em que a pessoa escolhe por categoria e precisa ver tudo, e no resumo do dia, que tem no máximo uma
  linha por alimento.

## Regras de negócio

### Perfis
- **RN01 -** Todo usuário tem um perfil: funcionário ou administrador. As contas que já existem viram funcionário.
- **RN02 -** O sistema já vem com um administrador de exemplo. (P1)
- **RN03 -** O administrador também monta pedidos e vê os próprios, como qualquer funcionário. (P2)
- **RN04 -** O perfil de administrador **NUNCA** dá acesso aos pedidos de outra pessoa.
- **RN05 - SE** quem está logado não é administrador **ENTÃO** a API recusa listar, criar, editar, desativar e reativar
  contas e ver o resumo do dia, e as telas de administrador levam aos pedidos.

### Entrar sem ter cadastro
- **RN06 -** A tela de login mostra sempre a opção "Não tenho cadastro". Ela não depende de o login falhar, porque a
  resposta a um e-mail inexistente continua igual à de senha errada (RN03 da spec 001).
- **RN07 - QUANDO** a pessoa clica em "Não tenho cadastro" **ENTÃO** abre uma janela que orienta a pedir o cadastro ao
  administrador do refeitório. A janela só informa: não tem formulário nem envia nada.

### Cadastrar e editar funcionários
- **RN08 - ENQUANTO** o administrador está logado **ENTÃO** o menu do cabeçalho mostra as opções "Funcionários" e
  "Resumo do dia". Para funcionário, elas não aparecem.
- **RN09 -** A tela "Funcionários" lista nome, e-mail e situação de cada conta de funcionário, em ordem alfabética, com as
  opções de cadastrar uma nova e de editar, desativar ou reativar cada uma.
- **RN10 - QUANDO** o administrador cadastra nome, e-mail e senha válidos **ENTÃO** a conta é criada com perfil de
  funcionário e já serve para entrar.
- **RN11 - QUANDO** o administrador edita uma conta **ENTÃO** pode mudar nome, e-mail e senha. Senha em branco mantém a
  atual. (P3)
- **RN12 - QUANDO** a senha de uma conta é trocada **ENTÃO** as sessões abertas dela deixam de valer. (P3)
- **RN13 - SE** faltar nome ou e-mail, faltar a senha no cadastro, o e-mail for inválido ou a senha for curta demais
  **ENTÃO** nada é gravado, e a tela diz o que corrigir, sem apagar o que foi digitado. (P4)
- **RN14 - SE** o e-mail já é de outra conta, ignorando maiúsculas e espaços nas pontas **ENTÃO** nada é gravado, e a tela
  avisa que ele já está em uso.
- **RN15 -** O administrador consegue ver a senha enquanto a digita, porque é ele quem vai entregá-la. Depois de salva,
  ninguém mais a vê: ela não volta em resposta, tela ou log.

### Desativar conta
- **RN24 -** O administrador desativa e reativa a conta de um funcionário. Como dá para desfazer, a tela não pede
  confirmação.
- **RN25 - ENQUANTO** a conta está desativada **ENTÃO** a pessoa não entra, e a resposta é a mesma de senha errada. As
  sessões que ela tinha abertas deixam de valer na hora. Os pedidos dela são mantidos, e o e-mail continua em uso.
- **RN26 - QUANDO** a conta é reativada **ENTÃO** a pessoa volta a entrar com a mesma senha e vê o histórico de antes.

### Trocar a própria senha
- **RN27 -** Quem está logado, funcionário ou administrador, troca a própria senha pelo menu do cabeçalho, informando a
  atual e a nova. A nova segue o tamanho mínimo da P4 e pode ser vista enquanto é digitada.
- **RN28 - SE** a senha atual estiver errada **ENTÃO** nada muda, a tela avisa e a pessoa continua logada.
- **RN29 - QUANDO** a troca é feita **ENTÃO** as outras sessões da pessoa deixam de valer, e a que ela está usando continua.

### Número do pedido
- **RN16 -** O pedido é identificado por sequencial e ano, com pelo menos três dígitos no sequencial: "001/2026". Depois de
  "999/2026" vem "1000/2026". O id interno nunca aparece na tela.
- **RN17 -** O sequencial é único dentro do ano, vale para todos os usuários e recomeça em 001 a cada ano. Dois pedidos
  **NUNCA** têm o mesmo número, mesmo feitos ao mesmo tempo.
- **RN18 -** O ano é o da data do pedido no horário de Brasília, e não em UTC.
- **RN19 - QUANDO** a mudança for aplicada **ENTÃO** os pedidos já feitos continuam no histórico e são renumerados por
  ordem de data dentro do ano.

### Um pedido por dia
- **RN30 -** Cada usuário, inclusive o administrador, faz no máximo um pedido por dia, no horário de Brasília. A API garante
  o limite, mesmo com dois envios ao mesmo tempo. (P6)
- **RN31 - SE** a pessoa já pediu hoje **ENTÃO** as telas de pedidos e do cardápio dizem isso, com o número do pedido, no
  lugar de deixar montar outro. (P6)
- **RN32 -** A regra vale para pedidos novos. Os que já existem são mantidos, mesmo que haja dois no mesmo dia.

### Resumo do dia
- **RN21 -** A tela "Resumo do dia" mostra ao administrador quantas porções de cada item foram pedidas hoje, separadas por
  categoria, e o total de pedidos. Item que ninguém pediu não aparece. (P7)
- **RN22 -** O resumo **NUNCA** diz quem pediu, nem na tela nem na resposta da API. (P7)
- **RN23 -** "Hoje" segue o horário de Brasília. Sem pedidos, a tela diz isso. Um botão busca os números de novo.

### Listas em páginas
- **RN33 -** "Pedidos anteriores" e "Funcionários" mostram até 10 itens por página, na mesma ordem de antes. Havendo mais de
  uma página, aparecem abaixo da lista "Anterior", "Página 2 de 3", o total de itens e "Próxima". Com uma só, nada disso
  aparece.
- **RN34 -** A API **NUNCA** devolve mais de uma página por consulta nessas duas listas, e quem chama não escolhe o tamanho
  dela. Página que não é um número inteiro a partir de 1 é recusada. Maior que a última, vem a última.
- **RN35 -** A página fica no endereço: recarregar, usar o voltar do navegador ou editar um funcionário e voltar mantém a
  pessoa onde estava. Se o endereço trouxer uma página inválida, abre a primeira.
- **RN36 - QUANDO** a pessoa muda de página **ENTÃO** a tela volta ao começo da lista, inclusive para quem usa teclado ou
  leitor de tela. Enquanto a próxima não chega, os itens atuais continuam à vista. **SE** ela não puder ser carregada
  **ENTÃO** a tela avisa e tenta de novo a mesma página.
- **RN37 -** O aviso de que a pessoa já pediu hoje (RN31) aparece em qualquer página, e o cardápio sabe disso sem carregar o
  histórico.
- **RN38 -** Os cinco funcionários de exemplo já vêm com pedidos antigos, de novembro e dezembro de 2025, e três deles com mais
  de 10. Eles seguem as mesmas regras dos outros: um por dia, com número próprio de 2025. Nenhum pedido, número ou conta que
  já existia muda.

### Foto do Guaracamp
- **RN20 -** O Guaracamp mostra a foto `guaracamp.jpeg`, escolhida pelo dono do projeto e guardada junto das outras. (P5)

## Base técnica
- **BT01:** o pedido guarda o sequencial e o ano em colunas próprias, e o banco garante que o par não se repete.
- **BT02:** toda mudança no banco é feita por migration e funciona no banco atual e em um recém-criado.
- **BT03:** o `README.md` ganha uma tabela de acesso no estilo da seção "Acesso" do README do `lab-claude`, com perfil,
  e-mail e senha do administrador e dos funcionários de exemplo. O passo a passo de criar usuário por SQL dá lugar ao
  cadastro pela tela.
- **BT04:** as imagens do `README.md` que mudarem são refeitas, e entram as de funcionários e do resumo do dia.
- **BT05:** as skills são atualizadas: `cardapio` (perfis, contas, número, um pedido por dia e resumo), `visual` (foto do
  Guaracamp) e, no que mudar, `backend` e `frontend`.
- **BT06:** a foto do Guaracamp segue o padrão das outras: `guaracamp.jpg`, em 4:3 e com até 80 KB. A página de créditos diz
  que ela não vem do Wikimedia Commons nem tem licença livre confirmada.

## O que muda em specs anteriores
- **Spec 001, RN12:** previa a volta dos endpoints de usuário com controle de acesso. É o que a RN05 define.
- **Spec 001, RN19:** os pedidos antigos continuam no histórico, mas mudam de número (RN19 desta spec).
- **Spec 002, RN08 e CA07:** "Não tenho cadastro" tinha saído do login por não levar a lugar nenhum. Volta com função.
- **Spec 002, CA15:** "Pedido nº 12 finalizado" passa a ser "Pedido nº 012/2026 finalizado".
- **Spec 001, fora do escopo:** troca de senha, perfis de acesso e um pedido por dia passam a existir.
- **Spec 002, BT05:** a foto do Guaracamp é exceção à regra de licença livre, conforme a P5.

## Critérios de aceite

### Perfis
- **CA01 (RN01, RN02): contas depois da mudança**
  - **Dado** o banco com os cinco usuários de exemplo
  - **Quando** a mudança é aplicada
  - **Então** os cinco entram com a senha de sempre, como funcionários, e o administrador de exemplo também entra
- **CA02 (RN05): funcionário tenta usar a API de contas**
  - **Dado** João, funcionário, logado
  - **Quando** ele chama a API para listar, criar, editar, desativar e reativar contas, e para ver o resumo do dia
  - **Então** recebe 403 em todas, nenhum dado de usuário é devolvido e nada é gravado
- **CA03 (RN05): API de contas sem sessão**
  - **Dado** que não há sessão
  - **Quando** a API recebe as mesmas chamadas
  - **Então** responde 401
- **CA04 (RN05, RN08): funcionário não chega às telas de administrador**
  - **Dado** João logado
  - **Quando** ele abre o menu do cabeçalho e depois digita os endereços de "Funcionários" e "Resumo do dia"
  - **Então** não vê as opções no menu e é levado aos pedidos
- **CA05 (RN03, RN04): pedidos do administrador**
  - **Dado** o administrador logado e pedidos feitos por Igor
  - **Quando** ele faz um pedido e abre "Pedidos anteriores"
  - **Então** vê só o próprio pedido

### Entrar sem ter cadastro
- **CA06 (RN06, RN07): janela de orientação**
  - **Dado** a tela de login recém-aberta, em 375 x 667 px
  - **Quando** a pessoa clica em "Não tenho cadastro"
  - **Então** a janela diz para pedir o cadastro ao administrador do refeitório, fecha pelo botão e por Esc, e devolve o
    foco à opção
  - **E** antes do clique, o botão "Entrar" aparecia sem rolar a tela
- **CA07 (RN06): login que falha não revela quem tem conta**
  - **Dado** um login com e-mail inexistente e outro com a senha errada
  - **Quando** a tela mostra o resultado
  - **Então** a mensagem e as opções são as mesmas nos dois casos

### Cadastrar e editar funcionários
- **CA08 (RN08, RN09, RN10): cadastro**
  - **Dado** o administrador na tela "Funcionários"
  - **Quando** ele cadastra Ana, com `ana@gmail.com` e uma senha válida
  - **Então** Ana aparece na lista, entra com esses dados, cai em "Pedidos anteriores" e não vê "Funcionários" no menu
- **CA09 (RN10): perfil não vem de fora**
  - **Dado** o administrador logado
  - **Quando** a API recebe um cadastro que tenta definir o perfil como administrador
  - **Então** nenhuma conta de administrador é criada
- **CA10 (RN11): edição sem trocar a senha**
  - **Dado** a conta de Maria
  - **Quando** o administrador muda o nome e o e-mail e deixa a senha em branco
  - **Então** Maria entra com o e-mail novo e a senha de antes, e o e-mail antigo não entra mais
- **CA11 (RN11, RN12): troca de senha**
  - **Dado** Maria logada em outro navegador
  - **Quando** o administrador define uma senha nova para ela
  - **Então** a sessão aberta deixa de valer, a senha antiga é recusada e a nova é aceita
- **CA12 (RN13): dados inválidos**
  - **Dado** o formulário de cadastro
  - **Quando** ele é enviado, um caso por vez, sem nome, sem e-mail, com e-mail inválido, sem senha e com senha curta
  - **Então** a tela diz o que corrigir e mantém o que foi digitado, a API recusa com 400 e nada é gravado
- **CA13 (RN14): e-mail repetido**
  - **Dado** a conta `igor@gmail.com`
  - **Quando** o administrador cadastra " IGOR@gmail.com ", ou edita Maria para usar esse e-mail
  - **Então** a tela avisa que o e-mail já está em uso, e nada muda no banco
- **CA14 (RN15): senha protegida**
  - **Dado** um cadastro e uma troca de senha recém-feitos
  - **Quando** se consultam as respostas da API, o log e a tabela de usuários
  - **Então** a senha digitada não aparece em nenhum deles

### Desativar conta
- **CA23 (RN24, RN25): conta desativada**
  - **Dado** Caio logado, com um pedido feito hoje
  - **Quando** o administrador desativa a conta dele
  - **Então** a sessão aberta deixa de valer, o login com a senha certa recebe a mesma resposta de senha errada, o pedido
    continua contado no resumo do dia, e um cadastro novo com o e-mail dele é recusado
- **CA24 (RN24, RN26): conta reativada**
  - **Dado** a conta de Caio desativada
  - **Quando** o administrador a reativa
  - **Então** ele entra com a mesma senha e vê os pedidos de antes
- **CA25 (RN24): conta de administrador fica de fora**
  - **Dado** o administrador logado
  - **Quando** a API recebe a edição ou a desativação de uma conta de administrador, ou de uma que não existe
  - **Então** responde 404 nos dois casos, e nada muda

### Trocar a própria senha
- **CA26 (RN27, RN29): troca feita**
  - **Dado** Melissa logada no celular e no computador
  - **Quando** ela troca a senha pelo computador
  - **Então** continua logada nele, a sessão do celular deixa de valer, e só a senha nova entra
- **CA27 (RN27, RN28): troca recusada**
  - **Dado** Melissa na tela de trocar a senha
  - **Quando** ela erra a senha atual, ou escolhe uma nova curta demais
  - **Então** a tela diz o motivo, ela continua logada, e a senha antiga continua valendo

### Número do pedido
- **CA15 (RN16): número na tela**
  - **Dado** que o próximo sequencial de 2026 é 7
  - **Quando** a pessoa finaliza um pedido
  - **Então** lê "Pedido nº 007/2026 finalizado", e o mesmo número aparece em "Pedidos anteriores"
- **CA16 (RN16): mais de 999 pedidos**
  - **Dado** o pedido 999/2026 gravado
  - **Quando** outro é feito no mesmo ano
  - **Então** o número dele é 1000/2026
- **CA17 (RN17, RN18): virada do ano**
  - **Dado** o último pedido de 2026
  - **Quando** um pedido é feito em 31/12/2026 às 22h de Brasília e outro em 01/01/2027 às 8h
  - **Então** o primeiro continua a sequência de 2026, e o segundo é o 001/2027
- **CA18 (RN17): pedidos ao mesmo tempo**
  - **Dado** dez usuários logados, sem pedido hoje
  - **Quando** cada um envia o seu ao mesmo tempo que os outros
  - **Então** todos são gravados, e nenhum número se repete
- **CA19 (RN19): pedidos que já existiam**
  - **Dado** os três pedidos do banco atual, com os números 3, 5 e 6
  - **Quando** a mudança é aplicada
  - **Então** viram 001/2026, 002/2026 e 003/2026, com as mesmas datas e os mesmos itens, e o próximo é o 004/2026

### Um pedido por dia
- **CA28 (RN30): segundo pedido no mesmo dia**
  - **Dado** João com um pedido feito hoje
  - **Quando** a API recebe outro pedido dele, e depois dois ao mesmo tempo de Maria, que ainda não pediu
  - **Então** o de João é recusado, com um motivo que cita o número do pedido já feito, e só um dos de Maria é gravado
- **CA29 (RN30): o dia vira à meia-noite de Brasília**
  - **Dado** um pedido feito às 20h de Brasília
  - **Quando** a mesma pessoa tenta de novo às 22h, quando já é outro dia em UTC, e à 0h05
  - **Então** o das 22h é recusado, e o da 0h05 é aceito
- **CA30 (RN31): aviso na tela**
  - **Dado** João com o pedido 007/2026 feito hoje
  - **Quando** ele abre "Pedidos anteriores" e depois digita o endereço do cardápio
  - **Então** lê nas duas telas que já fez o pedido de hoje, com o número, e não encontra botão de pedir
- **CA31 (RN32): dois pedidos antigos no mesmo dia**
  - **Dado** os dois pedidos que Igor fez em 29/12/2026
  - **Quando** a mudança é aplicada
  - **Então** os dois continuam no histórico dele

### Resumo do dia
- **CA32 (RN21, RN22): porções do dia**
  - **Dado** três pedidos de hoje, todos com Arroz e dois com Lasanha, e um pedido de ontem com Feijão
  - **Quando** o administrador abre o resumo do dia
  - **Então** vê 3 pedidos, Arroz 3 e Lasanha 2, não vê Feijão, e nem a tela nem a resposta da API trazem nome, e-mail ou id
    de quem pediu
- **CA33 (RN23): sem pedidos e atualização**
  - **Dado** o resumo aberto sem nenhum pedido hoje
  - **Quando** um funcionário faz um pedido e o administrador usa o botão de atualizar
  - **Então** o aviso de que não há pedidos dá lugar aos números

### Listas em páginas
- **CA34 (RN33, RN34): dez por página**
  - **Dado** uma pessoa com 23 pedidos
  - **Quando** ela passa pelas páginas até o fim
  - **Então** vê 10, 10 e 3 pedidos, do mais recente ao mais antigo, sem repetir nem pular nenhum, com o total de 23
- **CA35 (RN34, RN35): página que não existe**
  - **Dado** a mesma pessoa
  - **Quando** a API recebe as páginas 0, -1, 1.5, "abc" e 99
  - **Então** recusa as quatro primeiras com 400 e, na 99, devolve a página 3. Na tela, o endereço com "abc" abre a primeira
- **CA36 (RN35, RN36): ir e voltar**
  - **Dado** a página 1 aberta
  - **Quando** a pessoa usa "Próxima" e depois o voltar do navegador
  - **Então** a página 2 e depois a 1 aparecem, com o foco no título da tela
  - **E** o administrador que edita uma conta da página 2 de "Funcionários" volta para a página 2
- **CA37 (RN37): pedido de hoje fora da página 1**
  - **Dado** João, que já pediu hoje e tem mais de 10 pedidos
  - **Quando** ele abre a página 2
  - **Então** lê o aviso com o número do pedido de hoje, e o cardápio também avisa, sem buscar o histórico
- **CA38 (RN38): pedidos de exemplo**
  - **Dado** um banco novo, e outro que já tem pedidos
  - **Quando** a mudança é aplicada
  - **Então** os cinco funcionários ganham pedidos de 2025, três deles com mais de 10, todos dentro das regras do pedido, e o
    que já existia continua igual

### Foto do Guaracamp
- **CA20 (RN20, BT06): foto do Guaracamp**
  - **Dado** o cardápio aberto
  - **Quando** a pessoa olha as bebidas
  - **Então** o Guaracamp mostra a garrafa, com a marca legível e a foto no mesmo tamanho das outras

### Base técnica
- **CA21 (BT01, BT02): verificação**
  - **Dado** o fim da implementação
  - **Quando** se roda `./scripts/check.sh` e se sobe a aplicação com o banco atual e com um banco novo
  - **Então** tudo passa, e os dois bancos funcionam
- **CA22 (BT03): acesso pelo README**
  - **Dado** alguém que acabou de clonar o projeto
  - **Quando** segue o `README.md`
  - **Então** consegue entrar como administrador e como funcionário

## Decisões
Aprovadas em 30/12/2026:
- **P1:** o administrador de exemplo é uma conta nova, `admin@gmail.com`, com a senha `123`. Os cinco usuários atuais ficam
  como funcionários.
- **P2:** o administrador também faz pedidos.
- **P3:** a edição de uma conta inclui a senha, porque é a saída para quem esquecer a sua.
- **P4:** senha nova tem no mínimo 8 caracteres. As contas de exemplo continuam com `123`.
- **P5:** a foto do Guaracamp é o arquivo `guaracamp.jpeg`, da pasta de imagens do dono do projeto, e não a foto antiga.

Confirmadas com o plano, na mesma data:
- **P6 - Um pedido por dia, sem poder corrigir. (RN30, RN31)** Como não dá para alterar nem cancelar, quem errar o pedido
  só pede de novo no dia seguinte. Recomendo aceitar por ora, porque a janela de confirmação já mostra os itens antes do
  envio. A alternativa é incluir nesta spec o cancelamento do pedido do dia.
- **P7 - O resumo mostra só quantidades. (RN21, RN22)** Recomendo assim: respeita a invariante de que só a pessoa vê os
  próprios pedidos. Mostrar quem pediu o quê ajudaria a entregar os pratos, mas exige mudar essa invariante.
- **P8 - Quem vê o resumo é o administrador. (RN05, RN21)** Recomendo não criar agora um perfil só para a cozinha.
- **P9 - Conta desativada recebe a mesma resposta de senha errada. (RN25)** Recomendo assim, para o login não revelar quem
  tem conta. O custo é a pessoa não saber o motivo e precisar perguntar ao administrador.
