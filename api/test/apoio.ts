import { ConsoleLogger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { opcoesDoBanco } from '../src/database/opcoes';

export type Api = INestApplication<App>;

const sql = (nome: string) =>
  readFileSync(join(__dirname, '..', 'sql', nome), 'utf8');

/**
 * Cria no `db-teste` um banco com os dados iniciais, sem migration nenhuma, no lugar do que houver com esse nome.
 * Cada arquivo de teste usa o seu, então eles rodam ao mesmo tempo.
 */
export async function criarBanco(nome: string): Promise<void> {
  exigirBancoDeTeste();
  const semMigrations = { ...opcoesDoBanco(), migrationsRun: false };
  const servidor = await new DataSource(semMigrations).initialize();
  await servidor.query(`DROP DATABASE IF EXISTS ${nome}`);
  await servidor.query(`CREATE DATABASE ${nome} TEMPLATE template0`);
  await servidor.destroy();

  const banco = await new DataSource({
    ...semMigrations,
    database: nome,
  }).initialize();
  await banco.query(sql('create_tables.sql'));
  await banco.query(sql('fill_tables.sql'));
  await banco.destroy();
}

/** Sobe a API como em produção, no banco `nome`, criado agora no serviço `db-teste`. */
export async function subirApi(nome: string): Promise<Api> {
  await criarBanco(nome);
  process.env.DB_NAME = nome; // vale só neste arquivo: o Jest dá um process.env a cada um
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = modulo.createNestApplication<Api>();
  await app.init();
  return app;
}

/** Os testes gravam e apagam. Fora do `db-teste`, param antes de abrir a conexão. */
export function exigirBancoDeTeste(): void {
  if (process.env.DB_HOST !== 'db-teste') {
    throw new Error(
      'Os testes e2e só rodam no banco db-teste. Use ./scripts/check.sh api',
    );
  }
}

export async function limparPedidosESessoes(app: Api): Promise<void> {
  await app
    .get(DataSource)
    .query('TRUNCATE pedido_alimento, pedido, numeracao_pedido, sessao');
}

/** Desfaz o que os testes de conta mudam: apaga as criadas e devolve as de exemplo ao estado inicial. */
export async function restaurarContas(app: Api): Promise<void> {
  const banco = app.get(DataSource);
  await banco.query('DELETE FROM usuario WHERE id > 6');
  const [{ senha_hash }] = await banco.query<{ senha_hash: string }[]>(
    'SELECT senha_hash FROM usuario WHERE id = 1',
  );
  for (const [i, nome] of [
    'Igor',
    'João',
    'Maria',
    'Melissa',
    'Caio',
  ].entries()) {
    const email = `${nome.replace('ã', 'a').toLowerCase()}@gmail.com`;
    await banco.query(
      `UPDATE usuario SET nome = $1, email = $2, senha_hash = $3, ativo = true WHERE id = $4`,
      [nome, email, senha_hash, i + 1],
    );
  }
}

/** Acerta o relógio da API, e só ele: esperas e conexões seguem o tempo real. Volta ao normal com `jest.useRealTimers()`. */
export function acertarRelogio(instante: string): void {
  jest.useFakeTimers({
    now: new Date(instante),
    doNotFake: [
      'hrtime',
      'nextTick',
      'performance',
      'queueMicrotask',
      'setImmediate',
      'clearImmediate',
      'setInterval',
      'clearInterval',
      'setTimeout',
      'clearTimeout',
    ],
  });
}

/** Tudo o que foi escrito na saída enquanto a função rodava. */
export async function capturarLog(
  app: Api,
  executar: () => Promise<void>,
): Promise<string> {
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

/** Entra e devolve o cookie, para usar em `.set('Cookie', cookie)`. */
export async function entrar(
  app: Api,
  email = 'igor@gmail.com',
  senha = '123',
): Promise<string> {
  const resposta = await request(app.getHttpServer())
    .post('/sessao')
    .send({ email, senha })
    .expect(200);
  return lerCookie(resposta);
}

export function lerCookie(resposta: request.Response): string {
  const [cookie] = resposta.get('Set-Cookie') ?? [];
  if (!cookie) throw new Error('A resposta não trouxe cookie');
  return cookie.split(';')[0];
}
