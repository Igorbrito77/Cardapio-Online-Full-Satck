import { ApiProperty } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CredenciaisDto {
  @ApiProperty({ example: 'igor@gmail.com', maxLength: 50 })
  @Transform(({ value }: TransformFnParams): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @MaxLength(50, { message: 'O e-mail tem no máximo 50 caracteres.' })
  @IsNotEmpty({ message: 'Informe o e-mail.' })
  @IsString({ message: 'Informe o e-mail.' })
  email: string;

  @ApiProperty({ example: '123', maxLength: 200 })
  @MaxLength(200, { message: 'A senha tem no máximo 200 caracteres.' })
  @IsNotEmpty({ message: 'Informe a senha.' })
  @IsString({ message: 'Informe a senha.' })
  senha: string;
}
