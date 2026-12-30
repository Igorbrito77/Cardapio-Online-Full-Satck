import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Sessao } from './entities/sessao.entity';
import { SessaoController } from './sessao.controller';
import { SessaoGuard } from './sessao.guard';
import { SessaoService } from './sessao.service';

@Module({
  imports: [TypeOrmModule.forFeature([Sessao, User])],
  controllers: [SessaoController],
  providers: [SessaoService, { provide: APP_GUARD, useClass: SessaoGuard }],
})
export class SessaoModule {}
