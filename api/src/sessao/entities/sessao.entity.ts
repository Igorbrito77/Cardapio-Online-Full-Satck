import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('sessao', { schema: 'public' })
export class Sessao {
  /** O token em si só existe no cookie. */
  @PrimaryColumn({ name: 'token_hash', length: 64 })
  tokenHash: string;

  @Column({ name: 'usuario_id' })
  usuarioId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'usuario_id' })
  usuario: User;

  @Column({ name: 'expira_em', type: 'timestamptz' })
  expiraEm: Date;
}
