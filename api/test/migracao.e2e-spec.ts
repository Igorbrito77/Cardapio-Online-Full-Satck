import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { opcoesDoBanco } from '../src/database/opcoes';
import { conferirSenha } from '../src/users/senha';
import { exigirBancoDeTeste } from './apoio';

const sql = (nome: string) =>
  readFileSync(join(__dirname, '..', 'sql', nome), 'utf8');

/** Um banco como o de antes da spec 001, criado à parte dentro do `db-teste`. */
describe('Migration ProtegeAcesso (e2e)', () => {
  const NOME = 'migracao_teste';
  let servidor: DataSource;
  let banco: DataSource;

  beforeAll(async () => {
    exigirBancoDeTeste();
    servidor = await new DataSource({
      ...opcoesDoBanco(),
      migrationsRun: false,
    }).initialize();
  });
  beforeEach(async () => {
    await servidor.query(`DROP DATABASE IF EXISTS ${NOME}`);
    await servidor.query(`CREATE DATABASE ${NOME}`);
    banco = await new DataSource({
      ...opcoesDoBanco(),
      database: NOME,
      migrationsRun: false,
      logging: false,
    }).initialize();
    await banco.query(sql('create_tables.sql'));
    await banco.query(sql('fill_tables.sql'));
  });
  afterEach(() => banco.destroy());
  afterAll(async () => {
    await servidor.query(`DROP DATABASE IF EXISTS ${NOME}`);
    await servidor.destroy();
  });

  it('CA12: as senhas continuam valendo e os pedidos continuam iguais', async () => {
    await banco.query(
      `INSERT INTO pedido (data, usuario_id) VALUES ('2025-08-01 12:00', 1), ('2025-08-02 12:00', 2)`,
    );
    await banco.query(
      `INSERT INTO pedido_alimento (pedido_id, alimento_id) VALUES (1, 2), (1, 5), (2, 9)`,
    );
    await banco.query(`UPDATE usuario SET senha = 'çá 😀' WHERE id = 2`);
    const fotografar = async () => ({
      pedidos: await banco.query<unknown>('SELECT * FROM pedido ORDER BY id'),
      itens: await banco.query<unknown>(
        'SELECT * FROM pedido_alimento ORDER BY id',
      ),
      usuarios: await banco.query<unknown>(
        'SELECT id, nome, email FROM usuario ORDER BY id',
      ),
    });
    const antes = await fotografar();

    await banco.runMigrations();

    expect(await fotografar()).toEqual(antes);
    const [igor, joao] = await banco.query<{ senha_hash: string }[]>(
      'SELECT senha_hash FROM usuario ORDER BY id',
    );
    expect(await conferirSenha('123', igor.senha_hash)).toBe(true);
    expect(await conferirSenha('çá 😀', joao.senha_hash)).toBe(true);
    expect(await conferirSenha('123', joao.senha_hash)).toBe(false);
  });

  it('com e-mail repetido, avisa e não muda nada', async () => {
    await banco.query(
      `INSERT INTO usuario (nome, email, senha) VALUES ('Outro', 'IGOR@gmail.com', 'abc')`,
    );
    await expect(banco.runMigrations()).rejects.toThrow('repetido');
    const senhas = await banco.query<{ senha: string }[]>(
      'SELECT senha FROM usuario WHERE id = 1',
    );
    expect(senhas).toEqual([{ senha: '123' }]);
  });
});
