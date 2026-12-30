import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  Max,
  Min,
} from 'class-validator';

const MAIOR_ID = 2 ** 31 - 1; // limite do int4 do Postgres

export class CreatePedidoDto {
  @ApiProperty({ type: [Number], example: [5, 1, 9], maxItems: 50 })
  @Max(MAIOR_ID, { each: true, message: 'Há um item inválido no pedido.' })
  @Min(1, { each: true, message: 'Há um item inválido no pedido.' })
  @IsInt({ each: true, message: 'Há um item inválido no pedido.' })
  @ArrayUnique({ message: 'O mesmo item não pode se repetir no pedido.' })
  @ArrayMaxSize(50, { message: 'O pedido tem no máximo 50 itens.' })
  @ArrayNotEmpty({ message: 'Escolha pelo menos um item.' })
  @IsArray({ message: 'Escolha pelo menos um item.' })
  alimento_ids: number[];
}
