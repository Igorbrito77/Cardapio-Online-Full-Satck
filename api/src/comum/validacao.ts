import { ValidationPipe } from '@nestjs/common';
import { DadosInvalidos } from './erros';

/** Descarta campo que não está no DTO e recusa corpo de outro formato, como uma lista. */
export const validacao = new ValidationPipe({
  whitelist: true,
  transform: true,
  stopAtFirstError: true,
  forbidUnknownValues: true,
  exceptionFactory: (erros) => {
    const mensagens = erros
      .filter(({ property }) => property)
      .flatMap(({ constraints }) => Object.values(constraints ?? {}));
    return new DadosInvalidos(mensagens.join(' ') || 'Dados inválidos.');
  },
});
