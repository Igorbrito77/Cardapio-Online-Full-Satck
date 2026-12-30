import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * O número do pedido passa a ser sequencial dentro do ano, como 001/2026 (spec 003). Os pedidos que já existem são
 * renumerados por data. Também cria os índices das buscas por usuário, por dia e pelos itens de um pedido.
 */
export class NumeroPorAno1798653000000 implements MigrationInterface {
  name = 'NumeroPorAno1798653000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE pedido ADD COLUMN sequencial int4, ADD COLUMN ano int4`,
    );
    // O ano é o de Brasília: a coluna "data" está em UTC.
    await queryRunner.query(`
      UPDATE pedido SET ano = novo.ano, sequencial = novo.sequencial
      FROM (
        SELECT id, ano, row_number() OVER (PARTITION BY ano ORDER BY data, id) AS sequencial
        FROM (
          SELECT id, data,
                 extract(year FROM data AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::int4 AS ano
          FROM pedido
        ) AS com_ano
      ) AS novo
      WHERE novo.id = pedido.id
    `);
    await queryRunner.query(`
      ALTER TABLE pedido
        ALTER COLUMN sequencial SET NOT NULL,
        ALTER COLUMN ano SET NOT NULL,
        DROP COLUMN numero,
        ADD CONSTRAINT "UQ_pedido_numero" UNIQUE (ano, sequencial)
    `);

    await queryRunner.query(`
      CREATE TABLE numeracao_pedido (
        ano int4 NOT NULL,
        ultimo int4 NOT NULL,
        PRIMARY KEY (ano)
      )
    `);
    await queryRunner.query(
      `INSERT INTO numeracao_pedido (ano, ultimo) SELECT ano, max(sequencial) FROM pedido GROUP BY ano`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_pedido_usuario_data" ON pedido (usuario_id, data)`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_pedido_data" ON pedido (data)`);
    await queryRunner.query(
      `CREATE INDEX "IDX_pedido_alimento_pedido" ON pedido_alimento (pedido_id)`,
    );
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'Os números antigos não existem mais. Para voltar, restaure o backup.',
      ),
    );
  }
}
