import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UsuarioLogado } from '../sessao/sessao.guard';
import { User } from '../users/entities/user.entity';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { PedidoService, type PedidoDoHistorico } from './pedido.service';

@Controller('pedido')
export class PedidoController {
  constructor(private readonly pedidoService: PedidoService) {}

  @Post()
  @ApiOperation({ summary: 'Fazer um pedido para quem está logado' })
  @ApiResponse({
    status: 201,
    description: '{ id, numero } do pedido gravado.',
  })
  @ApiResponse({ status: 400, description: 'Pedido inválido, com o motivo.' })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  criar(
    @UsuarioLogado() usuario: User,
    @Body() { alimento_ids }: CreatePedidoDto,
  ): Promise<{ id: number; numero: number }> {
    return this.pedidoService.criar(usuario.id, alimento_ids);
  }

  @Get()
  @ApiOperation({ summary: 'Listar os pedidos de quem está logado' })
  @ApiResponse({ status: 200, description: 'Do mais recente ao mais antigo.' })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  listar(@UsuarioLogado() usuario: User): Promise<PedidoDoHistorico[]> {
    return this.pedidoService.listar(usuario.id);
  }
}
