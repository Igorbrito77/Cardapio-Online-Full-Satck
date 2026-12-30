import { HttpStatus } from '@nestjs/common';
import { ErroDaApi } from '../comum/erros';

export class PedidoInvalido extends ErroDaApi {
  constructor(message: string) {
    super(HttpStatus.BAD_REQUEST, 'PEDIDO_INVALIDO', message);
  }
}
