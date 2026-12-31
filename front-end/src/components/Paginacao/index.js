import React from 'react';
import { Link } from 'react-router-dom';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

import './styles.css';

const endereco = (pagina) => ({ search: pagina > 1 ? `?pagina=${pagina}` : '' });

/** Fica abaixo de uma lista de `useListaPaginada`. `nome` é o que ela lista, no plural. Com uma página só, não aparece. */
function Paginacao({ pagina, paginas, total, nome }) {
    if (!(paginas > 1)) return null;
    return (
        <nav className="paginacao" aria-label={`Páginas de ${nome}`}>
            {pagina > 1 && (
                <Link className="botao-secundario paginacao-anterior" to={endereco(pagina - 1)}>
                    <FaChevronLeft aria-hidden="true" /> Anterior
                </Link>
            )}
            <p role="status">
                <strong>Página {pagina} de {paginas}</strong> <span>{total} {nome}</span>
            </p>
            {pagina < paginas && (
                <Link className="botao-secundario paginacao-proxima" to={endereco(pagina + 1)}>
                    Próxima <FaChevronRight aria-hidden="true" />
                </Link>
            )}
        </nav>
    );
}

export default Paginacao;
