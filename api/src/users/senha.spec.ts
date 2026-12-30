import { conferirSenha, gerarHash } from './senha';

describe('senha', () => {
  it('confere a senha certa e recusa a errada', async () => {
    const hash = await gerarHash('Arroz com feijão');
    expect(await conferirSenha('Arroz com feijão', hash)).toBe(true);
    expect(await conferirSenha('arroz com feijão', hash)).toBe(false);
    expect(await conferirSenha('Arroz com feijão ', hash)).toBe(false);
  });

  it('não guarda a senha, e a mesma senha gera hashes diferentes', async () => {
    const [um, outro] = await Promise.all([gerarHash('123'), gerarHash('123')]);
    expect(um).not.toBe(outro);
    expect(um).toMatch(/^scrypt\$32768\$8\$3\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  });

  it('recusa quando não há hash gravado', async () => {
    expect(await conferirSenha('123', undefined)).toBe(false);
    expect(await conferirSenha('123', null)).toBe(false);
  });

  it('confere hash gerado com outro custo', async () => {
    const antigo =
      'scrypt$1024$8$1$00$' +
      (await import('node:crypto'))
        .scryptSync('123', Buffer.from('00', 'hex'), 64, {
          N: 1024,
          r: 8,
          p: 1,
        })
        .toString('hex');
    expect(await conferirSenha('123', antigo)).toBe(true);
  });
});
