import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlimentoModule } from './alimento/alimento.module';
import { opcoesDoBanco } from './database/opcoes';
import { PedidoModule } from './pedido/pedido.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: opcoesDoBanco }),
    AlimentoModule,
    PedidoModule,
    UsersModule,
  ],
})
export class AppModule {}
