import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

import './styles.css'
import { useBusca } from '../../services/useBusca';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';
import ConfirmarPedido from '../ConfirmarPedido';

// Na ordem da tela. `nome` é o da categoria na API, que confere de novo o limite de cada uma.
const CATEGORIAS = [
    { nome: 'Acompanhamento', titulo: 'Acompanhamentos', noResumo: 'Acompanhamentos', varios: true },
    { nome: 'Proteína', titulo: 'Proteínas', noResumo: 'Proteína' },
    { nome: 'Bebida', titulo: 'Bebidas', noResumo: 'Bebida' },
    { nome: 'Sobremesa', titulo: 'Sobremesas', noResumo: 'Sobremesa' },
];

function PaginaInicial() {
    const navigate = useNavigate();
    const { estado, dados: alimentos, tentar } = useBusca('alimento');
    const [selecionados, setSelecionados] = useState([]); // ids, de todas as categorias
    const [confirmando, setConfirmando] = useState(false);
    const [avisoVazio, setAvisoVazio] = useState(false);

    const dataAtual = new Date().toLocaleDateString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });

    const vazio = estado === 'pronto' && alimentos.length === 0;
    const temItens = estado === 'pronto' && !vazio;

    const daCategoria = ({ nome }) => alimentos.filter((alimento) => alimento.categoria_nome === nome);

    function alternar(alimento, categoria) {
        setAvisoVazio(false);
        setSelecionados((atuais) => {
            if (atuais.includes(alimento.id)) return atuais.filter((id) => id !== alimento.id);
            if (categoria.varios) return [...atuais, alimento.id];
            // Escolha única: o novo item toma o lugar do anterior da mesma categoria.
            const irmaos = daCategoria(categoria).map(({ id }) => id);
            return [...atuais.filter((id) => !irmaos.includes(id)), alimento.id];
        });
    }

    function finalizar() {
        if (selecionados.length === 0) setAvisoVazio(true);
        else setConfirmando(true);
    }

    return (
        <div>
            <Cabecalho />

            <div className="pagina-inicial-container">

                <button
                    id="botao_volta"
                    className="botao-novo-pedido-2"
                    aria-label="Voltar para os pedidos"
                    onClick={() => navigate('/pedidos')}
                >
                    <span className="icone"></span>
                    <FaArrowLeft aria-hidden="true" />
                </button>

                <h1>Monte sua refeição ({dataAtual})</h1>

                {temItens && CATEGORIAS.map((categoria) => (
                    <React.Fragment key={categoria.nome}>
                        <h2><u>{categoria.titulo}</u></h2>
                        <ul>
                            {daCategoria(categoria).map((alimento) => {
                                const selecionado = selecionados.includes(alimento.id);
                                return (
                                    <li key={alimento.id}>
                                        <button
                                            className="button"
                                            aria-pressed={selecionado}
                                            onClick={() => alternar(alimento, categoria)}
                                        >
                                            <img
                                                src={alimento.foto_url}
                                                alt=""
                                                className={selecionado ? 'img-selecionada' : ''}
                                            />
                                            <strong>{alimento.nome}</strong>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </React.Fragment>
                ))}

            </div>

            {estado === 'carregando' && <Aviso>Carregando cardápio...</Aviso>}
            {estado === 'erro' && (
                <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                    Não foi possível carregar o cardápio.
                </Aviso>
            )}
            {vazio && <Aviso acao="Tentar de novo" aoAgir={tentar}>O cardápio ainda não tem itens.</Aviso>}
            {avisoVazio && <Aviso tipo="erro">Escolha pelo menos um item antes de finalizar.</Aviso>}

            {temItens && (
                <div className="finalizar-pedido">
                    <button className="button" onClick={finalizar}>Finalizar Pedido</button>
                </div>
            )}

            {confirmando && (
                <ConfirmarPedido
                    grupos={CATEGORIAS.map((categoria) => ({
                        titulo: categoria.noResumo,
                        nomes: daCategoria(categoria)
                            .filter(({ id }) => selecionados.includes(id))
                            .map(({ nome }) => nome),
                    }))}
                    alimentoIds={selecionados}
                    aoFechar={() => setConfirmando(false)}
                    aoConcluir={() => navigate('/pedidos')}
                />
            )}
        </div>
    );
}

export default PaginaInicial;
