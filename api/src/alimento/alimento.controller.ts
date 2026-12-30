import { Controller, Get } from '@nestjs/common';
import { AlimentoService } from './alimento.service';
import { Publico } from '../sessao/sessao.guard';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('alimento')
export class AlimentoController {
  constructor(private readonly alimentoService: AlimentoService) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Listar todos os alimentos' })
  @ApiResponse({
    status: 200,
    description: 'Lista de alimentos retornada com sucesso.',
  })
  async findAll() {
    return await this.alimentoService.findAll();
  }
}
