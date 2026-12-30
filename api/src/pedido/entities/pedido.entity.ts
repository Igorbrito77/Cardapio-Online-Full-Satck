import { Column, Entity, Generated, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pedido', { schema: 'public' })
export class Pedido {
  @PrimaryGeneratedColumn()
  id: number;

  /** Sequencial, único para todos os usuários. Quem numera é o banco. */
  @Column()
  @Generated('increment')
  numero: number;

  @Column()
  usuario_id: number;

  @Column()
  data: Date;
}
