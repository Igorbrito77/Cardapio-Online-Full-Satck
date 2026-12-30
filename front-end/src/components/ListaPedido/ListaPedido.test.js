import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, semResposta, simularApi } from '../../testes/apiFalsa';

const pedido = {
    id: 7,
    numero: '012/2026',
    data: '2026-12-29T15:00:00.000Z',
    alimentos: [{ id: 5, nome: 'Arroz' }, { id: 2, nome: 'Lasanha' }],
};

function abrir(respostaDosPedidos) {
    const chamadas = simularApi({
        'get sessao': ok({ id: 1, nome: 'Igor' }),
        'get pedido': respostaDosPedidos,
        'get alimento': ok([]),
    });
    window.history.pushState(null, '', '/pedidos');
    render(<App />);
    return chamadas;
}

test('mostra número, data e itens de cada pedido', async () => {
    abrir(ok([pedido]));
    expect(await screen.findByRole('listitem')).toHaveTextContent('Pedido nº 012/202629/12/2026Arroz, Lasanha');
});

test('a data é a de Brasília, mesmo com o navegador em outro fuso', async () => {
    abrir(ok([{ ...pedido, numero: '010/2026', data: '2027-01-01T01:00:00.000Z' }])); // 31/12, 22h
    expect(await screen.findByText('31/12/2026')).toBeInTheDocument();
});

test('002 CA17: sem pedidos, mostra um só botão, que leva ao cardápio', async () => {
    abrir(ok([]));
    expect(await screen.findByText('Você ainda não fez pedidos.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Novo pedido' })).not.toBeInTheDocument();
    userEvent.click(screen.getByRole('link', { name: 'Fazer o primeiro pedido' }));
    expect(await screen.findByRole('heading', { name: /Monte sua refeição/ })).toBeInTheDocument();
});

test('002 CA16: mostra os oito itens de um pedido grande', async () => {
    const nomes = ['Arroz', 'Feijão', 'Macarrão', 'Purê de batata', 'Lasanha', 'Coca-Cola', 'Pavê de Bis', 'Farofa'];
    abrir(ok([{ ...pedido, alimentos: nomes.map((nome, id) => ({ id, nome })) }]));
    expect(await screen.findByText(nomes.join(', '))).toBeInTheDocument();
});

test('se a busca falhar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    abrir(() => resposta);
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os pedidos.');

    resposta = ok([pedido]);
    userEvent.click(tentar);
    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('CA10: o id guardado no navegador não muda de quem são os pedidos', async () => {
    localStorage.setItem('usuario_id', '2');
    const chamadas = abrir(ok([pedido]));
    await screen.findByRole('list');
    chamadas.forEach(({ rota, dados }) => {
        expect(['get sessao', 'get pedido']).toContain(rota); // sem id no endereço
        expect(dados).toBeUndefined();
    });
});

test('003 CA30: quem já pediu hoje vê o número e não encontra botão de pedir', async () => {
    abrir(ok([{ ...pedido, numero: '007/2026', de_hoje: true }, { ...pedido, id: 6, numero: '003/2026', de_hoje: false }]));
    expect(await screen.findByText('Você já fez o pedido de hoje: nº 007/2026.')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /pedido/i })).not.toBeInTheDocument();
});

test('quem só pediu em outros dias pode fazer um novo', async () => {
    abrir(ok([{ ...pedido, de_hoje: false }]));
    expect(await screen.findByRole('link', { name: 'Novo pedido' })).toBeInTheDocument();
    expect(screen.queryByText(/pedido de hoje/)).not.toBeInTheDocument();
});
