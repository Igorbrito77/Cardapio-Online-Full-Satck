import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaPlus } from 'react-icons/fa';

import './styles.css';
import api, { lerMensagem } from '../../services/api';
import { useBusca } from '../../services/useBusca';
import { useFocoDeVolta } from '../../services/useFocoDeVolta';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';

/** Uma conta. O erro fica nela, e não no topo da lista, que pode estar fora da tela. */
function Funcionario({ funcionario, aoMudar }) {
    const { id, nome, email, ativo } = funcionario;
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState(null);
    const botao = useFocoDeVolta(enviando);

    async function mudarSituacao() {
        setErro(null);
        setEnviando(true);
        try {
            const { data } = await api.put(`funcionario/${id}/ativo`, { ativo: !ativo });
            aoMudar(data);
        }
        catch (err) {
            setErro(lerMensagem(err, 'Não foi possível falar com o servidor. Tente de novo.'));
        }
        setEnviando(false);
    }

    const acao = ativo ? 'Desativar' : 'Reativar';
    return (
        <li>
            <strong>{nome}</strong>
            <span className="funcionario-email">{email}</span>
            <span className={ativo ? 'funcionario-situacao' : 'funcionario-situacao funcionario-desativado'}>
                {ativo ? 'Ativo' : 'Desativado'}
            </span>
            <div className="funcionario-acoes">
                <Link className="botao-secundario" to={`/funcionarios/${id}`} aria-label={`Editar ${nome}`}>Editar</Link>
                <button
                    ref={botao}
                    className="botao-secundario"
                    onClick={mudarSituacao}
                    disabled={enviando}
                    aria-label={`${acao} ${nome}`}
                >
                    {enviando ? 'Enviando...' : acao}
                </button>
            </div>
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
        </li>
    );
}

function Funcionarios() {
    const { estado, dados: funcionarios, tentar, mudar } = useBusca('funcionario');
    const aviso = useLocation().state?.aviso;

    const trocar = (novo) => mudar((atuais) => atuais.map((atual) => (atual.id === novo.id ? novo : atual)));

    return (
        <>
            <Cabecalho />

            <main className="pagina">
                <div className="funcionarios-topo">
                    <h1>Funcionários</h1>
                    <Link className="botao-principal" to="/funcionarios/novo">
                        <FaPlus aria-hidden="true" /> Novo funcionário
                    </Link>
                </div>

                {aviso && <Aviso>{aviso}</Aviso>}
                {estado === 'carregando' && <Aviso>Carregando funcionários...</Aviso>}
                {estado === 'erro' && (
                    <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                        Não foi possível carregar os funcionários.
                    </Aviso>
                )}
                {estado === 'pronto' && funcionarios.length === 0 && (
                    <Aviso>Ainda não há funcionários cadastrados.</Aviso>
                )}

                {funcionarios.length > 0 && (
                    <ul className="funcionarios">
                        {funcionarios.map((funcionario) => (
                            <Funcionario key={funcionario.id} funcionario={funcionario} aoMudar={trocar} />
                        ))}
                    </ul>
                )}
            </main>
        </>
    );
}

export default Funcionarios;
