import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type Perfil = 'funcionario' | 'administrador';

@Entity('usuario', { schema: 'public' })
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nome: string;

  /** Único sem diferenciar maiúsculas nem espaços nas pontas: índice `UQ_usuario_email`, na migration. */
  @Column()
  email: string;

  /** Fora das consultas por padrão. Quem precisa conferir a senha pede a coluna. */
  @Column({ name: 'senha_hash', select: false })
  senhaHash: string;

  @Column({ type: 'varchar', default: 'funcionario' })
  perfil: Perfil;

  /** Conta desativada não entra, e as sessões que ela tinha deixam de valer. */
  @Column({ default: true })
  ativo: boolean;
}
