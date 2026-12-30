import React from 'react';

import './styles.css';

/** Mensagem na própria tela. `tipo` é 'informacao' ou 'erro'; `acao` é o texto de um botão opcional. */
function Aviso({ tipo = 'informacao', acao, aoAgir, children }) {
    return (
        <div className={`aviso aviso-${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
            <p>{children}</p>
            {acao && <button type="button" onClick={aoAgir}>{acao}</button>}
        </div>
    );
}

export default Aviso;
