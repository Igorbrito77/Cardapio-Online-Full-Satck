import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { gerarHash } from '../src/users/senha';
import { type Api, entrar, restaurarContas, subirApi } from './apoio';

const nova = 'feijoada-1';

describe('Trocar a própria senha (e2e)', () => {
  let app: Api;
  let banco: DataSource;
  const api = () => request(app.getHttpServer());
  const trocar = (cookie: string, corpo: object) =>
    api().put('/senha').set('Cookie', cookie).send(corpo);
  const sessao = (cookie: string) => api().get('/sessao').set('Cookie', cookie);
  const contas = () =>
    banco.query<unknown[]>('SELECT * FROM usuario ORDER BY id');

  beforeAll(async () => {
    app = await subirApi('senha_teste');
    banco = app.get(DataSource);
  });
  beforeEach(async () => {
    await banco.query('TRUNCATE sessao');
    await restaurarContas(app);
  });
  afterAll(() => app.close());

  it.each([
    ['funcionário', 'melissa@gmail.com'],
    ['administrador', 'admin@gmail.com'],
  ])('003 CA26: %s troca, e só a sessão em uso continua', async (_, email) => {
    const celular = await entrar(app, email);
    const computador = await entrar(app, email);
    const joao = await entrar(app, 'joao@gmail.com');
    await trocar(computador, { senha_atual: '123', senha_nova: nova }).expect(
      204,
    );

    await sessao(computador).expect(200);
    await sessao(celular).expect(401);
    await sessao(joao).expect(200);
    await api().post('/sessao').send({ email, senha: '123' }).expect(401);
    await entrar(app, email, nova);
  });

  it.each([
    [
      'com a senha atual errada',
      { senha_atual: '1234', senha_nova: nova },
      'A senha atual está errada.',
    ],
    ['sem a senha atual', { senha_nova: nova }, 'Informe a senha atual.'],
    [
      'com a senha nova curta',
      { senha_atual: '123', senha_nova: '1234567' },
      'A senha nova tem no mínimo 8 caracteres.',
    ],
  ])('003 CA27: recusa a troca %s', async (_caso, corpo, message) => {
    const antes = await contas();
    const joao = await entrar(app, 'joao@gmail.com');
    const resposta = await trocar(joao, corpo).expect(400);
    expect(resposta.body).toMatchObject({ message });
    expect(await contas()).toEqual(antes);
    await sessao(joao).expect(200);
  });

  it('sem sessão, não troca', async () => {
    await api()
      .put('/senha')
      .send({ senha_atual: '123', senha_nova: nova })
      .expect(401);
  });

  it('vale só para quem está logado, mesmo com outro id no corpo', async () => {
    const maria = await entrar(app, 'maria@gmail.com');
    await trocar(maria, {
      id: 2,
      usuario_id: 2,
      senha_atual: '123',
      senha_nova: nova,
    }).expect(204);
    await entrar(app, 'joao@gmail.com');
  });

  /**
   * Troca a senha da Maria por fora e só confirma depois que `acao`, que ainda viu a antiga, chegou à gravação.
   * Assim a ordem é sempre a mesma, sem depender da velocidade da máquina.
   */
  async function trocarDurante(
    acao: () => request.Test,
  ): Promise<request.Response> {
    const outra = banco.createQueryRunner();
    await outra.startTransaction();
    try {
      await outra.query('UPDATE usuario SET senha_hash = $1 WHERE id = 3', [
        await gerarHash(nova),
      ]);
      const resposta = acao().then((recebida) => recebida);
      await new Promise((resolver) => setTimeout(resolver, 1000));
      await outra.query('DELETE FROM sessao WHERE usuario_id = 3');
      await outra.commitTransaction();
      return await resposta;
    } finally {
      await outra.release();
    }
  }

  it('003 RN12: login com a senha antiga, durante a troca, não abre sessão', async () => {
    const resposta = await trocarDurante(() =>
      api().post('/sessao').send({ email: 'maria@gmail.com', senha: '123' }),
    );
    expect(resposta.status).toBe(401);
    expect(await banco.query('SELECT 1 FROM sessao')).toEqual([]);
    await entrar(app, 'maria@gmail.com', nova);
  });

  it('003 RN12: quem só sabe a senha antiga não desfaz a troca em andamento', async () => {
    const maria = await entrar(app, 'maria@gmail.com');
    const resposta = await trocarDurante(() =>
      trocar(maria, { senha_atual: '123', senha_nova: 'senha-do-invasor' }),
    );
    expect(resposta.status).toBe(400);
    expect(resposta.body).toMatchObject({ codigo: 'SENHA_ATUAL_INCORRETA' });
    await entrar(app, 'maria@gmail.com', nova);
  });
});
