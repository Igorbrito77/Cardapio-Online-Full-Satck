import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

/** Sobe a API como em produção, no banco descartável do serviço `db-teste`. */
export async function subirApi(): Promise<INestApplication<App>> {
  exigirBancoDeTeste();
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = modulo.createNestApplication<INestApplication<App>>();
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
