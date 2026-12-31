import { HttpStatus } from '@nestjs/common';
import { ErroDaApi } from '../comum/erros';

export class CredenciaisInvalidas extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      'CREDENCIAIS_INVALIDAS',
      'E-mail ou senha inválidos.',
    );
  }
}

export class SemSessao extends ErroDaApi {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, 'SEM_SESSAO', 'Entre para continuar.');
  }
}

export class SemPermissao extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      'SEM_PERMISSAO',
      'Só o administrador pode fazer isso.',
    );
  }
}

export class SessaoVencida extends ErroDaApi {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      'SESSAO_VENCIDA',
      'Sua sessão terminou. Entre de novo para continuar.',
    );
  }
}
