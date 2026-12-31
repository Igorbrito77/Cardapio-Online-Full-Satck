import React, { useState } from 'react';
import { FaCheck, FaUtensils } from 'react-icons/fa';

import './styles.css';

/** Um alimento do cardápio. O cartão inteiro é o botão que escolhe e desfaz a escolha. */
function CartaoAlimento({ nome, foto, selecionado, aoAlternar }) {
    const [semFoto, setSemFoto] = useState(!foto);

    return (
        <button type="button" className="cartao" aria-pressed={selecionado} onClick={aoAlternar}>
            <span className="cartao-foto">
                {semFoto
                    ? <FaUtensils aria-hidden="true" data-testid="sem-foto" />
                    : <img src={foto} alt="" onError={() => setSemFoto(true)} />}
                {selecionado && <span className="cartao-marca"><FaCheck aria-hidden="true" /></span>}
            </span>
            <span className="cartao-nome">{nome}</span>
        </button>
    );
}

export default CartaoAlimento;
