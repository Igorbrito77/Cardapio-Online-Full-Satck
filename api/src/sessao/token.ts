import { createHash } from 'node:crypto';

/** O token já é aleatório e longo, então um hash rápido basta. */
export function resumir(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
