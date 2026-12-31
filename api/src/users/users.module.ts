import { Module } from '@nestjs/common';
import { FuncionarioController } from './funcionario.controller';
import { SenhaController } from './senha.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [FuncionarioController, SenhaController],
  providers: [UsersService],
})
export class UsersModule {}
