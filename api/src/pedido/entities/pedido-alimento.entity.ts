import { Alimento } from '../../alimento/entities/alimento.entity';
import { Entity, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Pedido } from './pedido.entity';

@Entity('pedido_alimento', { schema: 'public' })
export class PedidoAlimento {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Alimento, (alimento) => alimento.id)
  @JoinColumn({ name: 'alimento_id' })
  alimento: Alimento;

  @ManyToOne(() => Pedido, (pedido) => pedido.id)
  @JoinColumn({ name: 'pedido_id' })
  pedido: Pedido;
}
