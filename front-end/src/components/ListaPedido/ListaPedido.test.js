import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, semResposta, simularApi } from '../../testes/apiFalsa';

const pedido = {
    id: 7,
    numero: 12,
    data: '2026-12-29T15:00:00.000Z',
    alimentos: [{ id: 5, nome: 'Arroz' }, { id: 2, nome: 'Lasanha' }],
};

function abrir(respostaDosPedidos) {
    const chamadas = simularApi({
        'get sessao': ok({ nome: 'Igor' }),
        'get pedido': respostaDosPedidos,
        'get alimento': ok([]),
    });
    window.history.pushState(null, '', '/pedidos');
    render(<App />);
    return chamadas;
}

test('mostra número, data e itens de cada pedido', async () => {
    abrir(ok([pedido]));
    expect(await screen.findByRole('row', { name: '12 29/12/2026 Arroz, Lasanha' })).toBeInTheDocument();
});

test('sem pedidos, diz como fazer o primeiro', async () => {
    abrir(ok([]));
    expect(await screen.findByText(/Você ainda não fez pedidos/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('se a busca falhar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    abrir(() => resposta);
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os pedidos.');

    resposta = ok([pedido]);
    userEvent.click(tentar);
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('CA10: o id guardado no navegador não muda de quem são os pedidos', async () => {
    localStorage.setItem('usuario_id', '2');
    const chamadas = abrir(ok([pedido]));
    await screen.findByRole('table');
    chamadas.forEach(({ rota, dados }) => {
        expect(['get sessao', 'get pedido']).toContain(rota); // sem id no endereço
        expect(dados).toBeUndefined();
    });
});
