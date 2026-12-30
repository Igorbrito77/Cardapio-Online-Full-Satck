import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle } from 'react-icons/fa';
import { FiX } from 'react-icons/fi';

import './styles.css';
import api, { lerMensagem } from '../../services/api';
import Aviso from '../Aviso';

/** Tab dá a volta dentro da janela, sem chegar à página que está atrás. */
function prenderFoco(evento, janela) {
    const itens = [...janela.querySelectorAll('button:not(:disabled), a[href]')];
    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];
    const atual = document.activeElement;
    if (itens.includes(atual) && atual !== (evento.shiftKey ? primeiro : ultimo)) return;
    evento.preventDefault();
    ((evento.shiftKey ? ultimo : primeiro) || janela).focus();
}

/**
 * Resumo do pedido sobre a página. `grupos` é `[{ titulo, nomes }]`. Só diz que finalizou com a
 * confirmação da API em mãos, e então chama `aoGravar`.
 */
function ConfirmarPedido({ grupos, alimentoIds, aoGravar, aoFechar, aoConcluir }) {
    const [envio, setEnvio] = useState('parado'); // 'parado', 'enviando' ou 'finalizado'
    const [numero, setNumero] = useState(null);
    const [erro, setErro] = useState(null);
    const janela = useRef(null);
    const enviando = envio === 'enviando';

    // Recebe o foco ao abrir e, ao fechar, devolve a quem o tinha.
    useEffect(() => {
        const anterior = document.activeElement;
        janela.current.focus();
        return () => anterior?.focus?.();
    }, []);

    // O botão que tinha o foco é desabilitado no envio e some quando o pedido é finalizado.
    useEffect(() => {
        if (envio !== 'parado') janela.current.focus();
    }, [envio]);

    // No documento, e não na janela: um clique no fundo tira o foco dela.
    useEffect(() => {
        function aoTeclar(evento) {
            if (evento.key === 'Escape') fechar();
            if (evento.key === 'Tab') prenderFoco(evento, janela.current);
        }
        document.addEventListener('keydown', aoTeclar);
        return () => document.removeEventListener('keydown', aoTeclar);
    });

    function fechar() {
        if (enviando) return; // a resposta ainda vai chegar e precisa ser vista
        if (envio === 'finalizado') aoConcluir();
        else aoFechar();
    }

    async function confirmar() {
        if (enviando) return;
        setErro(null);
        setEnvio('enviando');
        try {
            const { data } = await api.post('pedido', { alimento_ids: alimentoIds });
            setNumero(data.numero);
            setEnvio('finalizado');
            aoGravar(); // a escolha virou pedido: se a sessão vencer agora, ela não deve voltar marcada
        }
        catch (err) {
            setEnvio('parado');
            setErro(err.response
                ? { texto: lerMensagem(err, 'Não foi possível gravar o pedido. Tente de novo.') }
                : { semResposta: true });
        }
    }

    return (
        <div className="cortina">
            <div
                ref={janela}
                className="janela"
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-do-pedido"
                tabIndex={-1}
            >
                {envio === 'finalizado' && <FaCheckCircle className="janela-sucesso" aria-hidden="true" />}
                <h2 id="titulo-do-pedido">
                    {envio === 'finalizado' ? `Pedido nº ${numero} finalizado` : 'Confirme seu pedido'}
                </h2>

                {envio !== 'finalizado' && (
                    <dl>
                        {grupos.map(({ titulo, nomes }) => (
                            <React.Fragment key={titulo}>
                                <dt>{titulo}</dt>
                                <dd>{nomes.join(', ') || '-'}</dd>
                            </React.Fragment>
                        ))}
                    </dl>
                )}

                {erro?.texto && <Aviso tipo="erro">{erro.texto}</Aviso>}
                {erro?.semResposta && (
                    <Aviso tipo="erro">
                        O servidor não respondeu, e o pedido pode ter sido gravado. Confira
                        em <Link to="/pedidos">Pedidos anteriores</Link> antes de tentar de novo.
                    </Aviso>
                )}

                {envio === 'finalizado'
                    ? <button className="botao-principal" onClick={aoConcluir}>Ver meus pedidos</button>
                    : (
                        <button className="botao-principal" onClick={confirmar} disabled={enviando}>
                            {enviando ? 'Enviando...' : 'Confirmar'}
                        </button>
                    )}

                {envio !== 'finalizado' && (
                    <button className="janela-fechar" onClick={fechar} disabled={enviando} aria-label="Fechar">
                        <FiX aria-hidden="true" />
                    </button>
                )}
            </div>
        </div>
    );
}

export default ConfirmarPedido;
