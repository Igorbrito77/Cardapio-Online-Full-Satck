import { Module } from '@nestjs/common';
import { PedidoController } from './pedido.controller';
import { PedidoService } from './pedido.service';

@Module({
  providers: [PedidoService],
  controllers: [PedidoController],
})
export class PedidoModule {}
