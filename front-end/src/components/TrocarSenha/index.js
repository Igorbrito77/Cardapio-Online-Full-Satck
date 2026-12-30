import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

import './styles.css';
import api, { lerMensagem } from '../../services/api';
import { useFocoDeVolta } from '../../services/useFocoDeVolta';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';
import CampoSenha from '../CampoSenha';

function TrocarSenha() {
    const [atual, setAtual] = useState('');
    const [nova, setNova] = useState('');
    const [envio, setEnvio] = useState('parado'); // 'parado', 'enviando' ou 'trocada'
    const [erro, setErro] = useState(null);
    const enviando = envio === 'enviando';
    const botao = useFocoDeVolta(enviando);

    async function trocar(e) {
        e.preventDefault();
        setErro(null);
        setEnvio('enviando');
        try {
            await api.put('senha', { senha_atual: atual, senha_nova: nova });
            setAtual('');
            setNova('');
            setEnvio('trocada');
        }
        catch (err) {
            setErro(lerMensagem(err, 'Não foi possível falar com o servidor. Tente de novo.'));
            setEnvio('parado');
        }
    }

    return (
        <>
            <Cabecalho />

            <main className="pagina">
                <Link className="voltar" to="/pedidos">
                    <FaArrowLeft aria-hidden="true" /> Voltar
                </Link>
                <h1>Trocar senha</h1>

                <form className="senha-form formulario" onSubmit={trocar} noValidate>
                    <CampoSenha
                        id="senha-atual"
                        rotulo="Senha atual"
                        autoComplete="current-password"
                        valor={atual}
                        aoMudar={setAtual}
                    />
                    <CampoSenha
                        id="senha-nova"
                        rotulo="Senha nova"
                        ajuda="No mínimo 8 caracteres."
                        autoComplete="new-password"
                        valor={nova}
                        aoMudar={setNova}
                    />

                    {erro && <Aviso tipo="erro">{erro}</Aviso>}
                    {envio === 'trocada' && (
                        <Aviso>Senha trocada. Em outros aparelhos, será preciso entrar de novo.</Aviso>
                    )}
                    <button ref={botao} className="botao-principal" type="submit" disabled={enviando}>
                        {enviando ? 'Trocando...' : 'Trocar senha'}
                    </button>
                </form>
            </main>
        </>
    );
}

export default TrocarSenha;
