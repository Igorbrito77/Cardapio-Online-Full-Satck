import React from 'react';
import { Link } from 'react-router-dom';
import { FaPlus } from 'react-icons/fa';

import './styles.css'
import logoImg from '../../assets/castor.png';
import { useBusca } from '../../services/useBusca';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';

const formatarData = (data) => new Date(data).toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function ListaPedido() {
    const { estado, dados: pedidos, tentar } = useBusca('pedido');
    const semPedidos = estado === 'pronto' && pedidos.length === 0;
    const deHoje = pedidos.find(({ de_hoje }) => de_hoje);

    return (
        <>
            <Cabecalho />

            <main className="pagina">
                <div className="pedidos-topo">
                    <h1>Pedidos anteriores</h1>
                    {!semPedidos && !deHoje && (
                        <Link className="botao-principal" to="/lista">
                            <FaPlus aria-hidden="true" /> Novo pedido
                        </Link>
                    )}
                </div>

                {deHoje && <Aviso>Você já fez o pedido de hoje: nº&nbsp;{deHoje.numero}.</Aviso>}
                {estado === 'carregando' && <Aviso>Carregando pedidos...</Aviso>}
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
                    <ul className="pedidos">
                        {pedidos.map((pedido) => (
                            <li key={pedido.id}>
                                <strong>Pedido nº&nbsp;{pedido.numero}</strong>
                                <time dateTime={pedido.data}>{formatarData(pedido.data)}</time>
                                <p>{pedido.alimentos.map(({ nome }) => nome).join(', ')}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </main>
        </>
    );
}

export default ListaPedido;
