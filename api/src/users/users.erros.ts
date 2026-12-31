import { HttpStatus } from '@nestjs/common';
import { ErroDaApi } from '../comum/erros';

export class FuncionarioNaoEncontrado extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      'FUNCIONARIO_NAO_ENCONTRADO',
      'Funcionário não encontrado.',
    );
  }
}

export class EmailEmUso extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      'EMAIL_EM_USO',
      'Este e-mail já está em uso por outra conta.',
    );
  }
}

export class SenhaAtualIncorreta extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      'SENHA_ATUAL_INCORRETA',
      'A senha atual está errada.',
    );
  }
}
