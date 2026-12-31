import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type, type TransformFnParams } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { CampoEmail, CampoNome, CampoSenhaNova } from './campos';

const MAIOR_ID = 2 ** 31 - 1; // limite do int4 do Postgres

export class IdDoFuncionarioDto {
  @ApiProperty({ example: 2 })
  @Max(MAIOR_ID, { message: 'O funcionário é inválido.' })
  @Min(1, { message: 'O funcionário é inválido.' })
  @IsInt({ message: 'O funcionário é inválido.' })
  @Type(() => Number)
  id: number;
}

// Sem perfil: conta criada ou editada por aqui é sempre de funcionário.
export class CriarFuncionarioDto {
  @CampoNome()
  nome: string;

  @CampoEmail()
  email: string;

  @CampoSenhaNova()
  senha: string;
}

export class EditarFuncionarioDto {
  @CampoNome()
  nome: string;

  @CampoEmail()
  email: string;

  @CampoSenhaNova()
  @ApiPropertyOptional({ description: 'Em branco, a senha atual continua.' })
  @Transform(({ value }: TransformFnParams): unknown =>
    value === '' ? undefined : value,
  )
  @IsOptional()
  senha?: string;
}

export class SituacaoDto {
  @ApiProperty({ example: false })
  @IsBoolean({ message: 'Informe se a conta fica ativa.' })
  ativo: boolean;
}
