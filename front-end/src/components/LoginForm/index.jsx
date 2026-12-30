import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';

import './styles.css';
import { lerMensagem } from '../../services/api';
import { useSessao } from '../../sessao';
import Aviso from '../Aviso';
import logoImg from '../../assets/castor.png';

export default function LoginForm() {
    const { entrar } = useSessao();
    const aviso = useLocation().state?.aviso;

    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState(null);

    async function realizar_login(e) {
        e.preventDefault();

        if (!email.trim() || !senha) {
            setErro('Informe o e-mail e a senha.');
            return;
        }

        setErro(null);
        setEnviando(true);
        try {
            await entrar(email, senha); // a rota leva aos pedidos assim que a sessão abre
        }
        catch (err) {
            setErro(lerMensagem(err, 'Não foi possível falar com o servidor. Tente de novo.'));
            setEnviando(false);
        }
    }

    return (
        <main className="login">
            <img className="login-marca" src={logoImg} alt="Cardápio Diário" />

            <form className="login-form" onSubmit={realizar_login} noValidate>
                <h1>Entrar</h1>

                {aviso && !erro && <Aviso>{aviso}</Aviso>}
                {erro && <Aviso tipo="erro">{erro}</Aviso>}

                <label htmlFor="email">E-mail</label>
                <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <label htmlFor="senha">Senha</label>
                <input
                    id="senha"
                    type="password"
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                />

                <button className="botao-principal" type="submit" disabled={enviando}>
                    {enviando ? 'Entrando...' : 'Entrar'}
                </button>
            </form>
        </main>
    );
}
