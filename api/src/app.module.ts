import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlimentoModule } from './alimento/alimento.module';
import { FiltroDeErros } from './comum/erros';
import { validacao } from './comum/validacao';
import { opcoesDoBanco } from './database/opcoes';
import { PedidoModule } from './pedido/pedido.module';
import { SessaoModule } from './sessao/sessao.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: opcoesDoBanco }),
    AlimentoModule,
    PedidoModule,
    SessaoModule,
    UsersModule,
  ],
  providers: [
    { provide: APP_PIPE, useValue: validacao },
    { provide: APP_FILTER, useClass: FiltroDeErros },
  ],
})
export class AppModule {}
