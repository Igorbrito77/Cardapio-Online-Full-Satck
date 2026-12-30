import { useCallback, useEffect, useState } from 'react';

import api from './api';

/** Busca uma lista ao abrir a tela. `estado` é 'carregando', 'erro' ou 'pronto', e `tentar` busca de novo. */
export function useBusca(caminho) {
    const [busca, setBusca] = useState({ estado: 'carregando', dados: [] });
    const [tentativa, setTentativa] = useState(0);

    useEffect(() => {
        const controle = new AbortController();
        setBusca({ estado: 'carregando', dados: [] });
        api.get(caminho, { signal: controle.signal })
            .then(({ data }) => setBusca({ estado: 'pronto', dados: data }))
            .catch(() => {
                if (!controle.signal.aborted) setBusca({ estado: 'erro', dados: [] });
            });
        return () => controle.abort();
    }, [caminho, tentativa]);

    const tentar = useCallback(() => setTentativa((atual) => atual + 1), []);
    return { ...busca, tentar };
}
