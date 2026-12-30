import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { type Perfil, User } from '../users/entities/user.entity';
import { apagarToken, gravarToken, lerToken } from './cookie';
import { CredenciaisDto } from './dto/credenciais.dto';
import { Publico, UsuarioLogado } from './sessao.guard';
import { SessaoService } from './sessao.service';

/** O `id` só serve para a tela perceber que o usuário mudou. A API nunca o aceita de volta. */
interface QuemEntrou {
  id: number;
  nome: string;
  perfil: Perfil;
}

@Controller('sessao')
export class SessaoController {
  constructor(private readonly sessaoService: SessaoService) {}

  @Post()
  @Publico()
  @HttpCode(200)
  @ApiOperation({ summary: 'Entrar com e-mail e senha' })
  @ApiResponse({
    status: 200,
    description: '{ id, nome, perfil } e o cookie da sessão.',
  })
  @ApiResponse({ status: 400, description: 'Falta o e-mail ou a senha.' })
  @ApiResponse({ status: 401, description: 'E-mail ou senha inválidos.' })
  async entrar(
    @Body() credenciais: CredenciaisDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<QuemEntrou> {
    const { usuario, token } = await this.sessaoService.entrar(credenciais);
    // Trocar de conta no mesmo navegador não deixa a sessão anterior valendo.
    const anterior = lerToken(req);
    if (anterior) await this.sessaoService.sair(anterior);
    gravarToken(res, token);
    return apresentar(usuario);
  }

  @Get()
  @ApiOperation({ summary: 'Quem está logado' })
  @ApiResponse({ status: 200, description: '{ id, nome, perfil }' })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  atual(@UsuarioLogado() usuario: User): QuemEntrou {
    return apresentar(usuario);
  }

  @Delete()
  @Publico()
  @HttpCode(204)
  @ApiOperation({ summary: 'Sair' })
  @ApiResponse({ status: 204, description: 'A sessão deixou de valer.' })
  async sair(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token = lerToken(req);
    if (token) await this.sessaoService.sair(token);
    apagarToken(res);
  }
}

function apresentar({ id, nome, perfil }: User): QuemEntrou {
  return { id, nome, perfil };
}
