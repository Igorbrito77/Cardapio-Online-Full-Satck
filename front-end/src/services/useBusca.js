import { useCallback, useEffect, useState } from 'react';

import api from './api';

/**
 * Busca dados ao abrir a tela. `estado` é 'carregando', 'erro' ou 'pronto', e `tentar` busca de novo. Numa busca nova, os
 * dados atuais ficam até a resposta chegar. `mudar` recebe uma função que aplica aos dados o que a API acabou de
 * confirmar, sem buscar tudo outra vez.
 */
export function useBusca(caminho) {
    const [busca, setBusca] = useState({ estado: 'carregando', dados: [] });
    const [tentativa, setTentativa] = useState(0);

    useEffect(() => {
        const controle = new AbortController();
        setBusca((atual) => ({ ...atual, estado: 'carregando' }));
        api.get(caminho, { signal: controle.signal })
            .then(({ data }) => setBusca({ estado: 'pronto', dados: data }))
            .catch(() => {
                if (!controle.signal.aborted) setBusca({ estado: 'erro', dados: [] });
            });
        return () => controle.abort();
    }, [caminho, tentativa]);

    const tentar = useCallback(() => setTentativa((atual) => atual + 1), []);
    const mudar = useCallback((funcao) => setBusca((atual) => ({ ...atual, dados: funcao(atual.dados) })), []);
    return { ...busca, tentar, mudar };
}
