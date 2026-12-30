import { HttpStatus } from '@nestjs/common';
import { ErroDaApi } from '../comum/erros';

export class PedidoInvalido extends ErroDaApi {
  constructor(message: string) {
    super(HttpStatus.BAD_REQUEST, 'PEDIDO_INVALIDO', message);
  }
}

export class JaPediuHoje extends ErroDaApi {
  constructor(numero: string) {
    super(
      HttpStatus.CONFLICT,
      'JA_PEDIU_HOJE',
      `Você já fez o pedido de hoje: nº ${numero}.`,
    );
  }
}
