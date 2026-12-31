import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import api, { definirAoPerderSessao } from '../services/api';
import Aviso from '../components/Aviso';

const SessaoContext = createContext(null);

// Guardadas pela versão anterior, que confiava no navegador para saber quem era o usuário.
const CHAVES_ANTIGAS = ['usuario_id', 'usuario_nome', 'usuario_email', 'usuarios_pedido', 'itens_pedido'];

/**
 * Quem está logado, segundo a API: `id`, `nome` e `perfil`. `estado` é 'carregando', 'logado', 'visitante' ou 'erro', quando não deu para
 * perguntar. `aviso` é o que o login deve dizer a quem foi levado até ele.
 */
export function SessaoProvider({ children }) {
    const [sessao, setSessao] = useState({ estado: 'carregando' });
    const usuarioId = useRef(null); // o último que entrou nesta página

    // Os itens marcados no cardápio agora e os que esperam o mesmo usuário entrar de novo, `{ usuarioId, ids }`.
    // Só na memória: no navegador, ficariam à vista de quem usasse o computador depois.
    const escolhaAtual = useRef([]);
    const escolhaGuardada = useRef(null);

    const abrir = useCallback(({ id, nome, perfil }) => {
        if (escolhaGuardada.current?.usuarioId !== id) escolhaGuardada.current = null;
        usuarioId.current = id;
        setSessao({ estado: 'logado', id, nome, perfil });
    }, []);

    const verificar = useCallback(async () => {
        setSessao({ estado: 'carregando' });
        try {
            const { data } = await api.get('sessao');
            abrir(data);
        }
        catch (erro) {
            // No 401, quem muda o estado é a função registrada em definirAoPerderSessao.
            if (erro.response?.status !== 401) setSessao({ estado: 'erro' });
        }
    }, [abrir]);

    // Sem trocar a tela por "Carregando...", porque quem já está nela não precisa esperar.
    const conferir = useCallback(async () => {
        try {
            const { data } = await api.get('sessao');
            if (data.id !== usuarioId.current) abrir(data);
        }
        catch {
            // O 401 é tratado como em verificar. Sem resposta, a próxima ação da pessoa avisa.
        }
    }, [abrir]);

    useEffect(() => {
        CHAVES_ANTIGAS.forEach((chave) => localStorage.removeItem(chave));
        definirAoPerderSessao(({ message }) => {
            // Duas chamadas podem receber 401 juntas: a segunda não apaga o que a primeira guardou.
            if (escolhaAtual.current.length > 0) {
                escolhaGuardada.current = { usuarioId: usuarioId.current, ids: escolhaAtual.current };
            }
            setSessao({ estado: 'visitante', aviso: message });
        });
        verificar();
        return () => definirAoPerderSessao(() => {});
    }, [verificar]);

    const entrar = useCallback(async (email, senha) => {
        const { data } = await api.post('sessao', { email, senha });
        abrir(data);
    }, [abrir]);

    const sair = useCallback(async () => {
        await api.delete('sessao');
        escolhaAtual.current = [];
        escolhaGuardada.current = null;
        setSessao({ estado: 'visitante' });
    }, []);

    const lerEscolhaGuardada = useCallback(() => escolhaGuardada.current?.ids ?? [], []);

    /**
     * O cardápio informa o que está marcado, e a escolha guardada já foi usada. Devolve a função que esquece os itens
     * quando a tela fecha; se ela fechou porque a sessão venceu, eles já estão guardados.
     */
    const anotarEscolha = useCallback((ids) => {
        escolhaAtual.current = ids;
        escolhaGuardada.current = null;
        return () => { escolhaAtual.current = []; };
    }, []);

    const valor = useMemo(
        () => ({ ...sessao, verificar, conferir, entrar, sair, lerEscolhaGuardada, anotarEscolha }),
        [sessao, verificar, conferir, entrar, sair, lerEscolhaGuardada, anotarEscolha],
    );

    return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao() {
    return useContext(SessaoContext);
}

/**
 * Telas que exigem login. A garantia é da API; aqui só se evita mostrar uma tela que não vai funcionar. Por isso a
 * sessão é conferida a cada troca de tela, já que nem toda tela chama um endpoint que exige login, e na volta à
 * janela, porque outra aba pode ter saído ou trocado de usuário.
 */
export function RotaPrivada() {
    const { estado, id, aviso, verificar, conferir } = useSessao();
    const { pathname } = useLocation();
    const logado = estado === 'logado';

    useEffect(() => {
        if (!logado) return undefined;
        conferir();
        window.addEventListener('focus', conferir);
        return () => window.removeEventListener('focus', conferir);
    }, [pathname, logado, conferir]);

    if (estado === 'carregando') return <Aviso>Carregando...</Aviso>;
    if (estado === 'erro') {
        return (
            <Aviso tipo="erro" acao="Tentar de novo" aoAgir={verificar}>
                Não foi possível falar com o servidor.
            </Aviso>
        );
    }
    if (estado === 'visitante') return <Navigate to="/" replace state={{ aviso }} />;
    return <Outlet key={id} />; // outro usuário, tela nova: nada do anterior fica nela
}

/** Telas só do administrador, dentro de RotaPrivada. Como nela, a garantia é da API. */
export function RotaDeAdministrador() {
    const { perfil } = useSessao();
    return perfil === 'administrador' ? <Outlet /> : <Navigate to="/pedidos" replace />;
}

/** O login. Quem já entrou vai para os pedidos, ou volta ao cardápio se a sessão venceu no meio de uma escolha. */
export function RotaDeVisitante() {
    const { estado, lerEscolhaGuardada } = useSessao();

    if (estado === 'carregando') return <Aviso>Carregando...</Aviso>;
    if (estado === 'logado') {
        return <Navigate to={lerEscolhaGuardada().length > 0 ? '/lista' : '/pedidos'} replace />;
    }
    return <Outlet />;
}
