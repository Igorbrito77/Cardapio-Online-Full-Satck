import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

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
 * Resumo do pedido sobre a página. `grupos` é `[{ titulo, nomes }]`. Só mostra "Pedido Finalizado!" com a
 * confirmação da API em mãos.
 */
function ConfirmarPedido({ grupos, alimentoIds, aoFechar, aoConcluir }) {
    const [envio, setEnvio] = useState('parado'); // 'parado', 'enviando' ou 'finalizado'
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
            await api.post('pedido', { alimento_ids: alimentoIds });
            setEnvio('finalizado');
        }
        catch (err) {
            setEnvio('parado');
            setErro(err.response
                ? { texto: lerMensagem(err, 'Não foi possível gravar o pedido. Tente de novo.') }
                : { semResposta: true });
        }
    }

    return (
        <div style={styles.overlay}>
            <div
                ref={janela}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-do-pedido"
                tabIndex={-1}
                style={styles.modal}
            >
                <h2 id="titulo-do-pedido" style={styles.title}>
                    {envio === 'finalizado' ? 'Pedido Finalizado!' : 'Seu pedido'}
                </h2>

                {envio !== 'finalizado' && grupos.map(({ titulo, nomes }) => (
                    <div key={titulo} style={styles.grupo}>
                        <h3>{titulo}:</h3>
                        <p>{nomes.join(', ') || '-'}</p>
                    </div>
                ))}

                {erro?.texto && <Aviso tipo="erro">{erro.texto}</Aviso>}
                {erro?.semResposta && (
                    <Aviso tipo="erro">
                        O servidor não respondeu, e o pedido pode ter sido gravado. Confira
                        em <Link to="/pedidos">Pedidos anteriores</Link> antes de tentar de novo.
                    </Aviso>
                )}

                <div style={styles.footer}>
                    {envio === 'finalizado'
                        ? <button onClick={aoConcluir} style={styles.confirmButton}>OK</button>
                        : (
                            <button onClick={confirmar} disabled={enviando} style={styles.confirmButton}>
                                {enviando ? 'Enviando...' : 'Confirmar'}
                            </button>
                        )}
                </div>

                {envio !== 'finalizado' && (
                    <button onClick={fechar} disabled={enviando} aria-label="Fechar" style={styles.closeButton}>
                        &times;
                    </button>
                )}
            </div>
        </div>
    );
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
    },
    modal: {
        position: 'relative',
        backgroundColor: 'var(--superficie)',
        padding: '24px',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '400px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
    },
    title: {
        fontSize: '35px',
        marginBottom: '16px',
    },
    grupo: {
        marginBottom: '20px',
    },
    footer: {
        display: 'flex',
        justifyContent: 'center',
        marginTop: '16px',
    },
    confirmButton: {
        backgroundColor: 'green',
        color: '#fff',
        padding: '8px 16px',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
    },
    closeButton: {
        position: 'absolute',
        top: '8px',
        right: '12px',
        background: 'none',
        border: 'none',
        fontSize: '24px',
        cursor: 'pointer',
        color: '#666',
    },
};

export default ConfirmarPedido;
