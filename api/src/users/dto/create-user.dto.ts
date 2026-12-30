import { ApiProperty } from '@nestjs/swagger';

import { IsString } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ type: String })
  @IsString()
  nome: string;

  @ApiProperty({ type: String })
  @IsString()
  email: string;
}
