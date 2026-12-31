import { AxiosError } from 'axios';

import api from '../services/api';

export const ok = (data, status = 200) => ({ status, data });
/** Uma página de uma lista. `extras` troca o total, a página ou acrescenta campos, como `pedido_de_hoje`. */
export const paginado = (itens, extras) => ok({ itens, total: itens.length, pagina: 1, paginas: 1, ...extras });
export const recusa = (status, codigo, message) => ({ status, data: { statusCode: status, codigo, message } });
export const semSessao = recusa(401, 'SEM_SESSAO', 'Entre para continuar.');
export const sessaoVencida = recusa(401, 'SESSAO_VENCIDA', 'Sua sessão terminou. Entre de novo para continuar.');
export const semResposta = 'sem resposta';

/**
 * Troca a rede do axios por respostas prontas, sem pular o que `services/api.js` faz com elas.
 * Cada rota ('get pedido') recebe a resposta, uma promessa dela ou uma função dos dados e da consulta ('pagina=2'), que não
 * faz parte da rota. Devolve a lista de chamadas feitas.
 */
export function simularApi(rotas) {
    const chamadas = [];
    api.defaults.adapter = async (config) => {
        const [endereco, consulta] = config.url.split('?');
        const rota = `${config.method} ${endereco}`;
        const dados = config.data ? JSON.parse(config.data) : undefined;
        chamadas.push({ rota, dados, consulta });
        if (!(rota in rotas)) throw new Error(`Rota sem resposta no teste: ${rota}`);

        const resposta = await (typeof rotas[rota] === 'function' ? rotas[rota](dados, consulta) : rotas[rota]);
        if (resposta === semResposta) throw new AxiosError('Network Error', 'ERR_NETWORK', config);
        const completa = { ...resposta, statusText: '', headers: {}, config };
        if (resposta.status < 400) return completa;
        throw new AxiosError('Recusado', 'ERR_BAD_REQUEST', config, null, completa);
    };
    return chamadas;
}
