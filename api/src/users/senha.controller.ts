import { Body, Controller, HttpCode, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { lerToken } from '../sessao/cookie';
import { SemSessao } from '../sessao/sessao.erros';
import { UsuarioLogado } from '../sessao/sessao.guard';
import { TrocarSenhaDto } from './dto/trocar-senha.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@Controller('senha')
export class SenhaController {
  constructor(private readonly usersService: UsersService) {}

  @Put()
  @HttpCode(204)
  @ApiOperation({ summary: 'Trocar a própria senha' })
  @ApiResponse({
    status: 204,
    description: 'Senha trocada. As outras sessões da pessoa foram encerradas.',
  })
  @ApiResponse({
    status: 400,
    description: 'Senha atual errada, ou senha nova inválida.',
  })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  async trocar(
    @UsuarioLogado() usuario: User,
    @Body() dados: TrocarSenhaDto,
    @Req() req: Request,
  ): Promise<void> {
    const token = lerToken(req);
    if (!token) throw new SemSessao();
    await this.usersService.trocarSenha(usuario.id, token, dados);
  }
}
