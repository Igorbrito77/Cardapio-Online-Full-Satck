import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, paginado, semResposta, simularApi } from '../../testes/apiFalsa';

const vazio = { data: '2026-06-11', total_pedidos: 0, itens: [] };
const cheio = {
    data: '2026-06-11',
    total_pedidos: 3,
    itens: [
        { nome: 'Arroz', categoria: 'Acompanhamento', quantidade: 3 },
        { nome: 'Feijão', categoria: 'Acompanhamento', quantidade: 1 },
        { nome: 'Lasanha', categoria: 'Proteína', quantidade: 2 },
    ],
};

async function abrir(resumo) {
    simularApi({
        'get sessao': ok({ id: 6, nome: 'Administrador', perfil: 'administrador' }),
        'get pedido': paginado([]),
        'get pedido/resumo-do-dia': resumo,
    });
    window.history.pushState(null, '', '/pedidos');
    render(<App />);
    userEvent.click(await screen.findByRole('button', { name: 'Administrador' }));
    userEvent.click(screen.getByRole('link', { name: 'Resumo do dia' }));
    await screen.findByRole('heading', { name: 'Resumo do dia' });
}

test('003 CA32: mostra o total e as porções por categoria', async () => {
    await abrir(ok(cheio));
    expect(await screen.findByText('3 pedidos')).toBeInTheDocument();
    const itens = (categoria) => within(screen.getByRole('region', { name: categoria }))
        .getAllByRole('listitem').map((item) => item.textContent);
    expect(itens('Acompanhamento')).toEqual(['Arroz 3', 'Feijão 1']);
    expect(itens('Proteína')).toEqual(['Lasanha 2']);
    expect(screen.queryByRole('region', { name: 'Bebida' })).not.toBeInTheDocument();
});

test('003 CA33: sem pedidos, avisa; atualizar traz os números', async () => {
    let resposta = ok(vazio);
    await abrir(() => resposta);
    expect(await screen.findByText(/11\/06\/2026: ninguém fez pedido ainda/)).toBeInTheDocument();

    resposta = ok({ ...cheio, total_pedidos: 1 });
    userEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    expect(await screen.findByText('1 pedido')).toBeInTheDocument();
    expect(screen.queryByText(/ninguém/)).not.toBeInTheDocument();
});

test('se a busca falhar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    await abrir(() => resposta);
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    resposta = ok(cheio);
    userEvent.click(tentar);
    expect(await screen.findByText('3 pedidos')).toBeInTheDocument();
});
