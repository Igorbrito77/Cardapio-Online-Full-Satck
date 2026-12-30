import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MdFastfood } from 'react-icons/md'; // Ícone de recibo

import './styles.css'
import { useBusca } from '../../services/useBusca';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';

function ListaPedido() {
    const navigate = useNavigate();
    const { estado, dados: pedidos, tentar } = useBusca('pedido');

    return (
        <div>
            <Cabecalho />

            <div className="lista-pedido-container">

                <button className="botao-novo-pedido-2" onClick={() => navigate('/lista')}>
                    <span className="icone"></span>
                    Novo Pedido
                </button>

                <h2> Pedidos anteriores <MdFastfood aria-hidden="true" /></h2>

                {estado === 'carregando' && <Aviso>Carregando pedidos...</Aviso>}
                {estado === 'erro' && (
                    <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                        Não foi possível carregar os pedidos.
                    </Aviso>
                )}
                {estado === 'pronto' && pedidos.length === 0 && (
                    <Aviso>Você ainda não fez pedidos. Use "Novo Pedido" para fazer o primeiro.</Aviso>
                )}

                {pedidos.length > 0 && (
                    <table className="tabela-refeicoes">
                        <thead>
                            <tr>
                                <th>Número</th>
                                <th>Data</th>
                                <th>Refeição</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pedidos.map((pedido) => (
                                <tr key={pedido.id}>
                                    <td>{pedido.numero}</td>
                                    <td>
                                        {new Date(pedido.data).toLocaleDateString('pt-BR', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit',
                                        })}
                                    </td>
                                    <td>{pedido.alimentos.map((alimento) => alimento.nome).join(', ')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

            </div>
        </div>
    );
}

export default ListaPedido;
