import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

import './styles.css';
import api, { lerMensagem } from '../../services/api';
import { useBusca } from '../../services/useBusca';
import { useFocoDeVolta } from '../../services/useFocoDeVolta';
import Aviso from '../Aviso';
import Cabecalho from '../Cabecalho';
import CampoSenha from '../CampoSenha';

/** Endereço da lista, na página em que a pessoa estava. */
function useEnderecoDaLista() {
    const pagina = useLocation().state?.pagina;
    return pagina > 1 ? `/funcionarios?pagina=${pagina}` : '/funcionarios';
}

/** Os campos de uma conta. `enviar` recebe os dados e devolve a promessa da API, que é quem os valida. */
function Formulario({ inicial, ajudaDaSenha, enviar, aviso }) {
    const navigate = useNavigate();
    const lista = useEnderecoDaLista();
    const [nome, setNome] = useState(inicial.nome);
    const [email, setEmail] = useState(inicial.email);
    const [senha, setSenha] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState(null);
    const botao = useFocoDeVolta(enviando);

    async function salvar(e) {
        e.preventDefault();
        setErro(null);
        setEnviando(true);
        try {
            const { data } = await enviar({ nome, email, senha });
            navigate(lista, { state: { aviso: aviso(data) } });
        }
        catch (err) {
            setErro(lerMensagem(err, 'Não foi possível falar com o servidor. Tente de novo.'));
            setEnviando(false);
        }
    }

    return (
        <form className="funcionario-form formulario" onSubmit={salvar} noValidate>
            <label htmlFor="nome">Nome</label>
            <input id="nome" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} />

            <label htmlFor="email">E-mail</label>
            <input
                id="email"
                type="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />

            <CampoSenha
                id="senha"
                rotulo="Senha"
                ajuda={ajudaDaSenha}
                autoComplete="new-password"
                valor={senha}
                aoMudar={setSenha}
            />

            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            <button ref={botao} className="botao-principal" type="submit" disabled={enviando}>
                {enviando ? 'Salvando...' : 'Salvar'}
            </button>
        </form>
    );
}

function Tela({ titulo, children }) {
    return (
        <>
            <Cabecalho />
            <main className="pagina">
                <Link className="voltar" to={useEnderecoDaLista()}>
                    <FaArrowLeft aria-hidden="true" /> Voltar
                </Link>
                <h1>{titulo}</h1>
                {children}
            </main>
        </>
    );
}

export function NovoFuncionario() {
    return (
        <Tela titulo="Novo funcionário">
            <Formulario
                inicial={{ nome: '', email: '' }}
                ajudaDaSenha="No mínimo 8 caracteres. Anote: depois de salvar, não dá para ver a senha de novo."
                enviar={(dados) => api.post('funcionario', dados)}
                aviso={({ nome }) => `Conta de ${nome} criada. Agora é só passar o e-mail e a senha para a pessoa.`}
            />
        </Tela>
    );
}

export function EditarFuncionario() {
    const { id } = useParams();
    const { estado, dados: funcionario, tentar } = useBusca(`funcionario/${id}`);

    return (
        <Tela titulo="Editar funcionário">
            {estado === 'carregando' && <Aviso>Carregando funcionário...</Aviso>}
            {estado === 'erro' && (
                <Aviso tipo="erro" acao="Tentar de novo" aoAgir={tentar}>
                    Não foi possível carregar o funcionário.
                </Aviso>
            )}
            {estado === 'pronto' && (
                <Formulario
                    inicial={funcionario}
                    ajudaDaSenha="Deixe em branco para manter a atual. A nova tem no mínimo 8 caracteres."
                    enviar={(dados) => api.put(`funcionario/${id}`, dados)}
                    aviso={({ nome }) => `Conta de ${nome} atualizada.`}
                />
            )}
        </Tela>
    );
}
