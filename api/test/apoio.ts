import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';

export type Api = INestApplication<App>;

/** Sobe a API como em produção, no banco descartável do serviço `db-teste`. */
export async function subirApi(): Promise<Api> {
  exigirBancoDeTeste();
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
  await app.get(DataSource).query('TRUNCATE pedido_alimento, pedido, sessao');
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
