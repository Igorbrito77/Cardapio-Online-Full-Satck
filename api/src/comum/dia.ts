/** O refeitório funciona no horário de Brasília, e o banco guarda em UTC: às 21h daqui, lá já é o dia seguinte. */
export const FUSO = 'America/Sao_Paulo';

const formato = new Intl.DateTimeFormat('sv-SE', { timeZone: FUSO }); // sv-SE escreve 2026-12-31

/** Dia do instante em Brasília, como '2026-12-31'. */
export function diaDeBrasilia(instante: Date): string {
  return formato.format(instante);
}

/** Condição SQL: a coluna, em UTC, cai no dia de Brasília do parâmetro `:dia`. Compara a coluna pura, para usar índice. */
export function noDia(coluna: string): string {
  const meiaNoite = (dia: string) =>
    `(CAST(${dia} AS timestamp) AT TIME ZONE '${FUSO}') AT TIME ZONE 'UTC'`;
  return `(${coluna} >= ${meiaNoite('CAST(:dia AS date)')} AND ${coluna} < ${meiaNoite('CAST(:dia AS date) + 1')})`;
}
