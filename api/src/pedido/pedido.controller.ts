import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PaginaDto } from '../comum/paginacao';
import { SoAdministrador, UsuarioLogado } from '../sessao/sessao.guard';
import { User } from '../users/entities/user.entity';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import {
  type Historico,
  PedidoService,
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
  @ApiOperation({
    summary: 'Listar os pedidos de quem está logado, 10 por página',
  })
  @ApiResponse({
    status: 200,
    description:
      '{ itens: [{ id, numero, data, alimentos }], total, pagina, paginas, pedido_de_hoje }, do mais recente ao mais antigo. O número já vem escrito, como 007/2026. `pedido_de_hoje` é o número do pedido que a pessoa já fez hoje, em Brasília, ou null. Página maior que a última devolve a última.',
  })
  @ApiResponse({ status: 400, description: 'A página é inválida.' })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  listar(
    @UsuarioLogado() usuario: User,
    @Query() { pagina }: PaginaDto,
  ): Promise<Historico> {
    return this.pedidoService.listar(usuario.id, pagina);
  }

  @Get('hoje')
  @ApiOperation({ summary: 'Dizer se quem está logado já pediu hoje' })
  @ApiResponse({
    status: 200,
    description:
      '{ numero } do pedido feito hoje, no horário de Brasília, ou { numero: null }.',
  })
  @ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
  async consultarHoje(
    @UsuarioLogado() usuario: User,
  ): Promise<{ numero: string | null }> {
    return { numero: await this.pedidoService.numeroDeHoje(usuario.id) };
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
