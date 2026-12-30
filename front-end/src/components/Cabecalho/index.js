import React, { useState } from 'react';
import { FiUser } from 'react-icons/fi';

import logoImg from '../../assets/castor.png';

import './styles.css'
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';

function Cabecalho() {
    const { nome, sair } = useSessao();
    const [aberto, setAberto] = useState(false);
    const [saida, setSaida] = useState('parada'); // 'parada', 'saindo' ou 'falhou'
    const saindo = saida === 'saindo';

    async function logout() {
        setSaida('saindo');
        setAberto(true); // ao tentar de novo pelo aviso, o menu mostra que está saindo
        try {
            await sair();
        }
        catch {
            // Sem a resposta da API, a sessão continua valendo: dizer que saiu seria falso.
            setAberto(false);
            setSaida('falhou');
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
                                <button className="opcao-dropdown" onClick={logout} disabled={saindo}>
                                    {saindo ? 'Saindo...' : 'Logout'}
                                </button>
                            </div>
                        )}
                    </div>

                </header>
            </div>

            {saida === 'falhou' && (
                <Aviso tipo="erro" acao="Tentar de novo" aoAgir={logout}>
                    Não foi possível sair. Sua sessão continua aberta neste computador.
                </Aviso>
            )}
        </>
    );
}

export default Cabecalho;
