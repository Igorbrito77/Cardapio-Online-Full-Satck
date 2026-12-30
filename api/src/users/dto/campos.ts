import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  NotContains,
  ValidateBy,
  type ValidationOptions,
} from 'class-validator';

const aparar = () =>
  Transform(({ value }: TransformFnParams): unknown =>
    typeof value === 'string' ? value.trim() : value,
  );

/** Conta como o Postgres. O `MaxLength` ignora caracteres invisíveis, e o texto não caberia na coluna. */
const CabeNaColuna = (maximo: number, opcoes: ValidationOptions) =>
  ValidateBy(
    {
      name: 'cabeNaColuna',
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && [...valor].length <= maximo,
      },
    },
    opcoes,
  );

// A primeira regra que falhar dá a mensagem, na ordem em que aparecem aqui.
export const CampoNome = () =>
  applyDecorators(
    ApiProperty({ example: 'Ana', maxLength: 250 }),
    aparar(),
    IsString({ message: 'Informe o nome.' }),
    IsNotEmpty({ message: 'Informe o nome.' }),
    CabeNaColuna(250, { message: 'O nome tem no máximo 250 caracteres.' }),
    NotContains('\0', { message: 'O nome é inválido.' }), // o Postgres não aceita esse caractere
  );

export const CampoEmail = () =>
  applyDecorators(
    ApiProperty({ example: 'ana@gmail.com', maxLength: 50 }),
    aparar(),
    IsString({ message: 'Informe o e-mail.' }),
    IsNotEmpty({ message: 'Informe o e-mail.' }),
    CabeNaColuna(50, { message: 'O e-mail tem no máximo 50 caracteres.' }),
    IsEmail({}, { message: 'O e-mail é inválido.' }),
  );

/** Senha que vai ser gravada. A do login não passa por aqui: as contas de exemplo têm senha mais curta. */
export const CampoSenhaNova = () =>
  applyDecorators(
    ApiProperty({ example: 'arroz-e-feijao', minLength: 8, maxLength: 200 }),
    IsString({ message: 'Informe a senha.' }),
    IsNotEmpty({ message: 'Informe a senha.' }),
    MinLength(8, { message: 'A senha nova tem no mínimo 8 caracteres.' }),
    MaxLength(200, { message: 'A senha tem no máximo 200 caracteres.' }),
  );
