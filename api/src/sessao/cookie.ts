import type { Request, Response } from 'express';

// O navegador não separa cookie por porta, por isso o nome próprio.
const NOME = 'cardapio_sessao';
const OPCOES = { httpOnly: true, sameSite: 'strict', path: '/' } as const;

export function lerToken(req: Request): string | undefined {
  const prefixo = `${NOME}=`;
  return req.headers.cookie
    ?.split(';')
    .map((parte) => parte.trim())
    .find((parte) => parte.startsWith(prefixo))
    ?.slice(prefixo.length);
}

/** Sem data de validade: quem decide se venceu é o banco, e assim a API sabe avisar que venceu. */
export function gravarToken(res: Response, token: string): void {
  res.cookie(NOME, token, OPCOES);
}

export function apagarToken(res: Response): void {
  res.clearCookie(NOME, OPCOES);
}
