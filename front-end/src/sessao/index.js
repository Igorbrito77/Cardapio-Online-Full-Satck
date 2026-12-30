import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

import api, { definirAoPerderSessao } from '../services/api';
import Aviso from '../components/Aviso';

const SessaoContext = createContext(null);

// Guardadas pela versão anterior, que confiava no navegador para saber quem era o usuário.
const CHAVES_ANTIGAS = ['usuario_id', 'usuario_nome', 'usuario_email', 'usuarios_pedido', 'itens_pedido'];

/**
 * Quem está logado, segundo a API. `estado` é 'carregando', 'logado', 'visitante' ou 'erro', quando não deu para
 * perguntar. `aviso` é o que o login deve dizer a quem foi levado até ele.
 */
export function SessaoProvider({ children }) {
    const [sessao, setSessao] = useState({ estado: 'carregando' });

    const verificar = useCallback(async () => {
        setSessao({ estado: 'carregando' });
        try {
            const { data } = await api.get('sessao');
            setSessao({ estado: 'logado', nome: data.nome });
        }
        catch (erro) {
            // No 401, quem muda o estado é a função registrada em definirAoPerderSessao.
            if (erro.response?.status !== 401) setSessao({ estado: 'erro' });
        }
    }, []);

    useEffect(() => {
        CHAVES_ANTIGAS.forEach((chave) => localStorage.removeItem(chave));
        definirAoPerderSessao(({ message }) => setSessao({ estado: 'visitante', aviso: message }));
        verificar();
        return () => definirAoPerderSessao(() => {});
    }, [verificar]);

    const entrar = useCallback(async (email, senha) => {
        const { data } = await api.post('sessao', { email, senha });
        setSessao({ estado: 'logado', nome: data.nome });
    }, []);

    const sair = useCallback(async () => {
        await api.delete('sessao');
        setSessao({ estado: 'visitante' });
    }, []);

    const valor = useMemo(() => ({ ...sessao, verificar, entrar, sair }), [sessao, verificar, entrar, sair]);

    return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao() {
    return useContext(SessaoContext);
}

/** Telas que exigem login. A garantia é da API; aqui só se evita mostrar uma tela que não vai funcionar. */
export function RotaPrivada() {
    const { estado, aviso, verificar } = useSessao();

    if (estado === 'carregando') return <Aviso>Carregando...</Aviso>;
    if (estado === 'erro') {
        return (
            <Aviso tipo="erro" acao="Tentar de novo" aoAgir={verificar}>
                Não foi possível falar com o servidor.
            </Aviso>
        );
    }
    if (estado === 'visitante') return <Navigate to="/" replace state={{ aviso }} />;
    return <Outlet />;
}

/** O login. Quem já entrou vai direto para os pedidos. */
export function RotaDeVisitante() {
    const { estado } = useSessao();

    if (estado === 'carregando') return <Aviso>Carregando...</Aviso>;
    if (estado === 'logado') return <Navigate to="/pedidos" replace />;
    return <Outlet />;
}
