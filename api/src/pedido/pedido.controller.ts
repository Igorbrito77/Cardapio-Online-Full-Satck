import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SoAdministrador, UsuarioLogado } from '../sessao/sessao.guard';
import { User } from '../users/entities/user.entity';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import {
  PedidoService,
  type PedidoDoHistorico,
  type ResumoDoDia,
} from './pedido.service';

@Controller('pedido')
export class PedidoController {
  constructor(private readonly pedidoService: PedidoService) {}

  @Post()
  @ApiOperation({ summary: 'Fazer um pedido para quem está logado' })
  @ApiResponse({
    status: 201,
    description:
      '{ id, numero } do pedido gravado. O número já vem escrito: 007/2026.',
  })
  @ApiResponse({ status: 400, description: 'Pedido inválido, com o motivo.' })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  @ApiResponse({
    status: 409,
    description: 'A pessoa já fez o pedido de hoje.',
  })
  criar(
    @UsuarioLogado() usuario: User,
    @Body() { alimento_ids }: CreatePedidoDto,
  ): Promise<{ id: number; numero: string }> {
    return this.pedidoService.criar(usuario.id, alimento_ids);
  }

  @Get()
  @ApiOperation({ summary: 'Listar os pedidos de quem está logado' })
  @ApiResponse({
    status: 200,
    description:
      '[{ id, numero, data, de_hoje, alimentos }], do mais recente ao mais antigo. `numero` já vem escrito, como 007/2026, e `de_hoje` segue o horário de Brasília.',
  })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  listar(@UsuarioLogado() usuario: User): Promise<PedidoDoHistorico[]> {
    return this.pedidoService.listar(usuario.id);
  }

  @Get('resumo-do-dia')
  @SoAdministrador()
  @ApiOperation({ summary: 'Somar o que foi pedido hoje, sem dizer por quem' })
  @ApiResponse({
    status: 200,
    description:
      '{ data, total_pedidos, itens: [{ nome, categoria, quantidade }] }',
  })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  @ApiResponse({ status: 403, description: 'Quem entrou não é administrador.' })
  resumirDia(): Promise<ResumoDoDia> {
    return this.pedidoService.resumirDia();
  }
}
