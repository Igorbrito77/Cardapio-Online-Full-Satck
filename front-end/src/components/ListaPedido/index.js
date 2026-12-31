import React from 'react';
import { Link } from 'react-router-dom';
import { FaPlus } from 'react-icons/fa';

import './styles.css'
import logoImg from '../../assets/castor.png';
import { formatarDia } from '../../services/data';
import { useListaPaginada } from '../../services/useListaPaginada';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';
import Paginacao from '../Paginacao';

function ListaPedido() {
    const { estado, dados, itens: pedidos, tentar, titulo } = useListaPaginada('pedido');
    const semPedidos = estado === 'pronto' && pedidos.length === 0;
    const deHoje = dados.pedido_de_hoje;

    return (
        <>
            <Cabecalho />

            <main className="pagina">
                <div className="pedidos-topo">
                    <h1 ref={titulo} tabIndex={-1}>Pedidos anteriores</h1>
                    {!semPedidos && !deHoje && (
                        <Link className="botao-principal" to="/lista">
                            <FaPlus aria-hidden="true" /> Novo pedido
                        </Link>
                    )}
                </div>

                {deHoje && <Aviso>Você já fez o pedido de hoje: nº&nbsp;{deHoje}.</Aviso>}
                {estado === 'carregando' && pedidos.length === 0 && <Aviso>Carregando pedidos...</Aviso>}
                {estado === 'erro' && (
                    <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                        Não foi possível carregar os pedidos.
                    </Aviso>
                )}
                {semPedidos && (
                    <div className="pedidos-vazio">
                        <img src={logoImg} alt="" />
                        <p role="status">Você ainda não fez pedidos.</p>
                        <Link className="botao-principal" to="/lista">Fazer o primeiro pedido</Link>
                    </div>
                )}

                {pedidos.length > 0 && (
                    <ul className="pedidos" aria-busy={estado === 'carregando'}>
                        {pedidos.map((pedido) => (
                            <li key={pedido.id}>
                                <strong>Pedido nº&nbsp;{pedido.numero}</strong>
                                <time dateTime={pedido.data}>{formatarDia(pedido.data)}</time>
                                <p>{pedido.alimentos.map(({ nome }) => nome).join(', ')}</p>
                            </li>
                        ))}
                    </ul>
                )}
                <Paginacao {...dados} nome="pedidos" />
            </main>
        </>
    );
}

export default ListaPedido;
