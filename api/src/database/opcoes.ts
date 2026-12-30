import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Alimento } from '../alimento/entities/alimento.entity';
import { Categoria } from '../alimento/entities/categoria.entity';
import { PedidoAlimento } from '../pedido/entities/pedido-alimento.entity';
import { Pedido } from '../pedido/entities/pedido.entity';
import { User } from '../users/entities/user.entity';

export function opcoesDoBanco(): TypeOrmModuleOptions &
  PostgresConnectionOptions {
  return {
    type: 'postgres',
    host: ler('DB_HOST'),
    port: Number(ler('DB_PORT')),
    username: ler('DB_USER'),
    password: ler('DB_PASSWORD'),
    database: ler('DB_NAME'),
    entities: [User, Alimento, Categoria, Pedido, PedidoAlimento],
    synchronize: false,
    // Sem 'query': ela grava no log os parâmetros, que podem ter dado pessoal.
    logging: ['error', 'warn', 'migration'],
  };
}

function ler(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta a variável de ambiente ${nome}`);
  return valor;
}
