import * as request from 'supertest';
import { DataSource } from 'typeorm';
import type { Pagina } from '../src/comum/paginacao';
import type { Funcionario } from '../src/users/users.service';
import {
  type Api,
  capturarLog,
  entrar,
  restaurarContas,
  subirApi,
} from './apoio';

const ADMIN = 'admin@gmail.com';
const ID_DO_ADMIN = 6;
const [MARIA, CAIO] = [3, 5];
const ana = { nome: 'Ana', email: 'ana@gmail.com', senha: 'arroz-doce' };

describe('Contas (e2e)', () => {
  let app: Api;
  let banco: DataSource;
  let admin: string;
  const api = () => request(app.getHttpServer());
  const chamar = (
    metodo: 'get' | 'post' | 'put',
    endereco: string,
    cookie: string,
    corpo?: object,
  ) => api()[metodo](endereco).set('Cookie', cookie).send(corpo);
  const recusado = (email: string, senha: string) =>
    api().post('/sessao').send({ email, senha }).expect(401);
  const contas = () =>
    banco.query<unknown[]>('SELECT * FROM usuario ORDER BY id');

  beforeAll(async () => {
    app = await subirApi('conta_teste');
    banco = app.get(DataSource);
    admin = await entrar(app, ADMIN); // uma sessão para todos os testes: cada login leva 200 ms
  });
  beforeEach(async () => {
    await banco.query('DELETE FROM sessao WHERE usuario_id <> $1', [
      ID_DO_ADMIN,
    ]);
    await restaurarContas(app);
  });
  afterAll(() => app.close());

  const SO_DO_ADMINISTRADOR = [
    ['get', '/funcionario', undefined],
    ['get', `/funcionario/${MARIA}`, undefined],
    ['post', '/funcionario', ana],
    ['put', `/funcionario/${MARIA}`, { nome: 'X', email: 'x@gmail.com' }],
    ['put', `/funcionario/${MARIA}/ativo`, { ativo: false }],
    ['put', `/funcionario/${MARIA}/ativo`, { ativo: true }],
    ['get', '/pedido/resumo-do-dia', undefined],
  ] as const;

  it.each(SO_DO_ADMINISTRADOR)(
    '003 CA02 e CA03: %s %s é só do administrador',
    async (metodo, endereco, corpo) => {
      const antes = await contas();
      const joao = await entrar(app, 'joao@gmail.com');
      const semPerfil = await chamar(metodo, endereco, joao, corpo).expect(403);
      expect(semPerfil.body).toEqual({
        statusCode: 403,
        codigo: 'SEM_PERMISSAO',
        message: 'Só o administrador pode fazer isso.',
      });
      await api()[metodo](endereco).send(corpo).expect(401);
      expect(await contas()).toEqual(antes);
    },
  );

  it('003 CA01: a sessão diz o perfil', async () => {
    await chamar('get', '/sessao', admin).expect(200, {
      id: ID_DO_ADMIN,
      nome: 'Administrador',
      perfil: 'administrador',
    });
  });

  it('003 CA08: o cadastro aparece na lista, em ordem alfabética, e já entra', async () => {
    const criada = await chamar('post', '/funcionario', admin, {
      ...ana,
      nome: ' ana ',
      email: ' ana@gmail.com ',
    }).expect(201);
    const { id } = criada.body as Funcionario;
    expect(criada.body).toEqual({
      id,
      nome: 'ana',
      email: 'ana@gmail.com',
      ativo: true,
    });

    const lista = await chamar('get', '/funcionario', admin).expect(200);
    const { itens, ...resto } = lista.body as Pagina<Funcionario>;
    expect(resto).toEqual({ total: 6, pagina: 1, paginas: 1 });
    expect(itens.map(({ nome }) => nome)).toEqual([
      'ana',
      'Caio',
      'Igor',
      'João',
      'Maria',
      'Melissa',
    ]);
    expect(itens).toContainEqual(criada.body);

    const cookie = await entrar(app, ana.email, ana.senha);
    await chamar('get', '/pedido', cookie).expect(200, {
      itens: [],
      total: 0,
      pagina: 1,
      paginas: 1,
      pedido_de_hoje: null,
    });
  });

  it('003 CA34 e CA35: a lista vem de 10 em 10, em ordem e sem o administrador', async () => {
    // Todos com o mesmo nome: quem desempata é o id.
    await banco.query(`
      INSERT INTO usuario (nome, email, senha_hash)
      SELECT 'Ana', 'ana' || n || '@gmail.com', 'x' FROM generate_series(1, 7) AS n
    `);
    const buscar = async (pagina: number | string) => {
      const endereco = `/funcionario?pagina=${pagina}`;
      const resposta = await chamar('get', endereco, admin).expect(200);
      return resposta.body as Pagina<Funcionario>;
    };
    const [primeira, segunda] = [await buscar(1), await buscar(2)];
    expect(primeira.itens).toHaveLength(10);
    expect(segunda.itens).toHaveLength(2);
    expect(segunda).toMatchObject({ total: 12, pagina: 2, paginas: 2 });
    const emails = [...primeira.itens, ...segunda.itens].map((f) => f.email);
    expect(emails).toEqual([
      ...Array.from({ length: 7 }, (_, i) => `ana${i + 1}@gmail.com`),
      'caio@gmail.com',
      'igor@gmail.com',
      'joao@gmail.com',
      'maria@gmail.com',
      'melissa@gmail.com',
    ]);

    expect(await buscar(99)).toEqual(segunda);
    await chamar('get', '/funcionario?pagina=0', admin).expect(400);
  });

  it('003 CA09: o perfil enviado de fora é ignorado', async () => {
    const extra = { perfil: 'administrador', ativo: false, id: ID_DO_ADMIN };
    const criada = await chamar('post', '/funcionario', admin, {
      ...ana,
      ...extra,
    }).expect(201);
    const { id } = criada.body as Funcionario;
    await chamar('put', `/funcionario/${id}`, admin, {
      nome: 'Ana',
      email: ana.email,
      ...extra,
    }).expect(200);

    const [conta] = await banco.query<object[]>(
      'SELECT id, perfil, ativo FROM usuario WHERE email = $1',
      [ana.email],
    );
    expect(conta).toEqual({ id, perfil: 'funcionario', ativo: true });
  });

  it.each([
    ['sem o campo', {}],
    ['com a senha em branco', { senha: '' }],
  ])('003 CA10: editar %s mantém a senha e a sessão', async (_caso, senha) => {
    const maria = await entrar(app, 'maria@gmail.com');
    await chamar('put', `/funcionario/${MARIA}`, admin, {
      nome: 'Maria Silva',
      email: 'silva@gmail.com',
      ...senha,
    }).expect(200, {
      id: MARIA,
      nome: 'Maria Silva',
      email: 'silva@gmail.com',
      ativo: true,
    });

    await entrar(app, 'silva@gmail.com');
    await recusado('maria@gmail.com', '123');
    await chamar('get', '/sessao', maria).expect(200);
  });

  it('003 CA11: a senha trocada pelo administrador encerra as sessões da pessoa', async () => {
    const maria = await entrar(app, 'maria@gmail.com');
    const joao = await entrar(app, 'joao@gmail.com');
    await chamar('put', `/funcionario/${MARIA}`, admin, {
      nome: 'Maria',
      email: 'maria@gmail.com',
      senha: 'feijoada-1',
    }).expect(200);

    await chamar('get', '/sessao', maria).expect(401);
    await chamar('get', '/sessao', joao).expect(200);
    await recusado('maria@gmail.com', '123');
    await entrar(app, 'maria@gmail.com', 'feijoada-1');
  });

  const { nome, email, senha } = ana;
  it.each([
    ['sem nome', { email, senha }, 'Informe o nome.'],
    ['com nome em branco', { nome: '  ', email, senha }, 'Informe o nome.'],
    [
      'com nome longo demais',
      { nome: 'a'.repeat(251), email, senha },
      'O nome tem no máximo 250 caracteres.',
    ],
    [
      'com nome que só cabe se não contar os caracteres invisíveis',
      { nome: 'a\uFE0F'.repeat(200), email, senha },
      'O nome tem no máximo 250 caracteres.',
    ],
    [
      'com caractere que o banco não aceita',
      { nome: 'a\u0000', email, senha },
      'O nome é inválido.',
    ],
    ['sem e-mail', { nome, senha }, 'Informe o e-mail.'],
    [
      'com e-mail inválido',
      { nome, email: 'ana', senha },
      'O e-mail é inválido.',
    ],
    [
      'com e-mail longo demais',
      { nome, email: `${'a'.repeat(50)}@gmail.com`, senha },
      'O e-mail tem no máximo 50 caracteres.',
    ],
    ['sem senha', { nome, email }, 'Informe a senha.'],
    ['com senha vazia', { nome, email, senha: '' }, 'Informe a senha.'],
    [
      'com senha curta',
      { nome, email, senha: '1234567' },
      'A senha nova tem no mínimo 8 caracteres.',
    ],
  ])('003 CA12: recusa cadastro %s', async (_caso, corpo, message) => {
    const antes = await contas();
    await chamar('post', '/funcionario', admin, corpo).expect(400, {
      statusCode: 400,
      codigo: 'DADOS_INVALIDOS',
      message,
    });
    expect(await contas()).toEqual(antes);
  });

  it('003 CA12: a edição também recusa senha curta', async () => {
    const antes = await contas();
    await chamar('put', `/funcionario/${MARIA}`, admin, {
      nome,
      email,
      senha: '123',
    }).expect(400);
    expect(await contas()).toEqual(antes);
  });

  it('003 CA13: e-mail de outra conta é recusado no cadastro e na edição', async () => {
    const antes = await contas();
    for (const repetido of [' IGOR@gmail.com ', 'Admin@gmail.com']) {
      const criar = await chamar('post', '/funcionario', admin, {
        ...ana,
        email: repetido,
      }).expect(409);
      expect(criar.body).toMatchObject({
        codigo: 'EMAIL_EM_USO',
        message: 'Este e-mail já está em uso por outra conta.',
      });
      await chamar('put', `/funcionario/${MARIA}`, admin, {
        nome: 'Maria',
        email: repetido,
        senha: 'feijoada-1',
      }).expect(409);
    }
    expect(await contas()).toEqual(antes);
  });

  it('003 CA14: a senha não sai em resposta, log nem banco', async () => {
    const segredo = 'Senha-Que-Nao-Pode-Vazar';
    const respostas: unknown[] = [];
    const log = await capturarLog(app, async () => {
      const criada = await chamar('post', '/funcionario', admin, {
        ...ana,
        senha: segredo,
      }).expect(201);
      const { id } = criada.body as Funcionario;
      const editada = await chamar('put', `/funcionario/${id}`, admin, {
        ...ana,
        senha: `${segredo}-2`,
      }).expect(200);
      const repetida = await chamar('post', '/funcionario', admin, {
        ...ana,
        senha: segredo,
      }).expect(409);
      const lista = await chamar('get', '/funcionario', admin).expect(200);
      respostas.push(criada.body, editada.body, repetida.body, lista.body);
    });
    expect(log).not.toContain(segredo);
    expect(JSON.stringify(respostas)).not.toMatch(/Vazar|senha|scrypt/i);
    expect(JSON.stringify(await contas())).not.toContain(segredo);
  });

  it('003 CA23: conta desativada perde a sessão, não entra e mantém o e-mail', async () => {
    const caio = await entrar(app, 'caio@gmail.com');
    await chamar('put', `/funcionario/${CAIO}/ativo`, admin, {
      ativo: false,
    }).expect(200, {
      id: CAIO,
      nome: 'Caio',
      email: 'caio@gmail.com',
      ativo: false,
    });

    await chamar('get', '/sessao', caio).expect(401);
    const certa = await recusado('caio@gmail.com', '123');
    const errada = await recusado('caio@gmail.com', 'outra');
    expect(certa.body).toEqual(errada.body);
    await chamar('post', '/funcionario', admin, {
      ...ana,
      email: 'caio@gmail.com',
    }).expect(409);
  });

  it('003 CA23: sessão que sobrar de conta desativada também não vale', async () => {
    const caio = await entrar(app, 'caio@gmail.com');
    await banco.query('UPDATE usuario SET ativo = false WHERE id = $1', [CAIO]);
    await chamar('get', '/pedido', caio).expect(401);
  });

  it('003 CA24: conta reativada entra com a mesma senha', async () => {
    for (const ativo of [false, true]) {
      await chamar('put', `/funcionario/${CAIO}/ativo`, admin, {
        ativo,
      }).expect(200);
    }
    await entrar(app, 'caio@gmail.com');
  });

  it('003 CA25: conta de administrador responde como a que não existe', async () => {
    const antes = await contas();
    const corpo = { nome: 'X', email: 'x@gmail.com', senha: 'feijoada-1' };
    for (const id of [ID_DO_ADMIN, 99999]) {
      const respostas = [
        await chamar('get', `/funcionario/${id}`, admin).expect(404),
        await chamar('put', `/funcionario/${id}`, admin, corpo).expect(404),
        await chamar('put', `/funcionario/${id}/ativo`, admin, {
          ativo: false,
        }).expect(404),
      ];
      for (const { body } of respostas) {
        expect(body).toMatchObject({ codigo: 'FUNCIONARIO_NAO_ENCONTRADO' });
      }
    }
    expect(await contas()).toEqual(antes);
    await chamar('get', '/sessao', admin).expect(200);
  });

  it.each(['abc', '0', '1.5', '99999999999'])(
    'recusa o id %s, sem chegar ao banco',
    async (id) => {
      const resposta = await chamar('get', `/funcionario/${id}`, admin).expect(
        400,
      );
      expect(resposta.body).toMatchObject({
        message: 'O funcionário é inválido.',
      });
    },
  );

  it('desativar exige sim ou não', async () => {
    await chamar('put', `/funcionario/${CAIO}/ativo`, admin, {
      ativo: 'false',
    }).expect(400);
    await entrar(app, 'caio@gmail.com');
  });
});
