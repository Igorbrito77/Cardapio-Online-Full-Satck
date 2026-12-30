import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Alimento } from '../alimento/entities/alimento.entity';
import { Categoria } from '../alimento/entities/categoria.entity';
import { PedidoAlimento } from '../pedido/entities/pedido-alimento.entity';
import { Pedido } from '../pedido/entities/pedido.entity';
import { lerAmbiente } from '../comum/ambiente';
import { Sessao } from '../sessao/entities/sessao.entity';
import { User } from '../users/entities/user.entity';
import { ProtegeAcesso1798594108000 } from './migrations/1798594108000-ProtegeAcesso';
import { FotosDoProjeto1798600200000 } from './migrations/1798600200000-FotosDoProjeto';
import { PerfisDeUsuario1798649400000 } from './migrations/1798649400000-PerfisDeUsuario';
import { NumeroPorAno1798653000000 } from './migrations/1798653000000-NumeroPorAno';
import { PedidosDeExemplo1798657200000 } from './migrations/1798657200000-PedidosDeExemplo';

export function opcoesDoBanco(): TypeOrmModuleOptions &
  PostgresConnectionOptions {
  return {
    type: 'postgres',
    host: lerAmbiente('DB_HOST'),
    port: Number(lerAmbiente('DB_PORT')),
    username: lerAmbiente('DB_USER'),
    password: lerAmbiente('DB_PASSWORD'),
    database: lerAmbiente('DB_NAME'),
    entities: [User, Sessao, Alimento, Categoria, Pedido, PedidoAlimento],
    synchronize: false,
    // Em ordem cronológica. As pendentes rodam quando a API sobe.
    migrations: [
      ProtegeAcesso1798594108000,
      FotosDoProjeto1798600200000,
      PerfisDeUsuario1798649400000,
      NumeroPorAno1798653000000,
      PedidosDeExemplo1798657200000,
    ],
    migrationsRun: true,
    // Sem 'query' nem 'error': os dois gravam no log os parâmetros, que podem ter dado pessoal. A falha de uma
    // consulta aparece mesmo assim, pelo FiltroDeErros.
    logging: ['warn', 'migration'],
  };
}
