import React, { useState } from 'react';
import { FiUser } from 'react-icons/fi';

import logoImg from '../../assets/castor.png';

import './styles.css'
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';

function Cabecalho() {
    const { nome, sair } = useSessao();
    const [aberto, setAberto] = useState(false);
    const [falhou, setFalhou] = useState(false);

    async function logout() {
        setFalhou(false);
        try {
            await sair();
        }
        catch {
            // Sem a resposta da API, a sessão continua valendo: dizer que saiu seria falso.
            setAberto(false);
            setFalhou(true);
        }
    }

    return (
        <>
            <div className="cabecalho">
                <header style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px' }}>

                    <img id="logo" src={logoImg} alt="Cardápio Diário" />

                    <div className="usuario-menu">
                        <button className="botao-usuario" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
                            <span className="icone-usuario"></span>
                            <FiUser aria-hidden="true" />
                            <strong>{nome}</strong>
                        </button>

                        {aberto && (
                            <div className="menu-dropdown">
                                <button className="opcao-dropdown" onClick={logout}>Logout</button>
                            </div>
                        )}
                    </div>

                </header>
            </div>

            {falhou && (
                <Aviso tipo="erro" acao="Tentar de novo" aoAgir={logout}>
                    Não foi possível sair. Sua sessão continua aberta neste computador.
                </Aviso>
            )}
        </>
    );
}

export default Cabecalho;
