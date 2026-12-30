import type { MigrationInterface, QueryRunner } from 'typeorm';
import { gerarHash } from '../../users/senha';

/** Troca as senhas em texto puro pelo hash, impede e-mail repetido e cria a tabela de sessões (spec 001). */
export class ProtegeAcesso1798594108000 implements MigrationInterface {
  name = 'ProtegeAcesso1798594108000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const repetidos = (await queryRunner.query(
      `SELECT lower(trim(email)) AS email FROM usuario GROUP BY 1 HAVING count(*) > 1`,
    )) as { email: string }[];
    if (repetidos.length) {
      throw new Error(
        `Há ${repetidos.length} e-mail(s) repetido(s) em "usuario". Corrija antes de atualizar.`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE usuario RENAME COLUMN senha TO senha_hash`,
    );
    const usuarios = (await queryRunner.query(
      `SELECT id, senha_hash AS senha FROM usuario`,
    )) as { id: number; senha: string }[];
    for (const { id, senha } of usuarios) {
      await queryRunner.query(
        `UPDATE usuario SET senha_hash = $1 WHERE id = $2`,
        [await gerarHash(senha), id],
      );
    }

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_usuario_email" ON usuario (lower(trim(email)))`,
    );
    await queryRunner.query(`
      CREATE TABLE sessao (
        token_hash varchar(64) NOT NULL,
        usuario_id int4 NOT NULL REFERENCES usuario(id),
        expira_em timestamptz NOT NULL,
        PRIMARY KEY (token_hash)
      )
    `);
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error('Hash não vira senha de novo. Para voltar, restaure o backup.'),
    );
  }
}
