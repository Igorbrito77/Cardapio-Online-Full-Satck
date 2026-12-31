import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pedido', { schema: 'public' })
export class Pedido {
  @PrimaryGeneratedColumn()
  id: number;

  /** Com o ano, forma o número do pedido: 7 e 2026 são o 007/2026. O par não se repete: `UQ_pedido_numero`. */
  @Column()
  sequencial: number;

  /** Ano da data do pedido no horário de Brasília. */
  @Column()
  ano: number;

  @Column()
  usuario_id: number;

  /** Em UTC, sem fuso. Para saber o dia, use `comum/dia.ts`. */
  @Column()
  data: Date;
}
