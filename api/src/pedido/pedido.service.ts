import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, In } from 'typeorm';
import { Alimento } from '../alimento/entities/alimento.entity';
import { PedidoAlimento } from './entities/pedido-alimento.entity';
import { Pedido } from './entities/pedido.entity';
import { PedidoInvalido } from './pedido.erros';

/** Categorias com no máximo um item por pedido. Acompanhamento não tem limite. */
const ESCOLHA_UNICA: Record<string, string> = {
  Proteína: 'Escolha no máximo uma proteína.',
  Bebida: 'Escolha no máximo uma bebida.',
  Sobremesa: 'Escolha no máximo uma sobremesa.',
};

export interface PedidoDoHistorico {
  id: number;
  numero: number;
  data: Date;
  alimentos: { id: number; nome: string; categoria: string }[];
}

@Injectable()
export class PedidoService {
  constructor(@InjectDataSource() private readonly banco: DataSource) {}

  /** Grava o pedido com todos os itens, ou nada. */
  criar(
    usuarioId: number,
    alimentoIds: number[],
  ): Promise<{ id: number; numero: number }> {
    return this.banco.transaction(async (manager) => {
      await this.conferirItens(manager, alimentoIds);
      const { id, numero } = await manager.save(Pedido, {
        usuario_id: usuarioId,
        data: new Date(),
      });
      await manager.insert(
        PedidoAlimento,
        alimentoIds.map((alimentoId) => ({
          pedido: { id },
          alimento: { id: alimentoId },
        })),
      );
      return { id, numero };
    });
  }

  listar(usuarioId: number): Promise<PedidoDoHistorico[]> {
    return this.banco
      .createQueryBuilder(Pedido, 'p')
      .select(['p.id as id', 'p.numero as numero', 'p.data as data'])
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
      .getRawMany<PedidoDoHistorico>();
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
