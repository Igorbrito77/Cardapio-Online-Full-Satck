import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

import './styles.css'
import { useBusca } from '../../services/useBusca';
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';
import CartaoAlimento from '../CartaoAlimento';
import ConfirmarPedido from '../ConfirmarPedido';
import ResumoDoPedido from '../ResumoDoPedido';

// Na ordem da tela. `nome` é o da categoria na API, que confere de novo o limite de cada uma.
const CATEGORIAS = [
    { nome: 'Acompanhamento', titulo: 'Acompanhamentos', noResumo: 'Acompanhamentos', varios: true },
    { nome: 'Proteína', titulo: 'Proteínas', noResumo: 'Proteína' },
    { nome: 'Bebida', titulo: 'Bebidas', noResumo: 'Bebida' },
    { nome: 'Sobremesa', titulo: 'Sobremesas', noResumo: 'Sobremesa' },
];

function PaginaInicial() {
    const navigate = useNavigate();
    const cardapio = useBusca('alimento');
    const historico = useBusca('pedido'); // para avisar antes de a pessoa montar um segundo pedido no dia
    const alimentos = cardapio.dados;
    const { lerEscolhaGuardada, anotarEscolha } = useSessao();
    const [selecionados, setSelecionados] = useState(lerEscolhaGuardada); // ids, de todas as categorias
    const [confirmando, setConfirmando] = useState(false);
    const [avisoVazio, setAvisoVazio] = useState(false);

    // Se a sessão vencer aqui, a escolha volta quando o mesmo usuário entrar. Ao sair da tela, ela é esquecida.
    useEffect(() => anotarEscolha(selecionados), [selecionados, anotarEscolha]);

    const dataAtual = new Date().toLocaleDateString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });

    const buscas = [cardapio, historico];
    const pronto = buscas.every(({ estado }) => estado === 'pronto');
    const falhou = buscas.some(({ estado }) => estado === 'erro');
    const tentar = () => buscas.forEach((busca) => busca.estado === 'erro' && busca.tentar());

    const deHoje = historico.dados.find(({ de_hoje }) => de_hoje);
    const vazio = pronto && !deHoje && alimentos.length === 0;
    const temItens = pronto && !deHoje && !vazio;

    const daCategoria = ({ nome }) => alimentos.filter((alimento) => alimento.categoria_nome === nome);
    const escolhidosDa = (categoria) => daCategoria(categoria).filter(({ id }) => selecionados.includes(id));
    const escolhidos = CATEGORIAS.flatMap(escolhidosDa); // só o que ainda está no cardápio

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
        if (escolhidos.length === 0) setAvisoVazio(true);
        else setConfirmando(true);
    }

    return (
        <>
            <Cabecalho />

            <main className="pagina pagina-cardapio">
                <Link className="voltar" to="/pedidos">
                    <FaArrowLeft aria-hidden="true" /> Voltar
                </Link>
                <h1>Monte sua refeição</h1>
                <p className="cardapio-data">{dataAtual}</p>

                {!pronto && !falhou && <Aviso>Carregando cardápio...</Aviso>}
                {falhou && (
                    <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                        Não foi possível carregar o cardápio.
                    </Aviso>
                )}
                {pronto && deHoje && <Aviso>Você já fez o pedido de hoje: nº&nbsp;{deHoje.numero}. Amanhã tem mais.</Aviso>}
                {vazio && <Aviso acao="Tentar de novo" aoAgir={tentar}>O cardápio ainda não tem itens.</Aviso>}

                {temItens && (
                    <div className="cardapio">
                        <div>
                            {CATEGORIAS.map((categoria) => (
                                <section className="categoria" key={categoria.nome} aria-label={categoria.titulo}>
                                    <div className="categoria-topo">
                                        <h2>{categoria.titulo}</h2>
                                        <p>{categoria.varios ? 'Escolha quantos quiser' : 'Escolha até 1'}</p>
                                    </div>
                                    <ul>
                                        {daCategoria(categoria).map((alimento) => (
                                            <li key={alimento.id}>
                                                <CartaoAlimento
                                                    nome={alimento.nome}
                                                    foto={alimento.foto_url}
                                                    selecionado={selecionados.includes(alimento.id)}
                                                    aoAlternar={() => alternar(alimento, categoria)}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                            {/* Outra aba: abrir na mesma recarregaria a página e perderia a escolha, que só existe na memória. */}
                            <a className="cardapio-creditos" href="/fotos/creditos.html" target="_blank" rel="noopener noreferrer">
                                Créditos das fotos
                            </a>
                        </div>

                        <ResumoDoPedido
                            itens={escolhidos}
                            aviso={avisoVazio && 'Escolha pelo menos um item antes de finalizar.'}
                            aoRetirar={({ id }) => setSelecionados((atuais) => atuais.filter((atual) => atual !== id))}
                            aoFinalizar={finalizar}
                        />
                    </div>
                )}
            </main>

            {confirmando && (
                <ConfirmarPedido
                    grupos={CATEGORIAS.map((categoria) => ({
                        titulo: categoria.noResumo,
                        nomes: escolhidosDa(categoria).map(({ nome }) => nome),
                    }))}
                    alimentoIds={escolhidos.map(({ id }) => id)}
                    aoGravar={() => setSelecionados([])}
                    aoFechar={() => setConfirmando(false)}
                    aoConcluir={() => navigate('/pedidos')}
                />
            )}
        </>
    );
}

export default PaginaInicial;
