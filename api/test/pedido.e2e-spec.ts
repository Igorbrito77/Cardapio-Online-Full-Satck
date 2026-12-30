import * as request from 'supertest';
import { DataSource } from 'typeorm';
import type {
  PedidoDoHistorico,
  ResumoDoDia,
} from '../src/pedido/pedido.service';
import {
  acertarRelogio,
  type Api,
  entrar,
  limparPedidosESessoes,
  subirApi,
} from './apoio';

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
    app = await subirApi('pedido_teste');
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
  afterEach(() => jest.useRealTimers());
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
    acertarRelogio('2026-03-10T15:00:00Z');
    igor = await entrar(app);
    await pedir(igor, { alimento_ids: [ids['Arroz']] }).expect(201);
    acertarRelogio('2026-03-11T15:00:00Z');
    igor = await entrar(app);
    await pedir(igor, { alimento_ids: [ids['Feijão']] }).expect(201);

    const [recente, antigo] = await historico(igor);
    expect(nomes(recente)).toEqual(['Feijão']);
    expect([antigo.numero, recente.numero]).toEqual(['001/2026', '002/2026']);
    expect([antigo.de_hoje, recente.de_hoje]).toEqual([false, true]);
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
      `INSERT INTO pedido (data, usuario_id, sequencial, ano) VALUES (now(), 1, 1, 2026)`,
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

  /** Entra e pede naquele instante. A sessão dura 8 horas, então cada pedido abre a sua. */
  async function pedirEm(
    instante: string,
    email: string,
    ...escolha: string[]
  ): Promise<request.Response> {
    acertarRelogio(instante);
    const cookie = await entrar(app, email);
    return pedir(cookie, { alimento_ids: escolha.map((nome) => ids[nome]) });
  }
  const numeroDe = (resposta: request.Response) =>
    (resposta.body as { numero: string }).numero;

  it('003 CA15 e CA16: três dígitos, e o número cresce depois de 999', async () => {
    await banco.query('INSERT INTO numeracao_pedido VALUES (2026, 6)');
    const sete = await pedirEm('2026-05-04T15:00Z', 'igor@gmail.com', 'Arroz');
    expect(numeroDe(sete)).toBe('007/2026');

    await banco.query('UPDATE numeracao_pedido SET ultimo = 998');
    const antes = await pedirEm('2026-05-04T15:00Z', 'joao@gmail.com', 'Arroz');
    const mil = await pedirEm('2026-05-04T15:00Z', 'maria@gmail.com', 'Arroz');
    expect([antes, mil].map(numeroDe)).toEqual(['999/2026', '1000/2026']);
  });

  it('003 CA17: o ano vira à meia-noite de Brasília, e o sequencial recomeça', async () => {
    const [primeiro, noite, manha] = [
      await pedirEm('2026-12-30T15:00:00Z', 'igor@gmail.com', 'Arroz'),
      await pedirEm('2027-01-01T01:00:00Z', 'igor@gmail.com', 'Arroz'), // 31/12, 22h
      await pedirEm('2027-01-01T11:00:00Z', 'igor@gmail.com', 'Arroz'), // 01/01, 8h
    ];
    expect([primeiro, noite, manha].map(numeroDe)).toEqual([
      '001/2026',
      '002/2026',
      '001/2027',
    ]);
  });

  it('003 CA18: dez pessoas pedem ao mesmo tempo, sem repetir nem pular número', async () => {
    await banco.query(`
      INSERT INTO usuario (nome, email, senha_hash)
      SELECT 'Pessoa ' || n, 'pessoa' || n || '@teste.com', (SELECT senha_hash FROM usuario WHERE id = 1)
      FROM generate_series(1, 10) AS n
    `);
    const cookies = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        entrar(app, `pessoa${i + 1}@teste.com`),
      ),
    );
    const respostas = await Promise.all(
      cookies.map((cookie) => pedir(cookie, { alimento_ids: [ids['Arroz']] })),
    );

    expect(respostas.map(({ status }) => status)).toEqual(Array(10).fill(201));
    const sequenciais = respostas.map((r) => Number(numeroDe(r).split('/')[0]));
    expect(sequenciais.sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    await limparPedidosESessoes(app);
    await banco.query(`DELETE FROM usuario WHERE email LIKE '%@teste.com'`);
  });

  it('003 CA28: o segundo pedido do dia é recusado e não gasta número', async () => {
    const arroz = { alimento_ids: [ids['Arroz']] };
    const feito = await pedir(igor, arroz).expect(201);
    const recusa = await pedir(igor, arroz).expect(409);
    expect(recusa.body).toEqual({
      statusCode: 409,
      codigo: 'JA_PEDIU_HOJE',
      message: `Você já fez o pedido de hoje: nº ${numeroDe(feito)}.`,
    });
    expect(await gravados()).toEqual({ pedidos: 1, itens: 1 });

    const maria = await entrar(app, 'maria@gmail.com');
    const juntos = await Promise.all([
      pedir(maria, arroz),
      pedir(maria, arroz),
    ]);
    expect(juntos.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await gravados()).toEqual({ pedidos: 2, itens: 2 });
    const aceito = juntos.find(({ status }) => status === 201)!;
    expect(numeroDe(aceito)).toMatch(/^002\//);
  });

  it('003 CA29: o dia vira à meia-noite de Brasília', async () => {
    const respostas = [
      await pedirEm('2026-06-10T23:00:00Z', 'igor@gmail.com', 'Arroz'), // 20h
      await pedirEm('2026-06-11T01:00:00Z', 'igor@gmail.com', 'Arroz'), // 22h
      await pedirEm('2026-06-11T03:05:00Z', 'igor@gmail.com', 'Arroz'), // 0h05
    ];
    expect(respostas.map(({ status }) => status)).toEqual([201, 409, 201]);
  });

  it('003 CA05: o administrador pede como os outros e só vê o próprio pedido', async () => {
    await pedir(igor, { alimento_ids: [ids['Arroz']] }).expect(201);
    const admin = await entrar(app, 'admin@gmail.com');
    expect(await historico(admin)).toEqual([]);
    await pedir(admin, { alimento_ids: [ids['Feijão']] }).expect(201);
    expect((await historico(admin)).map(nomes)).toEqual([['Feijão']]);
  });

  describe('resumo do dia', () => {
    const resumir = async () => {
      const admin = await entrar(app, 'admin@gmail.com');
      return (
        await api()
          .get('/pedido/resumo-do-dia')
          .set('Cookie', admin)
          .expect(200)
      ).body as ResumoDoDia;
    };

    it('003 CA32: soma as porções de hoje, sem dizer quem pediu', async () => {
      await pedirEm('2026-06-10T15:00Z', 'igor@gmail.com', 'Feijão'); // ontem
      await pedirEm('2026-06-11T14:00Z', 'igor@gmail.com', 'Arroz', 'Lasanha');
      await pedirEm('2026-06-11T14:30Z', 'joao@gmail.com', 'Lasanha', 'Arroz');
      await pedirEm('2026-06-12T01:00Z', 'maria@gmail.com', 'Arroz'); // 22h de hoje

      expect(await resumir()).toEqual({
        data: '2026-06-11',
        total_pedidos: 3,
        itens: [
          { nome: 'Arroz', categoria: 'Acompanhamento', quantidade: 3 },
          { nome: 'Lasanha', categoria: 'Proteína', quantidade: 2 },
        ],
      });
    });

    it('003 CA33: sem pedidos hoje, vem vazio', async () => {
      await pedirEm('2026-06-10T15:00Z', 'igor@gmail.com', 'Feijão');
      acertarRelogio('2026-06-11T15:00Z');
      expect(await resumir()).toEqual({
        data: '2026-06-11',
        total_pedidos: 0,
        itens: [],
      });
    });

    it('003 CA23 e CA24: pedido de conta desativada continua contado e volta ao histórico', async () => {
      await pedir(igor, { alimento_ids: [ids['Arroz']] }).expect(201);
      await banco.query('UPDATE usuario SET ativo = false WHERE id = 1');
      try {
        expect(await resumir()).toMatchObject({
          total_pedidos: 1,
          itens: [{ nome: 'Arroz', quantidade: 1 }],
        });
      } finally {
        await banco.query('UPDATE usuario SET ativo = true WHERE id = 1');
      }
      expect(await historico(await entrar(app))).toHaveLength(1);
    });
  });
});
