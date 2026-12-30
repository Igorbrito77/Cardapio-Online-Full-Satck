import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiClipboard, FiLock, FiLogOut, FiUser, FiUsers } from 'react-icons/fi';

import rostoImg from '../../assets/castor-rosto.png';

import './styles.css'
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';

const DO_ADMINISTRADOR = [
    { para: '/resumo', texto: 'Resumo do dia', Icone: FiClipboard },
    { para: '/funcionarios', texto: 'Funcionários', Icone: FiUsers },
];
const DE_TODOS = [{ para: '/senha', texto: 'Trocar senha', Icone: FiLock }];

function Cabecalho() {
    const { nome, perfil, sair } = useSessao();
    const [aberto, setAberto] = useState(false);
    const [saida, setSaida] = useState('parada'); // 'parada', 'saindo' ou 'falhou'
    const saindo = saida === 'saindo';
    const botao = useRef(null);
    const opcoes = perfil === 'administrador' ? [...DO_ADMINISTRADOR, ...DE_TODOS] : DE_TODOS;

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
                                {opcoes.map(({ para, texto, Icone }) => (
                                    <Link key={para} to={para} onClick={() => setAberto(false)}>
                                        <Icone aria-hidden="true" />
                                        {texto}
                                    </Link>
                                ))}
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
