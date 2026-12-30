import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:3077/',
    withCredentials: true, // envia o cookie da sessão
    timeout: 15000,
});

const SEM_SESSAO = ['SEM_SESSAO', 'SESSAO_VENCIDA'];
let aoPerderSessao = () => {};

/** A sessão pode acabar em qualquer chamada, por isso o aviso é tratado aqui, e não em cada tela. */
export function definirAoPerderSessao(funcao) {
    aoPerderSessao = funcao;
}

api.interceptors.response.use(undefined, (erro) => {
    const dados = erro.response?.data;
    if (SEM_SESSAO.includes(dados?.codigo)) aoPerderSessao(dados);
    return Promise.reject(erro);
});

/** Texto que a API mandou para a tela, ou o padrão se ela não respondeu. */
export function lerMensagem(erro, padrao) {
    return erro.response?.data?.message || padrao;
}

export default api;
