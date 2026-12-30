import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CampoSenhaNova } from './campos';

export class TrocarSenhaDto {
  @ApiProperty({ example: '123', maxLength: 200 })
  @MaxLength(200, { message: 'A senha tem no máximo 200 caracteres.' })
  @IsNotEmpty({ message: 'Informe a senha atual.' })
  @IsString({ message: 'Informe a senha atual.' })
  senha_atual: string;

  @CampoSenhaNova()
  senha_nova: string;
}
