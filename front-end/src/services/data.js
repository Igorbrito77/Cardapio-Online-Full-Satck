const formato = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

/** Dia do instante em Brasília, como '31/12/2026', mesmo que o navegador esteja em outro fuso. */
export const formatarDia = (instante) => formato.format(new Date(instante));
