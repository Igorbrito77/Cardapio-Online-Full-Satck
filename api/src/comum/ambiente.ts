/** Falha ao subir, e não no primeiro uso, quando falta configuração. */
export function lerAmbiente(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta a variável de ambiente ${nome}`);
  return valor;
}
