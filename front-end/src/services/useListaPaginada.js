import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useBusca } from './useBusca';

/**
 * Lista que a API devolve em páginas. A página fica no endereço (`?pagina=2`), então recarregar e voltar a mantêm, e o que
 * não for um número válido vale como a primeira. `titulo` é a `ref` do título da tela, com `tabIndex={-1}`: ele recebe o
 * foco quando a página muda, o que também leva a tela de volta ao começo da lista.
 */
export function useListaPaginada(caminho) {
    const [parametros] = useSearchParams();
    const texto = parametros.get('pagina');
    const pedida = /^[1-9]\d{0,8}$/.test(texto) ? Number(texto) : 1;
    const busca = useBusca(`${caminho}?pagina=${pedida}`);

    const titulo = useRef(null);
    const anterior = useRef(pedida);
    useEffect(() => {
        if (anterior.current !== pedida) titulo.current?.focus();
        anterior.current = pedida;
    }, [pedida]);

    return { ...busca, itens: busca.dados.itens ?? [], titulo };
}
