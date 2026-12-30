import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SoAdministrador } from '../sessao/sessao.guard';
import {
  CriarFuncionarioDto,
  EditarFuncionarioDto,
  IdDoFuncionarioDto,
  SituacaoDto,
} from './dto/funcionario.dto';
import { type Funcionario, UsersService } from './users.service';

@Controller('funcionario')
@SoAdministrador()
@ApiResponse({ status: 401, description: 'Sem sessão, ou sessão vencida.' })
@ApiResponse({ status: 403, description: 'Quem entrou não é administrador.' })
export class FuncionarioController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Listar as contas de funcionário' })
  @ApiResponse({
    status: 200,
    description: '[{ id, nome, email, ativo }], por nome. Até 500 contas.',
  })
  listar(): Promise<Funcionario[]> {
    return this.usersService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar uma conta de funcionário' })
  @ApiResponse({ status: 200, description: '{ id, nome, email, ativo }' })
  @ApiResponse({ status: 400, description: 'O id é inválido.' })
  @ApiResponse({ status: 404, description: 'Não é conta de funcionário.' })
  buscar(@Param() { id }: IdDoFuncionarioDto): Promise<Funcionario> {
    return this.usersService.buscar(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastrar um funcionário' })
  @ApiResponse({ status: 201, description: '{ id, nome, email, ativo }' })
  @ApiResponse({ status: 400, description: 'Dados inválidos, com o motivo.' })
  @ApiResponse({ status: 409, description: 'E-mail em uso.' })
  criar(@Body() dados: CriarFuncionarioDto): Promise<Funcionario> {
    return this.usersService.criar(dados);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Editar um funcionário. Senha nova encerra as sessões dele',
  })
  @ApiResponse({ status: 200, description: '{ id, nome, email, ativo }' })
  @ApiResponse({ status: 400, description: 'Dados inválidos, com o motivo.' })
  @ApiResponse({ status: 404, description: 'Não é conta de funcionário.' })
  @ApiResponse({ status: 409, description: 'E-mail em uso.' })
  editar(
    @Param() { id }: IdDoFuncionarioDto,
    @Body() dados: EditarFuncionarioDto,
  ): Promise<Funcionario> {
    return this.usersService.editar(id, dados);
  }

  @Put(':id/ativo')
  @ApiOperation({ summary: 'Desativar ou reativar um funcionário' })
  @ApiResponse({ status: 200, description: '{ id, nome, email, ativo }' })
  @ApiResponse({ status: 400, description: 'Dados inválidos, com o motivo.' })
  @ApiResponse({ status: 404, description: 'Não é conta de funcionário.' })
  mudarSituacao(
    @Param() { id }: IdDoFuncionarioDto,
    @Body() { ativo }: SituacaoDto,
  ): Promise<Funcionario> {
    return this.usersService.mudarSituacao(id, ativo);
  }
}
