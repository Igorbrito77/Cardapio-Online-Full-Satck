import React from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import './styles.css';
import { useBusca } from '../../services/useBusca';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';

/** '2026-12-31' vira '31/12/2026'. O dia já vem no horário de Brasília, então não passa por Date. */
const formatarDia = (dia) => dia.split('-').reverse().join('/');

/** Os itens chegam em ordem de categoria. Cada grupo é `[categoria, itens]`. */
function agrupar(itens) {
    const grupos = new Map();
    itens.forEach((item) => grupos.set(item.categoria, [...(grupos.get(item.categoria) ?? []), item]));
    return [...grupos];
}

/** O que a cozinha precisa preparar hoje. Só quantidades: a API não diz quem pediu. */
function ResumoDoDia() {
    const { estado, dados: resumo, tentar } = useBusca('pedido/resumo-do-dia');
    const pronto = estado === 'pronto';

    return (
        <>
            <Cabecalho />

            <main className="pagina">
                <div className="dia-topo">
                    <h1>Resumo do dia</h1>
                    <button className="botao-secundario" onClick={tentar}>
                        <FiRefreshCw aria-hidden="true" /> Atualizar
                    </button>
                </div>

                {estado === 'carregando' && <Aviso>Carregando resumo...</Aviso>}
                {estado === 'erro' && (
                    <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                        Não foi possível carregar o resumo.
                    </Aviso>
                )}

                {pronto && (
                    <p className="dia-total" role="status">
                        {formatarDia(resumo.data)}:{' '}
                        {resumo.total_pedidos === 0
                            ? 'ninguém fez pedido ainda.'
                            : <strong>{resumo.total_pedidos === 1 ? '1 pedido' : `${resumo.total_pedidos} pedidos`}</strong>}
                    </p>
                )}
                {pronto && (
                    <div className="dia-categorias">
                        {agrupar(resumo.itens).map(([categoria, itens]) => (
                            <section key={categoria} aria-label={categoria}>
                                <h2>{categoria}</h2>
                                <ul>
                                    {itens.map(({ nome, quantidade }) => (
                                        <li key={nome}>
                                            <span>{nome}</span> <strong>{quantidade}</strong>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}
            </main>
        </>
    );
}

export default ResumoDoDia;
