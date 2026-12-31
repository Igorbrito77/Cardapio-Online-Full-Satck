import { DataSource } from 'typeorm';
import { FotosDoProjeto1798600200000 } from '../src/database/migrations/1798600200000-FotosDoProjeto';
import { opcoesDoBanco } from '../src/database/opcoes';
import { conferirSenha } from '../src/users/senha';
import { criarBanco } from './apoio';

/** Um banco como o dos dados iniciais, sem migration nenhuma, criado à parte dentro do `db-teste`. */
describe('Migrations (e2e)', () => {
  const NOME = 'migracao_teste';
  let banco: DataSource;

  beforeEach(async () => {
    await criarBanco(NOME);
    banco = await new DataSource({
      ...opcoesDoBanco(),
      database: NOME,
      migrationsRun: false,
      logging: false,
    }).initialize();
  });
  afterEach(() => banco.destroy());

  it('CA12: as senhas continuam valendo e os pedidos continuam iguais', async () => {
    await banco.query(
      `INSERT INTO pedido (data, usuario_id) VALUES ('2025-08-01 12:00', 1), ('2025-08-02 12:00', 2)`,
    );
    await banco.query(
      `INSERT INTO pedido_alimento (pedido_id, alimento_id) VALUES (1, 2), (1, 5), (2, 9)`,
    );
    await banco.query(`UPDATE usuario SET senha = 'çá 😀' WHERE id = 2`);
    // Só o que já existia: a última migration acrescenta os pedidos de exemplo.
    const fotografar = async () => ({
      pedidos: await banco.query<unknown>(
        'SELECT id, data, usuario_id FROM pedido WHERE id <= 2 ORDER BY id',
      ),
      itens: await banco.query<unknown>(
        'SELECT * FROM pedido_alimento WHERE id <= 3 ORDER BY id',
      ),
      usuarios: await banco.query<unknown>(
        'SELECT id, nome, email FROM usuario WHERE id <= 5 ORDER BY id',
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

  it('FotosDoProjeto troca as 16 fotos, respeita a que foi mudada e tem volta', async () => {
    const fotos = () =>
      banco.query<{ id: number; url: string }[]>(
        'SELECT id, url FROM alimento ORDER BY id',
      );
    await banco.query(`UPDATE alimento SET url = 'https://minha' WHERE id = 3`);
    const antes = await fotos();

    await banco.runMigrations();
    const depois = await fotos();
    expect(depois).toHaveLength(16);
    expect(depois.filter(({ url }) => !url.startsWith('/fotos/'))).toEqual([
      { id: 3, url: 'https://minha' },
    ]);

    // As que vieram depois não têm volta, então a de fotos é desfeita à parte.
    const consulta = banco.createQueryRunner();
    await new FotosDoProjeto1798600200000().down(consulta);
    await consulta.release();
    expect(await fotos()).toEqual(antes);
  });

  it('003 CA01: as cinco contas viram funcionário, e nasce o administrador', async () => {
    await banco.runMigrations();
    const usuarios = await banco.query<
      { email: string; perfil: string; ativo: boolean; senha_hash: string }[]
    >('SELECT email, perfil, ativo, senha_hash FROM usuario ORDER BY id');

    expect(usuarios.map(({ email, perfil }) => [email, perfil])).toEqual([
      ['igor@gmail.com', 'funcionario'],
      ['joao@gmail.com', 'funcionario'],
      ['maria@gmail.com', 'funcionario'],
      ['melissa@gmail.com', 'funcionario'],
      ['caio@gmail.com', 'funcionario'],
      ['admin@gmail.com', 'administrador'],
    ]);
    for (const { ativo, senha_hash } of usuarios) {
      expect(ativo).toBe(true);
      expect(await conferirSenha('123', senha_hash)).toBe(true);
    }
  });

  it('003: se o e-mail do administrador já existe, avisa e não muda nada', async () => {
    await banco.query(
      `INSERT INTO usuario (nome, email, senha) VALUES ('Outro', ' Admin@gmail.com', 'abc')`,
    );
    await expect(banco.runMigrations()).rejects.toThrow('admin@gmail.com');
    const colunas = await banco.query<unknown[]>(
      `SELECT 1 FROM information_schema.columns WHERE table_name = 'usuario' AND column_name = 'perfil'`,
    );
    expect(colunas).toEqual([]);
  });

  it('003 CA19 e CA31: renumera por data dentro do ano de Brasília, e a contagem continua', async () => {
    await banco.query(`
      INSERT INTO pedido (id, numero, data, usuario_id) VALUES
        (3, 30, '2026-12-29 21:05', 1),
        (5, 50, '2026-12-30 02:18', 1), -- 29/12 em Brasília, como o anterior
        (6, 60, '2026-12-28 15:12', 2),
        (7, 70, '2027-01-01 02:59', 2), -- 31/12/2026, 23h59
        (8, 80, '2027-01-01 03:00', 3);
      SELECT setval('pedido_id_seq', 8);
    `);
    await banco.runMigrations();

    const pedidos = await banco.query<
      { id: number; sequencial: number; ano: number }[]
    >(
      'SELECT id, sequencial, ano FROM pedido WHERE id <= 8 ORDER BY ano, sequencial',
    );
    expect(
      pedidos.map(({ id, sequencial, ano }) => [id, sequencial, ano]),
    ).toEqual([
      [6, 1, 2026],
      [3, 2, 2026],
      [5, 3, 2026],
      [7, 4, 2026],
      [8, 1, 2027],
    ]);
    expect(
      await banco.query(
        'SELECT ano, ultimo FROM numeracao_pedido WHERE ano > 2025 ORDER BY 1',
      ),
    ).toEqual([
      { ano: 2026, ultimo: 4 },
      { ano: 2027, ultimo: 1 },
    ]);
    await expect(
      banco.query(
        `INSERT INTO pedido (data, usuario_id, sequencial, ano) VALUES (now(), 1, 4, 2026)`,
      ),
    ).rejects.toThrow('UQ_pedido_numero');
  });

  it('003 CA38: os pedidos de exemplo seguem as regras e continuam a numeração de 2025', async () => {
    await banco.query(
      `INSERT INTO pedido (data, usuario_id) VALUES ('2025-12-29 15:00', 1)`,
    );
    await banco.runMigrations();

    const porPessoa = await banco.query<{ nome: string; total: number }[]>(`
      SELECT u.nome, count(*)::int AS total
      FROM pedido p JOIN usuario u ON u.id = p.usuario_id
      GROUP BY u.id ORDER BY u.id
    `);
    expect(porPessoa).toEqual([
      { nome: 'Igor', total: 24 }, // com o que ele já tinha
      { nome: 'João', total: 12 },
      { nome: 'Maria', total: 14 },
      { nome: 'Melissa', total: 4 },
      { nome: 'Caio', total: 2 },
    ]);

    const [numeros] = await banco.query<object[]>(`
      SELECT min(sequencial) AS primeiro, max(sequencial) AS ultimo, count(*)::int AS total,
             (SELECT json_agg(n) FROM numeracao_pedido n) AS contagem
      FROM pedido
    `);
    expect(numeros).toEqual({
      primeiro: 1,
      ultimo: 56,
      total: 56,
      contagem: [{ ano: 2025, ultimo: 56 }],
    });

    const dias = await banco.query<{ dia: string }[]>(`
      SELECT (data AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::date AS dia
      FROM pedido GROUP BY usuario_id, 1 HAVING count(*) > 1
    `);
    expect(dias).toEqual([]);

    // O pedido 1 é o que já existia, inserido sem itens.
    const foraDaRegra = await banco.query<unknown[]>(`
      SELECT p.id FROM pedido p
      LEFT JOIN pedido_alimento pa ON pa.pedido_id = p.id
      LEFT JOIN alimento a ON a.id = pa.alimento_id
      LEFT JOIN categoria c ON c.id = a.categoria_id
      WHERE p.id > 1
      GROUP BY p.id
      HAVING count(pa.id) = 0
        OR count(pa.id) <> count(DISTINCT pa.alimento_id)
        OR count(*) FILTER (WHERE c.nome = 'Proteína') > 1
        OR count(*) FILTER (WHERE c.nome = 'Bebida') > 1
        OR count(*) FILTER (WHERE c.nome = 'Sobremesa') > 1
    `);
    expect(foraDaRegra).toEqual([]);
  });
});
