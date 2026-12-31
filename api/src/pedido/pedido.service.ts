import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, In } from 'typeorm';
import { Alimento } from '../alimento/entities/alimento.entity';
import { PedidoAlimento } from './entities/pedido-alimento.entity';
import { Pedido } from './entities/pedido.entity';
import { diaDeBrasilia, noDia } from '../comum/dia';
import { type Pagina, paginar } from '../comum/paginacao';
import { JaPediuHoje, PedidoInvalido } from './pedido.erros';

/** Categorias com no máximo um item por pedido. Acompanhamento não tem limite. */
const ESCOLHA_UNICA: Record<string, string> = {
  Proteína: 'Escolha no máximo uma proteína.',
  Bebida: 'Escolha no máximo uma bebida.',
  Sobremesa: 'Escolha no máximo uma sobremesa.',
};

type Numero = Pick<Pedido, 'sequencial' | 'ano'>;

export interface PedidoDoHistorico {
  id: number;
  numero: string;
  data: Date;
  alimentos: { id: number; nome: string; categoria: string }[];
}

/** `pedido_de_hoje` é o número dele, ou `null`. Vem à parte porque o pedido só está entre os itens da página 1. */
export interface Historico extends Pagina<PedidoDoHistorico> {
  pedido_de_hoje: string | null;
}

/** Só quantidades: quem pediu não sai daqui. */
export interface ResumoDoDia {
  data: string;
  total_pedidos: number;
  itens: { nome: string; categoria: string; quantidade: number }[];
}

@Injectable()
export class PedidoService {
  constructor(@InjectDataSource() private readonly banco: DataSource) {}

  /** Grava o pedido com todos os itens, ou nada. Cada usuário faz um por dia. */
  criar(
    usuarioId: number,
    alimentoIds: number[],
  ): Promise<{ id: number; numero: string }> {
    const data = new Date();
    const dia = diaDeBrasilia(data);
    return this.banco.transaction(async (manager) => {
      await this.conferirItens(manager, alimentoIds);
      // Nesta ordem: pegar o número faz os outros pedidos esperarem, então dois envios da mesma pessoa não passam juntos.
      const numero = await this.proximoNumero(manager, Number(dia.slice(0, 4)));
      await this.conferirSePodePedir(manager, usuarioId, dia);
      const { id } = await manager.save(Pedido, {
        ...numero,
        usuario_id: usuarioId,
        data,
      });
      await manager.insert(
        PedidoAlimento,
        alimentoIds.map((alimentoId) => ({
          pedido: { id },
          alimento: { id: alimentoId },
        })),
      );
      return { id, numero: escreverNumero(numero) };
    });
  }

  async listar(usuarioId: number, pagina: number): Promise<Historico> {
    const total = await this.banco.manager.countBy(Pedido, {
      usuario_id: usuarioId,
    });
    return {
      ...(await paginar(pagina, total, (corte) =>
        this.buscarPedidos(usuarioId, corte),
      )),
      pedido_de_hoje: await this.numeroDeHoje(usuarioId),
    };
  }

  /** Número do pedido que a pessoa já fez hoje, ou `null`. */
  numeroDeHoje(usuarioId: number): Promise<string | null> {
    const dia = diaDeBrasilia(new Date());
    return this.numeroNoDia(this.banco.manager, usuarioId, dia);
  }

  private async buscarPedidos(
    usuarioId: number,
    { skip, take }: { skip: number; take: number },
  ): Promise<PedidoDoHistorico[]> {
    const pedidos = await this.banco
      .createQueryBuilder(Pedido, 'p')
      .select([
        'p.id as id',
        'p.sequencial as sequencial',
        'p.ano as ano',
        'p.data as data',
      ])
      .addSelect((subQuery) => {
        return subQuery
          .select(
            "coalesce(array_agg(json_build_object('id', a.id, 'nome', a.nome, 'categoria', c.nome)), '{}')",
            'alimentos',
          )
          .from(PedidoAlimento, 'pa')
          .innerJoin('pa.alimento', 'a')
          .innerJoin('a.categoria', 'c')
          .where('pa.pedido_id = p.id');
      }, 'alimentos')
      .where('p.usuario_id = :usuarioId', { usuarioId })
      .orderBy('p.data', 'DESC')
      .addOrderBy('p.id', 'DESC')
      .offset(skip)
      .limit(take)
      .getRawMany<Omit<PedidoDoHistorico, 'numero'> & Numero>();
    return pedidos.map(({ sequencial, ano, ...pedido }) => ({
      ...pedido,
      numero: escreverNumero({ sequencial, ano }),
    }));
  }

  /** Quanto preparar de cada item hoje. Uma só leitura do banco, para o total e os itens serem do mesmo momento. */
  resumirDia(): Promise<ResumoDoDia> {
    const dia = diaDeBrasilia(new Date());
    return this.banco.transaction('REPEATABLE READ', async (manager) => {
      const total_pedidos = await manager
        .createQueryBuilder(Pedido, 'p')
        .where(noDia('p.data'), { dia })
        .getCount();
      const itens = await manager
        .createQueryBuilder(PedidoAlimento, 'pa')
        .innerJoin('pa.pedido', 'p')
        .innerJoin('pa.alimento', 'a')
        .innerJoin('a.categoria', 'c')
        .select('a.nome', 'nome')
        .addSelect('c.nome', 'categoria')
        .addSelect('count(*)::int', 'quantidade')
        .where(noDia('p.data'), { dia })
        .groupBy('a.id')
        .addGroupBy('c.id')
        .orderBy('c.id')
        .addOrderBy('quantidade', 'DESC')
        .addOrderBy('a.id')
        .getRawMany<ResumoDoDia['itens'][number]>();
      return { data: dia, total_pedidos, itens };
    });
  }

  /** Soma 1 à contagem do ano, ou a começa. A linha fica travada até o fim da transação, e a recusa devolve o número. */
  private async proximoNumero(
    manager: EntityManager,
    ano: number,
  ): Promise<Numero> {
    const [{ ultimo }] = await manager.query<{ ultimo: number }[]>(
      `INSERT INTO numeracao_pedido (ano, ultimo) VALUES ($1, 1)
       ON CONFLICT (ano) DO UPDATE SET ultimo = numeracao_pedido.ultimo + 1
       RETURNING ultimo`,
      [ano],
    );
    return { sequencial: ultimo, ano };
  }

  private async conferirSePodePedir(
    manager: EntityManager,
    usuarioId: number,
    dia: string,
  ): Promise<void> {
    const deHoje = await this.numeroNoDia(manager, usuarioId, dia);
    if (deHoje) throw new JaPediuHoje(deHoje);
  }

  private async numeroNoDia(
    manager: EntityManager,
    usuarioId: number,
    dia: string,
  ): Promise<string | null> {
    const pedido = await manager
      .createQueryBuilder(Pedido, 'p')
      .where('p.usuario_id = :usuarioId', { usuarioId })
      .andWhere(noDia('p.data'), { dia })
      .orderBy('p.id', 'DESC')
      .getOne();
    return pedido && escreverNumero(pedido);
  }

  private async conferirItens(
    manager: EntityManager,
    alimentoIds: number[],
  ): Promise<void> {
    const alimentos = await manager.find(Alimento, {
      where: { id: In(alimentoIds) },
      relations: { categoria: true },
    });
    if (alimentos.length !== alimentoIds.length) {
      throw new PedidoInvalido('Um dos itens escolhidos não está no cardápio.');
    }
    for (const [categoria, aviso] of Object.entries(ESCOLHA_UNICA)) {
      const escolhidos = alimentos.filter(
        (alimento) => alimento.categoria.nome === categoria,
      );
      if (escolhidos.length > 1) throw new PedidoInvalido(aviso);
    }
  }
}

/** 7 de 2026 vira 007/2026. Depois de 999, o número cresce. */
function escreverNumero({ sequencial, ano }: Numero): string {
  return `${String(sequencial).padStart(3, '0')}/${ano}`;
}
