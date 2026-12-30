import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Quantos pedidos cada funcionário de exemplo ganha. Mais de 10 já ocupam a segunda página da lista. */
const PEDIDOS = {
  'igor@gmail.com': 23,
  'maria@gmail.com': 14,
  'joao@gmail.com': 12,
  'melissa@gmail.com': 4,
  'caio@gmail.com': 2,
};

/**
 * Pedidos antigos para os funcionários de exemplo (spec 003, RN38). Só inclui: nada do que já existe muda. São todos de
 * 2025, que tem numeração própria, para o próximo número do ano atual continuar o mesmo.
 */
export class PedidosDeExemplo1798657200000 implements MigrationInterface {
  name = 'PedidosDeExemplo1798657200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Os dias úteis mais recentes de cada um, sem os feriados nem os dias em que a pessoa já tinha pedido. A hora é a do
    // almoço, das 11h às 12h59 de Brasília, gravada em UTC.
    await queryRunner.query(
      `
      WITH dia_util AS (
        SELECT dia::date AS dia
        FROM generate_series(timestamp '2025-11-03', timestamp '2025-12-30', interval '1 day') AS dia
        WHERE extract(isodow FROM dia) <= 5 AND dia::date NOT IN ('2025-11-20', '2025-12-25')
      ), livre AS (
        SELECT u.id AS usuario_id, exemplo.quantos::int AS quantos, dia,
               row_number() OVER (PARTITION BY u.id ORDER BY dia DESC) AS posicao
        FROM json_each_text($1::json) AS exemplo (email, quantos)
        JOIN usuario u ON u.email = exemplo.email
        CROSS JOIN dia_util
        WHERE NOT EXISTS (
          SELECT 1 FROM pedido p
          WHERE p.usuario_id = u.id
            AND (p.data AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::date = dia
        )
      ), novo AS (
        SELECT usuario_id, dia + time '14:00' + interval '1 minute' * ((usuario_id * 37 + extract(day FROM dia) * 17) % 120) AS data
        FROM livre
        WHERE posicao <= quantos
      ), pedido_novo AS (
        INSERT INTO pedido (data, usuario_id, sequencial, ano)
        SELECT data, usuario_id,
               coalesce((SELECT ultimo FROM numeracao_pedido WHERE ano = 2025), 0) + row_number() OVER (ORDER BY data, usuario_id),
               2025
        FROM novo
        RETURNING id, sequencial
      ), cardapio AS (
        SELECT a.id, a.categoria_id, c.nome = 'Acompanhamento' AS acompanha,
               row_number() OVER (PARTITION BY a.categoria_id ORDER BY a.id) - 1 AS posicao,
               count(*) OVER (PARTITION BY a.categoria_id) AS total
        FROM alimento a
        JOIN categoria c ON c.id = a.categoria_id
      )
      -- De um a três acompanhamentos e, das outras categorias, um item ou nenhum. O sequencial varia a escolha.
      INSERT INTO pedido_alimento (pedido_id, alimento_id)
      SELECT p.id, a.id
      FROM pedido_novo p
      JOIN cardapio a ON CASE WHEN a.acompanha
        THEN a.posicao <= p.sequencial % 3
        ELSE a.posicao = (p.sequencial / a.categoria_id) % (a.total + 1)
      END
      ORDER BY p.id, a.id
      `,
      [JSON.stringify(PEDIDOS)],
    );
    await queryRunner.query(`
      INSERT INTO numeracao_pedido (ano, ultimo)
      SELECT ano, max(sequencial) FROM pedido WHERE ano = 2025 GROUP BY ano
      ON CONFLICT (ano) DO UPDATE SET ultimo = excluded.ultimo
    `);
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'Não dá para separar os pedidos de exemplo dos outros. Para voltar, restaure o backup.',
      ),
    );
  }
}
