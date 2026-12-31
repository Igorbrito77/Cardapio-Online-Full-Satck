import { diaDeBrasilia } from './dia';

describe('diaDeBrasilia', () => {
  it.each([
    ['às 20h', '2026-12-29T23:00:00Z', '2026-12-29'],
    [
      'às 22h, quando em UTC já é outro dia',
      '2026-12-30T01:00:00Z',
      '2026-12-29',
    ],
    ['à 0h05', '2026-12-30T03:05:00Z', '2026-12-30'],
    ['no fim do ano, às 22h', '2027-01-01T01:00:00Z', '2026-12-31'],
    ['no primeiro minuto do ano', '2027-01-01T03:00:00Z', '2027-01-01'],
  ])('%s', (_caso, instante, dia) => {
    expect(diaDeBrasilia(new Date(instante))).toBe(dia);
  });
});
