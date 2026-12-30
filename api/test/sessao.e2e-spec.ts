import { ConsoleLogger } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { gerarHash } from '../src/users/senha';
import {
  type Api,
  entrar,
  lerCookie,
  limparPedidosESessoes,
  subirApi,
} from './apoio';

describe('Sessão (e2e)', () => {
  let app: Api;
  let banco: DataSource;
  const api = () => request(app.getHttpServer());
  const sessoesAbertas = async () =>
    (
      await banco.query<{ total: number }[]>(
        'SELECT count(*)::int AS total FROM sessao',
      )
    )[0].total;

  beforeAll(async () => {
    app = await subirApi();
    banco = app.get(DataSource);
  });
  beforeEach(() => limparPedidosESessoes(app));
  afterAll(() => app.close());

  /** Tudo o que foi escrito na saída enquanto a função rodava. */
  async function capturarLog(executar: () => Promise<void>): Promise<string> {
    const escrito: string[] = [];
    const guardar = (...partes: unknown[]) => {
      escrito.push(partes.map((parte) => JSON.stringify(parte)).join(' '));
      return true;
    };
    const espioes = [
      jest.spyOn(process.stdout, 'write').mockImplementation(guardar),
      jest.spyOn(process.stderr, 'write').mockImplementation(guardar),
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((metodo) =>
        jest.spyOn(console, metodo).mockImplementation(guardar),
      ),
    ];
    try {
      app.useLogger(new ConsoleLogger());
      await executar();
    } finally {
      espioes.forEach((espiao) => espiao.mockRestore());
      app.useLogger(false);
    }
    return escrito.join('\n');
  }

  it('CA01: entra com e-mail e senha corretos', async () => {
    const resposta = await api()
      .post('/sessao')
      .send({ email: 'igor@gmail.com', senha: '123' })
      .expect(200);

    expect(resposta.body).toEqual({ id: 1, nome: 'Igor' });
    const [cookie] = resposta.get('Set-Cookie') ?? [];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    await api()
      .get('/sessao')
      .set('Cookie', lerCookie(resposta))
      .expect(200, { id: 1, nome: 'Igor' });
  });

  it.each([
    ['sem a senha', { email: 'igor@gmail.com' }],
    ['com a senha vazia', { email: 'igor@gmail.com', senha: '' }],
    ['com a senha nula', { email: 'igor@gmail.com', senha: null }],
    ['com a senha em objeto', { email: 'igor@gmail.com', senha: { a: 1 } }],
    ['sem o e-mail', { senha: '123' }],
    ['com o e-mail só de espaços', { email: '   ', senha: '123' }],
    ['sem nada', {}],
    ['com uma lista', [{ email: 'igor@gmail.com', senha: '123' }]],
    ['com uma lista vazia', []],
  ])('CA02: recusa o login %s', async (_caso, corpo) => {
    const resposta = await api().post('/sessao').send(corpo).expect(400);

    expect(resposta.body).toMatchObject({ codigo: 'DADOS_INVALIDOS' });
    expect(resposta.get('Set-Cookie')).toBeUndefined();
    expect(await sessoesAbertas()).toBe(0);
  });

  it('CA02: diz o que falta, em português', async () => {
    const resposta = await api().post('/sessao').send({}).expect(400);
    expect(resposta.body).toEqual({
      statusCode: 400,
      codigo: 'DADOS_INVALIDOS',
      message: 'Informe o e-mail. Informe a senha.',
    });
  });

  it('CA03: e-mail inexistente e senha errada têm a mesma resposta', async () => {
    const semConta = await api()
      .post('/sessao')
      .send({ email: 'ninguem@gmail.com', senha: '123' })
      .expect(401);
    const senhaErrada = await api()
      .post('/sessao')
      .send({ email: 'igor@gmail.com', senha: '1234' })
      .expect(401);

    expect(semConta.body).toEqual(senhaErrada.body);
    expect(semConta.body).toMatchObject({
      message: 'E-mail ou senha inválidos.',
    });
    expect(await sessoesAbertas()).toBe(0);
  });

  it('CA04: ignora maiúsculas e espaços no e-mail, mas não na senha', async () => {
    await entrar(app, ' Igor@Gmail.com ');
    await api()
      .post('/sessao')
      .send({ email: 'igor@gmail.com', senha: ' 123' })
      .expect(401);
  });

  it('CA05: o banco recusa o mesmo e-mail escrito de outro jeito', async () => {
    await expect(
      banco.query(
        `INSERT INTO usuario (nome, email, senha_hash) VALUES ('Outro', ' IGOR@gmail.com', 'x')`,
      ),
    ).rejects.toThrow('UQ_usuario_email');
  });

  it('CA06: sem sessão, não diz quem está logado', async () => {
    const resposta = await api().get('/sessao').expect(401);
    expect(resposta.body).toMatchObject({ codigo: 'SEM_SESSAO' });
  });

  it('CA08: a sessão encerrada não volta a valer', async () => {
    const cookie = await entrar(app);
    await api().delete('/sessao').set('Cookie', cookie).expect(204);

    const resposta = await api()
      .get('/sessao')
      .set('Cookie', cookie)
      .expect(401);
    expect(resposta.body).toMatchObject({ codigo: 'SESSAO_VENCIDA' });
  });

  it('CA08: sair encerra só a própria sessão, e sem sessão não falha', async () => {
    const [celular, computador] = [await entrar(app), await entrar(app)];
    await api().delete('/sessao').set('Cookie', celular).expect(204);
    await api().get('/sessao').set('Cookie', computador).expect(200);
    await api().delete('/sessao').expect(204);
  });

  it('CA09: a sessão vence depois de 8 horas', async () => {
    const cookie = await entrar(app);
    const [{ horas }] = await banco.query<{ horas: number }[]>(
      `SELECT extract(epoch FROM expira_em - now())::float / 3600 AS horas FROM sessao`,
    );
    expect(horas).toBeGreaterThan(7.9);
    expect(horas).toBeLessThanOrEqual(8);

    await banco.query(
      `UPDATE sessao SET expira_em = now() - interval '1 second'`,
    );
    const resposta = await api()
      .get('/sessao')
      .set('Cookie', cookie)
      .expect(401);
    expect(resposta.body).toMatchObject({ codigo: 'SESSAO_VENCIDA' });
  });

  it('apaga as sessões vencidas no login seguinte', async () => {
    await entrar(app);
    await banco.query(
      `UPDATE sessao SET expira_em = now() - interval '1 second'`,
    );
    await entrar(app, 'joao@gmail.com');
    expect(await sessoesAbertas()).toBe(1);
  });

  it('trocar de conta no mesmo navegador encerra a sessão anterior', async () => {
    const deIgor = await entrar(app);
    await api()
      .post('/sessao')
      .set('Cookie', deIgor)
      .send({ email: 'joao@gmail.com', senha: '123' })
      .expect(200, { id: 2, nome: 'João' });
    await api().get('/sessao').set('Cookie', deIgor).expect(401);
  });

  it('CA11: a senha não fica no banco nem no log', async () => {
    const senha = 'Senha-Que-Nao-Pode-Vazar';
    const log = await capturarLog(async () => {
      await banco.query(
        `INSERT INTO usuario (nome, email, senha_hash) VALUES ('Teste', 'vazamento@teste.com', $1)`,
        [await gerarHash(senha)],
      );
      await entrar(app, 'vazamento@teste.com', senha);
      await api()
        .post('/sessao')
        .send({ email: 'ninguem@teste.com', senha })
        .expect(401);
    });
    expect(log).not.toContain(senha);

    const usuarios = JSON.stringify(await banco.query('SELECT * FROM usuario'));
    expect(usuarios).not.toContain(senha);
    expect(usuarios).not.toContain('"123"');
    await limparPedidosESessoes(app);
    await banco.query(
      `DELETE FROM usuario WHERE email = 'vazamento@teste.com'`,
    );
  });

  it.each([
    ['get', '/user'],
    ['post', '/user'],
    ['put', '/user/1'],
    ['post', '/user/login'],
  ] as const)('CA13: %s %s não existe mais', async (metodo, endereco) => {
    const resposta = await api()[metodo](endereco).send({}).expect(404);
    expect(resposta.body).toEqual({
      statusCode: 404,
      codigo: 'NAO_ENCONTRADO',
      message: 'Endereço não encontrado.',
    });
  });

  it('consulta que falha não leva os parâmetros para o log', async () => {
    const log = await capturarLog(() =>
      expect(
        banco.query(
          `INSERT INTO usuario (nome, email, senha_hash) VALUES ($1, 'igor@gmail.com', 'x')`,
          ['Nome-Que-Nao-Pode-Vazar'],
        ),
      ).rejects.toThrow('UQ_usuario_email'),
    );
    expect(log).not.toContain('Nome-Que-Nao-Pode-Vazar');
  });

  it('e-mail com caractere que o banco não aceita é recusado antes dele', async () => {
    const resposta = await api()
      .post('/sessao')
      .send({ email: 'a\u0000@gmail.com', senha: '123' })
      .expect(400);
    expect(resposta.body).toMatchObject({ message: 'O e-mail é inválido.' });
  });

  it('corpo grande demais é erro de quem enviou, não da API', async () => {
    const resposta = await api()
      .post('/sessao')
      .send({ email: 'x'.repeat(200_000), senha: '123' })
      .expect(413);
    expect(resposta.body).toMatchObject({ codigo: 'DADOS_INVALIDOS' });
  });

  it('corpo que não é JSON sai no formato de erro da API', async () => {
    const resposta = await api()
      .post('/sessao')
      .type('json')
      .send('{"email":')
      .expect(400);
    expect(resposta.body).toMatchObject({ codigo: 'DADOS_INVALIDOS' });
  });
});
