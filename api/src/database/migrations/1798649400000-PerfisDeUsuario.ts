import type { MigrationInterface, QueryRunner } from 'typeorm';
import { gerarHash } from '../../users/senha';

const EMAIL = 'admin@gmail.com';

/** Separa funcionário de administrador, permite desativar conta e cria o administrador de exemplo (spec 003). */
export class PerfisDeUsuario1798649400000 implements MigrationInterface {
  name = 'PerfisDeUsuario1798649400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const existentes = (await queryRunner.query(
      `SELECT id FROM usuario WHERE lower(trim(email)) = $1`,
      [EMAIL],
    )) as unknown[];
    if (existentes.length) {
      throw new Error(
        `Já existe um usuário com o e-mail ${EMAIL}, que é o do administrador de exemplo. Troque o e-mail dele antes de atualizar.`,
      );
    }

    await queryRunner.query(`
      ALTER TABLE usuario
        ADD COLUMN perfil varchar(20) NOT NULL DEFAULT 'funcionario',
        ADD COLUMN ativo boolean NOT NULL DEFAULT true,
        ADD CONSTRAINT "CK_usuario_perfil" CHECK (perfil IN ('funcionario', 'administrador'))
    `);
    await queryRunner.query(
      `INSERT INTO usuario (nome, email, senha_hash, perfil) VALUES ('Administrador', $1, $2, 'administrador')`,
      [EMAIL, await gerarHash('123')],
    );
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'Sem os perfis, o administrador viraria um usuário comum. Para voltar, restaure o backup.',
      ),
    );
  }
}
