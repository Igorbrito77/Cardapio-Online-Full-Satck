import { useEffect, useRef } from 'react';

/**
 * O navegador tira o foco do botão que fica desabilitado durante o envio, e quem usa o teclado voltaria ao começo da
 * página. Devolve a `ref` do botão, que recebe o foco de volta quando `enviando` termina.
 */
export function useFocoDeVolta(enviando) {
    const botao = useRef(null);
    const enviava = useRef(false);

    useEffect(() => {
        if (enviava.current && !enviando && document.activeElement === document.body) botao.current?.focus();
        enviava.current = enviando;
    }, [enviando]);

    return botao;
}
