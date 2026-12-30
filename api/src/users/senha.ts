import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto';

const CUSTO = { N: 2 ** 15, r: 8, p: 3 };
const TAMANHO = 64;

/** O custo vai junto do hash: se ele mudar um dia, as senhas antigas continuam conferindo. */
export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const hash = await derivar(senha, sal, CUSTO);
  const { N, r, p } = CUSTO;
  return ['scrypt', N, r, p, sal.toString('hex'), hash.toString('hex')].join(
    '$',
  );
}

/**
 * Sem hash gravado, faz o mesmo cálculo e recusa. Assim o tempo de resposta não denuncia quais e-mails
 * existem.
 */
export async function conferirSenha(
  senha: string,
  gravado: string | null | undefined,
): Promise<boolean> {
  if (!gravado) {
    await derivar(senha, randomBytes(16), CUSTO);
    return false;
  }
  const [, N, r, p, sal, hash] = gravado.split('$');
  const calculado = await derivar(senha, Buffer.from(sal, 'hex'), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

function derivar(
  senha: string,
  sal: Buffer,
  custo: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    // O limite padrão de memória do Node (32 MB) não comporta este custo.
    const opcoes = { ...custo, maxmem: 64 * 1024 * 1024 };
    scrypt(senha.normalize(), sal, TAMANHO, opcoes, (erro, hash) =>
      erro ? rejeitar(erro) : resolver(hash),
    );
  });
}
