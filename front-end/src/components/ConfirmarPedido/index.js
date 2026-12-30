import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle } from 'react-icons/fa';

import './styles.css';
import api, { lerMensagem } from '../../services/api';
import Aviso from '../Aviso';
import Janela from '../Janela';

/**
 * Resumo do pedido sobre a página. `grupos` é `[{ titulo, nomes }]`. Só diz que finalizou com a
 * confirmação da API em mãos, e então chama `aoGravar`.
 */
function ConfirmarPedido({ grupos, alimentoIds, aoGravar, aoFechar, aoConcluir }) {
    const [envio, setEnvio] = useState('parado'); // 'parado', 'enviando' ou 'finalizado'
    const [numero, setNumero] = useState(null);
    const [erro, setErro] = useState(null);
    const enviando = envio === 'enviando';
    const finalizado = envio === 'finalizado';
    const encerrado = finalizado || erro?.jaPediu; // confirmar de novo não adianta: o que resta é ver o pedido

    async function confirmar() {
        if (enviando) return;
        setErro(null);
        setEnvio('enviando');
        try {
            const { data } = await api.post('pedido', { alimento_ids: alimentoIds });
            setNumero(data.numero);
            setEnvio('finalizado');
            aoGravar(); // a escolha virou pedido: se a sessão vencer agora, ela não deve voltar marcada
        }
        catch (err) {
            setEnvio('parado');
            setErro(err.response
                ? {
                    texto: lerMensagem(err, 'Não foi possível gravar o pedido. Tente de novo.'),
                    jaPediu: err.response.data?.codigo === 'JA_PEDIU_HOJE', // em outra aba, por exemplo
                }
                : { semResposta: true });
        }
    }

    return (
        <Janela
            titulo={finalizado ? `Pedido nº ${numero} finalizado` : 'Confirme seu pedido'}
            icone={finalizado && <FaCheckCircle className="pedido-sucesso" aria-hidden="true" />}
            etapa={envio}
            travada={enviando} // a resposta ainda vai chegar e precisa ser vista
            semX={finalizado}
            aoFechar={encerrado ? aoConcluir : aoFechar}
        >
            {!finalizado && (
                <dl className="pedido-itens">
                    {grupos.map(({ titulo, nomes }) => (
                        <React.Fragment key={titulo}>
                            <dt>{titulo}</dt>
                            <dd>{nomes.join(', ') || '-'}</dd>
                        </React.Fragment>
                    ))}
                </dl>
            )}

            {erro?.texto && <Aviso tipo="erro">{erro.texto}</Aviso>}
            {erro?.semResposta && (
                <Aviso tipo="erro">
                    O servidor não respondeu, e o pedido pode ter sido gravado. Confira
                    em <Link to="/pedidos">Pedidos anteriores</Link> antes de tentar de novo.
                </Aviso>
            )}

            {encerrado
                ? <button className="botao-principal" onClick={aoConcluir}>Ver meus pedidos</button>
                : (
                    <button className="botao-principal" onClick={confirmar} disabled={enviando}>
                        {enviando ? 'Enviando...' : 'Confirmar'}
                    </button>
                )}
        </Janela>
    );
}

export default ConfirmarPedido;
