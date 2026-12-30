import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

/** Erro previsto, com um código para o front e um texto pronto para a tela. */
export class ErroDaApi extends HttpException {
  constructor(status: HttpStatus, codigo: string, message: string) {
    super({ statusCode: status, codigo, message }, status);
  }
}

export class DadosInvalidos extends ErroDaApi {
  constructor(message: string) {
    super(HttpStatus.BAD_REQUEST, 'DADOS_INVALIDOS', message);
  }
}

/** Todo erro sai como `{ statusCode, codigo, message }`, inclusive os que o próprio Nest lança. */
@Catch()
export class FiltroDeErros implements ExceptionFilter {
  private readonly logger = new Logger(FiltroDeErros.name);

  catch(erro: unknown, host: ArgumentsHost): void {
    const conhecido = this.traduzir(erro);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(conhecido.getStatus())
      .json(conhecido.getResponse());
  }

  private traduzir(erro: unknown): ErroDaApi {
    if (erro instanceof ErroDaApi) return erro;
    const status = lerStatus(erro);
    if (status === 404) {
      return new ErroDaApi(404, 'NAO_ENCONTRADO', 'Endereço não encontrado.');
    }
    if (status < 500) {
      return new ErroDaApi(status, 'DADOS_INVALIDOS', 'Dados inválidos.');
    }
    // Só a pilha: o objeto do erro do banco traz junto os parâmetros da consulta.
    this.logger.error(erro instanceof Error ? erro.stack : 'Erro desconhecido');
    return new ErroDaApi(
      500,
      'ERRO_INTERNO',
      'Algo deu errado do nosso lado. Tente de novo.',
    );
  }
}

/** O leitor do corpo da requisição lança erros próprios, com `status`, como o 413 de corpo grande demais. */
function lerStatus(erro: unknown): number {
  if (erro instanceof HttpException) return erro.getStatus();
  const status = (erro as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500
    ? status
    : 500;
}
