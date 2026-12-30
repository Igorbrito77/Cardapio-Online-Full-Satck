import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { User } from '../users/entities/user.entity';
import { lerToken } from './cookie';
import { SemSessao, SessaoVencida } from './sessao.erros';
import { SessaoService } from './sessao.service';

const PUBLICO = 'publico';

type RequisicaoComSessao = Request & { usuario?: User };

/** Libera o endpoint para quem não entrou. Sem esta marca, todo endpoint exige sessão. */
export const Publico = () => SetMetadata(PUBLICO, true);

/** Quem fez o pedido. Só existe em endpoint que exige sessão. */
export const UsuarioLogado = createParamDecorator(
  (_dado: unknown, contexto: ExecutionContext): User => {
    const { usuario } = contexto
      .switchToHttp()
      .getRequest<RequisicaoComSessao>();
    if (!usuario) throw new SemSessao();
    return usuario;
  },
);

/** Registrado como APP_GUARD, então vale para toda a API. */
@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessaoService: SessaoService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const publico = this.reflector.getAllAndOverride<boolean | undefined>(
      PUBLICO,
      [contexto.getHandler(), contexto.getClass()],
    );
    if (publico) return true;

    const req = contexto.switchToHttp().getRequest<RequisicaoComSessao>();
    const token = lerToken(req);
    if (!token) throw new SemSessao();
    const usuario = await this.sessaoService.identificar(token);
    if (!usuario) throw new SessaoVencida();
    req.usuario = usuario;
    return true;
  }
}
