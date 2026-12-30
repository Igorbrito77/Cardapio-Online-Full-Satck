import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiLogOut, FiUser } from 'react-icons/fi';

import rostoImg from '../../assets/castor-rosto.png';

import './styles.css'
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';

function Cabecalho() {
    const { nome, sair } = useSessao();
    const [aberto, setAberto] = useState(false);
    const [saida, setSaida] = useState('parada'); // 'parada', 'saindo' ou 'falhou'
    const saindo = saida === 'saindo';
    const botao = useRef(null);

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

    // Enquanto sai, o menu fica aberto, porque é nele que aparece "Saindo...".
    function aoPerderFoco(evento) {
        if (!saindo && !evento.currentTarget.contains(evento.relatedTarget)) setAberto(false);
    }

    function aoTeclar(evento) {
        if (evento.key !== 'Escape' || !aberto || saindo) return;
        setAberto(false);
        botao.current.focus();
    }

    return (
        <>
            <header className="cabecalho">
                <div className="cabecalho-conteudo">
                    <Link className="marca" to="/pedidos">
                        <img src={rostoImg} alt="" />
                        <span>Cardápio Diário</span>
                    </Link>

                    <div className="usuario-menu" onBlur={aoPerderFoco} onKeyDown={aoTeclar}>
                        <button
                            ref={botao}
                            className="botao-usuario"
                            aria-expanded={aberto}
                            onClick={() => setAberto(!aberto)}
                        >
                            <FiUser aria-hidden="true" />
                            <span>{nome}</span>
                        </button>

                        {aberto && (
                            <div className="menu-dropdown">
                                <button onClick={logout} disabled={saindo}>
                                    <FiLogOut aria-hidden="true" />
                                    {saindo ? 'Saindo...' : 'Sair'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {saida === 'falhou' && (
                <Aviso tipo="erro" acao="Tentar de novo" aoAgir={logout}>
                    Não foi possível sair. Sua sessão continua aberta neste computador.
                </Aviso>
            )}
        </>
    );
}

export default Cabecalho;
