import React, { useEffect, useId, useRef } from 'react';
import { FiX } from 'react-icons/fi';

import './styles.css';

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
 * Janela sobre a página. Fecha com Esc e com o X, exceto enquanto está `travada`. O foco volta para ela sempre que `etapa`
 * muda, porque o botão que o tinha pode ter sumido. Com `semX`, quem fecha é um botão do conteúdo, ou o Esc.
 */
function Janela({ titulo, icone, etapa, travada = false, semX = false, aoFechar, children }) {
    const janela = useRef(null);
    const primeiraEtapa = useRef(etapa);
    const idDoTitulo = useId();

    // Recebe o foco ao abrir e, ao fechar, devolve a quem o tinha.
    useEffect(() => {
        const anterior = document.activeElement;
        janela.current.focus();
        return () => anterior?.focus?.();
    }, []);

    useEffect(() => {
        if (etapa !== primeiraEtapa.current) janela.current.focus();
    }, [etapa]);

    // No documento, e não na janela: um clique no fundo tira o foco dela.
    useEffect(() => {
        function aoTeclar(evento) {
            if (evento.key === 'Escape' && !travada) aoFechar();
            if (evento.key === 'Tab') prenderFoco(evento, janela.current);
        }
        document.addEventListener('keydown', aoTeclar);
        return () => document.removeEventListener('keydown', aoTeclar);
    });

    return (
        <div className="cortina">
            <div
                ref={janela}
                className="janela"
                role="dialog"
                aria-modal="true"
                aria-labelledby={idDoTitulo}
                tabIndex={-1}
            >
                {icone}
                <h2 id={idDoTitulo}>{titulo}</h2>

                {children}

                {!semX && (
                    <button className="janela-fechar" onClick={aoFechar} disabled={travada} aria-label="Fechar">
                        <FiX aria-hidden="true" />
                    </button>
                )}
            </div>
        </div>
    );
}

export default Janela;
