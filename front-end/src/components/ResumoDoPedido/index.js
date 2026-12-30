import React, { useRef, useState } from 'react';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { FiX } from 'react-icons/fi';

import './styles.css';
import Aviso from '../Aviso';

function contar(quantidade) {
    if (quantidade === 0) return 'Escolha um item';
    return quantidade === 1 ? '1 item' : `${quantidade} itens`;
}

/**
 * O que já foi escolhido, sempre à vista. O CSS decide o lugar: ao lado do cardápio na tela larga e, na estreita, uma
 * barra embaixo, em que a lista abre e fecha.
 */
function ResumoDoPedido({ itens, aviso, aoRetirar, aoFinalizar }) {
    const [aberto, setAberto] = useState(false);
    const lista = useRef(null);

    function retirar(item) {
        aoRetirar(item);
        lista.current.focus(); // o botão que tinha o foco some com o item
    }

    // Aberta, a lista cobriria o cartão que recebe o foco.
    function aoPerderFoco({ currentTarget, relatedTarget }) {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) setAberto(false);
    }

    return (
        <aside className="resumo" aria-labelledby="titulo-do-resumo" onBlur={aoPerderFoco}>
            <h2 id="titulo-do-resumo">Seu pedido</h2>

            <div
                ref={lista}
                id="lista-do-resumo"
                className={aberto ? 'resumo-lista resumo-aberta' : 'resumo-lista'}
                tabIndex={-1}
            >
                {itens.length === 0 && !aviso && <p>Escolha pelo menos um item do cardápio.</p>}
                <ul>
                    {itens.map((item) => (
                        <li key={item.id}>
                            <span>{item.nome}</span>
                            <button type="button" aria-label={`Retirar ${item.nome}`} onClick={() => retirar(item)}>
                                <FiX aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            </div>

            {aviso && <Aviso tipo="erro">{aviso}</Aviso>}

            <div className="resumo-acoes">
                <button
                    type="button"
                    className="resumo-alternar"
                    aria-expanded={aberto}
                    aria-controls="lista-do-resumo"
                    onClick={() => setAberto(!aberto)}
                >
                    {contar(itens.length)}
                    {aberto ? <FaChevronDown aria-hidden="true" /> : <FaChevronUp aria-hidden="true" />}
                </button>
                <button type="button" className="botao-principal" onClick={aoFinalizar}>Finalizar pedido</button>
            </div>
        </aside>
    );
}

export default ResumoDoPedido;
