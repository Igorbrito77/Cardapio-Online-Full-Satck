import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, paginado, semResposta, simularApi } from '../../testes/apiFalsa';

const pedido = {
    id: 7,
    numero: '012/2026',
    data: '2026-12-29T15:00:00.000Z',
    alimentos: [{ id: 5, nome: 'Arroz' }, { id: 2, nome: 'Lasanha' }],
};

function abrir(respostaDosPedidos, consulta = '') {
    const chamadas = simularApi({
        'get sessao': ok({ id: 1, nome: 'Igor' }),
        'get pedido': respostaDosPedidos,
        'get pedido/hoje': ok({ numero: null }),
        'get alimento': ok([]),
    });
    window.history.pushState(null, '', `/pedidos${consulta}`);
    render(<App />);
    return chamadas;
}

test('mostra número, data e itens de cada pedido', async () => {
    abrir(paginado([pedido]));
    expect(await screen.findByRole('listitem')).toHaveTextContent('Pedido nº 012/202629/12/2026Arroz, Lasanha');
});

test('a data é a de Brasília, mesmo com o navegador em outro fuso', async () => {
    abrir(paginado([{ ...pedido, numero: '010/2026', data: '2027-01-01T01:00:00.000Z' }])); // 31/12, 22h
    expect(await screen.findByText('31/12/2026')).toBeInTheDocument();
});

test('002 CA17: sem pedidos, mostra um só botão, que leva ao cardápio', async () => {
    abrir(paginado([]));
    expect(await screen.findByText('Você ainda não fez pedidos.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Novo pedido' })).not.toBeInTheDocument();
    userEvent.click(screen.getByRole('link', { name: 'Fazer o primeiro pedido' }));
    expect(await screen.findByRole('heading', { name: /Monte sua refeição/ })).toBeInTheDocument();
});

test('002 CA16: mostra os oito itens de um pedido grande', async () => {
    const nomes = ['Arroz', 'Feijão', 'Macarrão', 'Purê de batata', 'Lasanha', 'Coca-Cola', 'Pavê de Bis', 'Farofa'];
    abrir(paginado([{ ...pedido, alimentos: nomes.map((nome, id) => ({ id, nome })) }]));
    expect(await screen.findByText(nomes.join(', '))).toBeInTheDocument();
});

test('se a busca falhar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    abrir(() => resposta);
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os pedidos.');

    resposta = paginado([pedido]);
    userEvent.click(tentar);
    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('CA10: o id guardado no navegador não muda de quem são os pedidos', async () => {
    localStorage.setItem('usuario_id', '2');
    const chamadas = abrir(paginado([pedido]));
    await screen.findByRole('list');
    chamadas.forEach(({ rota, dados }) => {
        expect(['get sessao', 'get pedido']).toContain(rota); // sem id no endereço
        expect(dados).toBeUndefined();
    });
    expect(chamadas.map(({ consulta }) => consulta).filter(Boolean)).toEqual(['pagina=1']);
});

test('003 CA30: quem já pediu hoje vê o número e não encontra botão de pedir', async () => {
    const pedidos = [{ ...pedido, numero: '007/2026' }, { ...pedido, id: 6, numero: '003/2026' }];
    abrir(paginado(pedidos, { pedido_de_hoje: '007/2026' }));
    expect(await screen.findByText('Você já fez o pedido de hoje: nº 007/2026.')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /pedido/i })).not.toBeInTheDocument();
});

test('quem só pediu em outros dias pode fazer um novo', async () => {
    abrir(paginado([pedido], { pedido_de_hoje: null }));
    expect(await screen.findByRole('link', { name: 'Novo pedido' })).toBeInTheDocument();
    expect(screen.queryByText(/pedido de hoje/)).not.toBeInTheDocument();
});

describe('em páginas', () => {
    /** Como a API: 23 pedidos, 10 por página, e a última no lugar de uma que não existe. */
    function responder(_dados, consulta) {
        const pagina = Math.min(Number(new URLSearchParams(consulta).get('pagina')), 3);
        const itens = Array.from({ length: pagina === 3 ? 3 : 10 }, (_, i) => {
            const n = 23 - (pagina - 1) * 10 - i;
            return { ...pedido, id: n, numero: `0${n}/2026`.slice(-8) };
        });
        return paginado(itens, { total: 23, pagina, paginas: 3, pedido_de_hoje: '023/2026' });
    }
    const link = (name) => screen.queryByRole('link', { name });
    const titulo = () => screen.getByRole('heading', { name: 'Pedidos anteriores' });

    test('003 CA34 e CA36: vai até o fim e volta pelo navegador, com o foco no título', async () => {
        abrir(responder);
        expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument();
        expect(screen.getByText('23 pedidos')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(10);
        expect(link('Anterior')).not.toBeInTheDocument();
        expect(titulo()).not.toHaveFocus(); // só ao trocar de página

        userEvent.click(link('Próxima'));
        expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'true'); // os atuais continuam à vista
        expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
        expect(window.location.search).toBe('?pagina=2');
        expect(titulo()).toHaveFocus();

        userEvent.click(link('Próxima'));
        expect(await screen.findByText('Página 3 de 3')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
        expect(link('Próxima')).not.toBeInTheDocument();

        window.history.back();
        expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
        userEvent.click(link('Anterior'));
        expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument();
        expect(window.location.search).toBe('');
    });

    test('003 CA37: o pedido de hoje é avisado também na página 2', async () => {
        abrir(responder, '?pagina=2');
        expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
        expect(screen.getByText('Você já fez o pedido de hoje: nº 023/2026.')).toBeInTheDocument();
        expect(screen.queryByText('Pedido nº 023/2026')).not.toBeInTheDocument();
    });

    test.each([['abc', 1], ['0', 1], ['-1', 1], ['1.5', 1], ['99', 3]])(
        '003 CA35: o endereço com a página "%s" abre a %s', async (pagina, aberta) => {
            abrir(responder, `?pagina=${pagina}`);
            expect(await screen.findByText(`Página ${aberta} de 3`)).toBeInTheDocument();
        },
    );

    test('se a página não vier, avisa e tenta de novo a mesma', async () => {
        let falha = false;
        const chamadas = abrir((...pedida) => (falha ? semResposta : responder(...pedida)));
        await screen.findByText('Página 1 de 3');
        falha = true;
        userEvent.click(link('Próxima'));
        const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
        falha = false;
        userEvent.click(tentar);
        expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
        expect(chamadas.filter(({ rota }) => rota === 'get pedido').map(({ consulta }) => consulta))
            .toEqual(['pagina=1', 'pagina=2', 'pagina=2']);
    });

    test('com uma página só, não há o que trocar', async () => {
        abrir(paginado([pedido]));
        await screen.findByRole('list');
        expect(screen.queryByRole('navigation', { name: 'Páginas de pedidos' })).not.toBeInTheDocument();
    });
});
