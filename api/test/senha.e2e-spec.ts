import * as request from 'supertest';
import { DataSource } from 'typeorm';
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
});
