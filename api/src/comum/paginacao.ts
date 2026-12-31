import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/** Vale para toda lista. É fixo aqui, e não um parâmetro, para ninguém pedir a tabela inteira de uma vez. */
export const POR_PAGINA = 10;

export class PaginaDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @Min(1, { message: 'A página é inválida.' })
  @IsInt({ message: 'A página é inválida.' })
  @Type(() => Number)
  pagina: number = 1;
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  paginas: number;
}

/** Busca só os itens da página pedida. Se ela passa da última, devolve a última. */
export async function paginar<T>(
  pedida: number,
  total: number,
  buscar: (corte: { skip: number; take: number }) => Promise<T[]>,
): Promise<Pagina<T>> {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pagina = Math.min(pedida, paginas);
  const itens = await buscar({
    skip: (pagina - 1) * POR_PAGINA,
    take: POR_PAGINA,
  });
  return { itens, total, pagina, paginas };
}
