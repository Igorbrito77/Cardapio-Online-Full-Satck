import type { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { subirApi } from './apoio';

interface AlimentoDaLista {
  id: number;
  nome: string;
  foto_url: string;
  categoria_nome: string;
}

describe('Cardápio (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await subirApi('alimento_teste');
  });
  afterAll(() => app.close());

  it('lista os alimentos com a categoria, sem exigir login', async () => {
    const resposta = await request(app.getHttpServer())
      .get('/alimento')
      .expect(200);
    const alimentos = resposta.body as AlimentoDaLista[];

    expect(alimentos).toHaveLength(16);
    const porCategoria = new Map<string, number>();
    for (const { categoria_nome } of alimentos) {
      porCategoria.set(
        categoria_nome,
        (porCategoria.get(categoria_nome) ?? 0) + 1,
      );
    }
    expect(Object.fromEntries(porCategoria)).toEqual({
      Acompanhamento: 4,
      Proteína: 4,
      Bebida: 4,
      Sobremesa: 4,
    });
    expect(
      alimentos.every(({ foto_url }) =>
        /^\/fotos\/[a-z-]+\.jpg$/.test(foto_url),
      ),
    ).toBe(true);
  });

  it('mantém a ordem do cadastro, mesmo depois de alterar um alimento', async () => {
    await app
      .get(DataSource)
      .query(`UPDATE alimento SET nome = nome WHERE id = 1`);
    const resposta = await request(app.getHttpServer()).get('/alimento');
    const ids = (resposta.body as AlimentoDaLista[]).map(({ id }) => id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });
});
