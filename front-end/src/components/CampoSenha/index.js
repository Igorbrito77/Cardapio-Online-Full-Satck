import React, { useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

import './styles.css';

/** Senha com rótulo e um botão que a mostra enquanto é digitada. `ajuda` é um texto opcional abaixo do campo. */
function CampoSenha({ id, rotulo, ajuda, autoComplete, valor, aoMudar }) {
    const [visivel, setVisivel] = useState(false);

    return (
        <>
            <label htmlFor={id}>{rotulo}</label>
            <div className="campo-senha">
                <input
                    id={id}
                    type={visivel ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    aria-describedby={ajuda && `${id}-ajuda`}
                    value={valor}
                    onChange={(e) => aoMudar(e.target.value)}
                />
                <button
                    type="button"
                    aria-label={`${visivel ? 'Ocultar' : 'Mostrar'} ${rotulo.toLowerCase()}`}
                    onClick={() => setVisivel(!visivel)}
                >
                    {visivel ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                </button>
            </div>
            {ajuda && <p className="formulario-ajuda" id={`${id}-ajuda`}>{ajuda}</p>}
        </>
    );
}

export default CampoSenha;
