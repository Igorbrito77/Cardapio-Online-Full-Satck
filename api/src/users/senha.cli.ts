import { createInterface } from 'node:readline/promises';
import { gerarHash } from './senha';

/** Gera o hash para criar um usuário por SQL. Uso: npm run --silent senha:hash */
async function executar(): Promise<void> {
  const entrada = createInterface({
    input: process.stdin,
    output: process.stderr, // a saída padrão fica só com o hash
  });
  const senha = await entrada.question('Senha: ');
  entrada.close();
  if (!senha) throw new Error('A senha não pode ser vazia');
  console.log(await gerarHash(senha));
}

void executar();
