import * as request from 'supertest';
import { DataSource } from 'typeorm';
import type { PedidoDoHistorico } from '../src/pedido/pedido.service';
import { type Api, entrar, limparPedidosESessoes, subirApi } from './apoio';

describe('Pedido (e2e)', () => {
  let app: Api;
  let banco: DataSource;
  let igor: string;
  let ids: Record<string, number>;
  const api = () => request(app.getHttpServer());

  const pedir = (cookie: string, corpo: object) =>
    api().post('/pedido').set('Cookie', cookie).send(corpo);
  const historico = async (cookie: string) =>
    (await api().get('/pedido').set('Cookie', cookie).expect(200))
      .body as PedidoDoHistorico[];
  const gravados = async () => {
    const [totais] = await banco.query<{ pedidos: number; itens: number }[]>(
      `SELECT (SELECT count(*)::int FROM pedido) AS pedidos,
              (SELECT count(*)::int FROM pedido_alimento) AS itens`,
    );
    return totais;
  };
  const nomes = (pedido: PedidoDoHistorico) =>
    pedido.alimentos.map(({ nome }) => nome).sort();

  beforeAll(async () => {
    app = await subirApi();
    banco = app.get(DataSource);
    const alimentos = await banco.query<{ id: number; nome: string }[]>(
      'SELECT id, nome FROM alimento',
    );
    ids = Object.fromEntries(alimentos.map(({ id, nome }) => [nome, id]));
  });
  beforeEach(async () => {
    await limparPedidosESessoes(app);
    igor = await entrar(app);
  });
  afterAll(() => app.close());

  it('CA15: grava os quatro acompanhamentos e uma proteína', async () => {
    const escolha = [
      'Arroz',
      'Feijão',
      'Macarrão',
      'Purê de batata',
      'Lasanha',
    ];
    const resposta = await pedir(igor, {
      alimento_ids: escolha.map((nome) => ids[nome]),
    }).expect(201);

    const [pedido, ...resto] = await historico(igor);
    expect(resto).toEqual([]);
    expect(resposta.body).toEqual({ id: pedido.id, numero: pedido.numero });
    expect(nomes(pedido)).toEqual([...escolha].sort());
  });

  it('lista do mais recente ao mais antigo, com numeração crescente', async () => {
    await pedir(igor, { alimento_ids: [ids['Arroz']] }).expect(201);
    await pedir(igor, { alimento_ids: [ids['Feijão']] }).expect(201);

    const [recente, antigo] = await historico(igor);
    expect(nomes(recente)).toEqual(['Feijão']);
    expect(recente.numero).toBe(antigo.numero + 1);
  });

  it.each([
    ['vazio', [], 'Escolha pelo menos um item.'],
    [
      'com duas proteínas',
      ['Lasanha', 'Peixe frito'],
      'Escolha no máximo uma proteína.',
    ],
    [
      'com duas bebidas',
      ['Coca-Cola', 'Suco de Uva'],
      'Escolha no máximo uma bebida.',
    ],
    [
      'com duas sobremesas',
      ['Pavê de Bis', 'Bolo no pote'],
      'Escolha no máximo uma sobremesa.',
    ],
    [
      'com alimento repetido',
      ['Arroz', 'Arroz'],
      'O mesmo item não pode se repetir no pedido.',
    ],
  ])('CA14: recusa pedido %s', async (_caso, escolha, motivo) => {
    const resposta = await pedir(igor, {
      alimento_ids: escolha.map((nome) => ids[nome]),
    }).expect(400);
    expect(resposta.body).toMatchObject({ message: motivo });
    expect(await gravados()).toEqual({ pedidos: 0, itens: 0 });
  });

  it('pedido antigo sem itens aparece com a lista vazia', async () => {
    await banco.query(
      `INSERT INTO pedido (data, usuario_id) SELECT now(), id FROM usuario WHERE email = 'igor@gmail.com'`,
    );
    expect(await historico(igor)).toMatchObject([{ alimentos: [] }]);
  });

  it('CA14: recusa pedido com alimento que não existe', async () => {
    const resposta = await pedir(igor, {
      alimento_ids: [ids['Arroz'], 99999],
    }).expect(400);
    expect(resposta.body).toMatchObject({
      codigo: 'PEDIDO_INVALIDO',
      message: 'Um dos itens escolhidos não está no cardápio.',
    });
    expect(await gravados()).toEqual({ pedidos: 0, itens: 0 });
  });

  it.each([
    ['sem a lista', {}],
    ['com texto no lugar da lista', { alimento_ids: '1,2' }],
    ['com id em texto', { alimento_ids: ['1'] }],
    ['com id nulo', { alimento_ids: [null] }],
    ['com id quebrado', { alimento_ids: [1.5] }],
    ['com id maior que o banco aceita', { alimento_ids: [99999999999] }],
    [
      'com itens demais',
      { alimento_ids: Array.from({ length: 51 }, (_, i) => i + 1) },
    ],
  ])('CA14: recusa pedido %s', async (_caso, corpo) => {
    const resposta = await pedir(igor, corpo).expect(400);
    expect(resposta.body).toMatchObject({ codigo: 'DADOS_INVALIDOS' });
    expect(await gravados()).toEqual({ pedidos: 0, itens: 0 });
  });

  it('CA06: sem sessão, não cria nem lista', async () => {
    const criar = await api()
      .post('/pedido')
      .send({ alimento_ids: [ids['Arroz']] })
      .expect(401);
    const listar = await api().get('/pedido').expect(401);

    expect(criar.body).toMatchObject({ codigo: 'SEM_SESSAO' });
    expect(listar.body).toEqual(criar.body);
    expect(await gravados()).toEqual({ pedidos: 0, itens: 0 });
  });

  it('CA10: o id de outra pessoa é ignorado, e cada um só vê os seus', async () => {
    const joao = await entrar(app, 'joao@gmail.com');
    await pedir(igor, {
      usuario_id: 2,
      alimento_ids: [ids['Arroz']],
    }).expect(201);

    expect(await historico(joao)).toEqual([]);
    expect(await historico(igor)).toHaveLength(1);
    await api().get('/pedido/2').set('Cookie', igor).expect(404);
    await api().get('/pedido?usuario_id=1').set('Cookie', joao).expect(200, []);
  });

  it('CA16: se a gravação dos itens falhar, não sobra pedido', async () => {
    await banco.query(`
      CREATE FUNCTION falhar() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN RAISE EXCEPTION 'falha provocada pelo teste'; END $$;
      CREATE TRIGGER falha_provocada BEFORE INSERT ON pedido_alimento
      FOR EACH ROW EXECUTE FUNCTION falhar();
    `);
    try {
      const resposta = await pedir(igor, {
        alimento_ids: [ids['Arroz'], ids['Lasanha']],
      }).expect(500);
      expect(resposta.body).toMatchObject({ codigo: 'ERRO_INTERNO' });
      expect(JSON.stringify(resposta.body)).not.toContain('provocada');
      expect(await gravados()).toEqual({ pedidos: 0, itens: 0 });
    } finally {
      await banco.query('DROP FUNCTION falhar() CASCADE');
    }
  });
});
