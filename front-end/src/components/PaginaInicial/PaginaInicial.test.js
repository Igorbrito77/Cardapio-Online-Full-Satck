import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, paginado, recusa, semResposta, sessaoVencida, simularApi } from '../../testes/apiFalsa';

const alimentos = [
    ['Arroz', 'Acompanhamento'], ['Feijão', 'Acompanhamento'], ['Lasanha', 'Proteína'], ['Peixe frito', 'Proteína'],
    ['Coca-Cola', 'Bebida'], ['Pavê de Bis', 'Sobremesa'],
].map(([nome, categoria_nome], i) => ({ id: i + 1, nome, categoria_nome, foto_url: 'http://foto' }));

const botao = (name) => screen.getByRole('button', { name });
const envios = (chamadas) => chamadas.filter(({ rota }) => rota === 'post pedido');

async function abrir(respostas = {}) {
    const chamadas = simularApi({
        'get sessao': ok({ id: 1, nome: 'Igor' }),
        'get alimento': ok(alimentos),
        'get pedido': paginado([]),
        'get pedido/hoje': ok({ numero: null }),
        ...respostas,
    });
    window.history.pushState(null, '', '/lista');
    render(<App />);
    await screen.findByRole('heading', { name: /Monte sua refeição/ });
    return chamadas;
}

async function escolherEAbrirResumo(respostaDoPedido, ...nomes) {
    const chamadas = await abrir({ 'post pedido': respostaDoPedido });
    await screen.findByRole('button', { name: 'Arroz' });
    nomes.forEach((nome) => userEvent.click(botao(nome)));
    userEvent.click(botao('Finalizar pedido'));
    return chamadas;
}

beforeEach(() => {
    window.alert = () => { throw new Error('alert não pode ser usado'); };
});

test('escolha única troca o item, e acompanhamento acumula', async () => {
    const chamadas = await escolherEAbrirResumo(
        ok({ id: 1, numero: '012/2026' }, 201), 'Arroz', 'Feijão', 'Lasanha', 'Peixe frito', 'Pavê de Bis', 'Pavê de Bis',
    );
    expect(botao('Peixe frito')).toHaveAttribute('aria-pressed', 'true');
    expect(botao('Lasanha')).toHaveAttribute('aria-pressed', 'false');
    const resumo = within(screen.getByRole('dialog', { name: 'Confirme seu pedido' }));
    expect(resumo.getByText('Arroz, Feijão')).toBeInTheDocument();
    expect(resumo.getByText('Peixe frito')).toBeInTheDocument();

    userEvent.click(botao('Confirmar'));
    await screen.findByText('Pedido nº 012/2026 finalizado');
    expect(envios(chamadas)).toEqual([{ rota: 'post pedido', dados: { alimento_ids: [1, 2, 4] } }]);
    userEvent.click(botao('Ver meus pedidos'));
    await waitFor(() => expect(window.location.pathname).toBe('/pedidos'));
});

test('sem nenhum item, avisa e não abre o resumo', async () => {
    await escolherEAbrirResumo(undefined);
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha pelo menos um item');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    userEvent.click(botao('Arroz'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('002 CA09: cada categoria diz quanto dá para escolher', async () => {
    await abrir();
    const secao = (titulo) => screen.findByRole('region', { name: titulo });
    expect(await secao('Acompanhamentos')).toHaveTextContent('Escolha quantos quiser');
    for (const titulo of ['Proteínas', 'Bebidas', 'Sobremesas']) {
        expect(await secao(titulo)).toHaveTextContent('Escolha até 1');
    }
});

test('002 CA11: foto que falha dá lugar à imagem substituta', async () => {
    await abrir();
    const cartao = await screen.findByRole('button', { name: 'Arroz' });
    expect(within(cartao).queryByTestId('sem-foto')).not.toBeInTheDocument();
    fireEvent.error(within(cartao).getByRole('presentation'));
    expect(within(cartao).getByTestId('sem-foto')).toBeInTheDocument();
    expect(within(cartao).queryByRole('presentation')).not.toBeInTheDocument();
});

test('002 CA13: retirar pelo resumo desmarca no cardápio e tira do pedido', async () => {
    const chamadas = await abrir({ 'post pedido': ok({ id: 1, numero: '012/2026' }, 201) });
    userEvent.click(await screen.findByRole('button', { name: 'Arroz' }));
    userEvent.click(botao('Lasanha'));
    expect(botao('2 itens')).toBeInTheDocument();

    userEvent.click(botao('Retirar Arroz'));
    expect(botao('Arroz')).toHaveAttribute('aria-pressed', 'false');
    expect(botao('1 item')).toBeInTheDocument();
    userEvent.click(botao('Finalizar pedido'));
    userEvent.click(botao('Confirmar'));
    await screen.findByText('Pedido nº 012/2026 finalizado');
    expect(envios(chamadas)[0].dados).toEqual({ alimento_ids: [3] });
});

test('CA17: clique repetido envia um só pedido, e o sucesso espera a resposta', async () => {
    let responder;
    const resposta = new Promise((resolve) => { responder = resolve; });
    const chamadas = await escolherEAbrirResumo(resposta, 'Arroz');

    userEvent.dblClick(botao('Confirmar'));
    expect(await screen.findByRole('button', { name: 'Enviando...' })).toBeDisabled();
    expect(botao('Fechar')).toBeDisabled();
    userEvent.keyboard('{esc}');
    expect(screen.getByRole('dialog', { name: 'Confirme seu pedido' })).toBeInTheDocument();
    expect(screen.queryByText(/finalizado/)).not.toBeInTheDocument();

    await act(async () => responder(ok({ id: 1, numero: '012/2026' }, 201)));
    expect(await screen.findByText('Pedido nº 012/2026 finalizado')).toBeInTheDocument();
    expect(envios(chamadas)).toHaveLength(1);
});

test.each([
    [recusa(400, 'PEDIDO_INVALIDO', 'Um dos itens escolhidos não está no cardápio.'), 'não está no cardápio'],
    [recusa(500, 'ERRO_INTERNO', 'Algo deu errado do nosso lado. Tente de novo.'), 'Algo deu errado'],
])('CA18: a recusa aparece na tela e a escolha continua marcada', async (resposta, motivo) => {
    const chamadas = await escolherEAbrirResumo(resposta, 'Arroz', 'Lasanha');
    userEvent.click(botao('Confirmar'));

    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(screen.queryByText(/finalizado/)).not.toBeInTheDocument();
    userEvent.click(botao('Confirmar'));
    await waitFor(() => expect(envios(chamadas)).toHaveLength(2));
    await screen.findByRole('alert');

    userEvent.click(botao('Fechar'));
    expect(botao('Arroz')).toHaveAttribute('aria-pressed', 'true');
    expect(botao('Lasanha')).toHaveAttribute('aria-pressed', 'true');
});

test('CA19: sem resposta, orienta a conferir os pedidos antes de repetir', async () => {
    await escolherEAbrirResumo(semResposta, 'Arroz');
    userEvent.click(botao('Confirmar'));

    expect(await screen.findByRole('alert')).toHaveTextContent('pode ter sido gravado');
    expect(screen.queryByText(/finalizado/)).not.toBeInTheDocument();
    userEvent.click(screen.getByRole('link', { name: 'Pedidos anteriores' }));
    expect(await screen.findByRole('heading', { name: /Pedidos anteriores/ })).toBeInTheDocument();
});

test('CA09: sessão vencida ao confirmar leva ao login com o aviso', async () => {
    await escolherEAbrirResumo(sessaoVencida, 'Arroz');
    userEvent.click(botao('Confirmar'));
    expect(await screen.findByText('Sua sessão terminou. Entre de novo para continuar.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
});

test('o resumo recebe o foco, fecha com Esc e devolve o foco', async () => {
    await escolherEAbrirResumo(undefined, 'Arroz');
    expect(screen.getByRole('dialog')).toHaveFocus();
    userEvent.keyboard('{esc}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botao('Finalizar pedido')).toHaveFocus();
});

test('o resumo fecha com Esc mesmo depois de um clique no fundo', async () => {
    await escolherEAbrirResumo(undefined, 'Arroz');
    userEvent.click(document.body);
    expect(document.body).toHaveFocus();
    userEvent.keyboard('{esc}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('Tab não sai do resumo, nem durante o envio', async () => {
    await escolherEAbrirResumo(new Promise(() => {}), 'Arroz');
    userEvent.tab();
    expect(botao('Confirmar')).toHaveFocus();
    userEvent.tab();
    expect(botao('Fechar')).toHaveFocus();
    userEvent.tab();
    expect(botao('Confirmar')).toHaveFocus();
    userEvent.tab({ shift: true });
    expect(botao('Fechar')).toHaveFocus();

    userEvent.click(botao('Confirmar'));
    await screen.findByRole('button', { name: 'Enviando...' });
    userEvent.tab();
    expect(screen.getByRole('dialog')).toHaveFocus();
});

test('cardápio sem itens avisa, em vez de mostrar categorias vazias', async () => {
    await abrir({ 'get alimento': ok([]) });
    expect(await screen.findByText('O cardápio ainda não tem itens.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bebidas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Finalizar pedido' })).not.toBeInTheDocument();
});

test('se o cardápio não carregar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    await abrir({ 'get alimento': () => resposta });
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.queryByRole('button', { name: 'Finalizar pedido' })).not.toBeInTheDocument();

    resposta = ok(alimentos);
    userEvent.click(tentar);
    expect(await screen.findByRole('button', { name: 'Arroz' })).toBeInTheDocument();
});

test('003 CA30 e CA37: quem já pediu hoje não monta outro, e o histórico não é buscado', async () => {
    const chamadas = await abrir({ 'get pedido/hoje': ok({ numero: '007/2026' }) });
    expect(await screen.findByText(/Você já fez o pedido de hoje: nº 007\/2026\./)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Arroz' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Finalizar pedido' })).not.toBeInTheDocument();
    expect(chamadas.map(({ rota }) => rota)).not.toContain('get pedido');
});

test('003 CA28: se o pedido foi feito em outra aba, a recusa cita o número', async () => {
    const motivo = 'Você já fez o pedido de hoje: nº 007/2026.';
    await escolherEAbrirResumo(recusa(409, 'JA_PEDIU_HOJE', motivo), 'Arroz');
    userEvent.click(botao('Confirmar'));
    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(screen.queryByText(/finalizado/)).not.toBeInTheDocument();

    // Tentar de novo não adianta: o que resta é ver o pedido que já existe.
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
    userEvent.click(botao('Fechar'));
    await waitFor(() => expect(window.location.pathname).toBe('/pedidos'));
});

test('se não der para saber dos pedidos, avisa e busca só o que falhou', async () => {
    let resposta = semResposta;
    const chamadas = await abrir({ 'get pedido/hoje': () => resposta });
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.queryByRole('button', { name: 'Arroz' })).not.toBeInTheDocument();
    resposta = ok({ numero: null });
    userEvent.click(tentar);
    expect(await screen.findByRole('button', { name: 'Arroz' })).toBeInTheDocument();
    expect(chamadas.filter(({ rota }) => rota === 'get alimento')).toHaveLength(1);
});

describe('002 CA19: sessão vencida no meio do pedido', () => {
    /** Igor escolhe Arroz e Lasanha, a sessão vence ao confirmar e alguém entra na mesma página. */
    async function vencerEEntrar(quemEntra) {
        let sessao = ok({ id: 1, nome: 'Igor' });
        const chamadas = await abrir({
            'get sessao': () => sessao,
            'post pedido': () => (sessao = sessaoVencida),
            'post sessao': () => (sessao = ok(quemEntra)),
        });
        userEvent.click(await screen.findByRole('button', { name: 'Arroz' }));
        userEvent.click(botao('Lasanha'));
        userEvent.click(botao('Finalizar pedido'));
        userEvent.click(botao('Confirmar'));
        await entrar();
        return chamadas;
    }

    async function entrar() {
        userEvent.type(await screen.findByLabelText('E-mail'), 'alguem@gmail.com');
        userEvent.type(screen.getByLabelText('Senha'), '123');
        userEvent.click(botao('Entrar'));
    }

    test('o mesmo usuário volta ao cardápio com os itens marcados, e nada é enviado sozinho', async () => {
        const chamadas = await vencerEEntrar({ id: 1, nome: 'Igor' });
        expect(await screen.findByRole('button', { name: 'Arroz' })).toHaveAttribute('aria-pressed', 'true');
        expect(botao('Lasanha')).toHaveAttribute('aria-pressed', 'true');
        expect(botao('Feijão')).toHaveAttribute('aria-pressed', 'false');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(envios(chamadas)).toHaveLength(1); // só o que foi recusado
    });

    test('outro usuário, mesmo com o mesmo nome, não recebe a escolha', async () => {
        await vencerEEntrar({ id: 9, nome: 'Igor' });
        userEvent.click(await screen.findByRole('link', { name: 'Fazer o primeiro pedido' }));
        expect(await screen.findByRole('button', { name: 'Arroz' })).toHaveAttribute('aria-pressed', 'false');
        expect(botao('Escolha um item')).toBeInTheDocument();
    });

    test('quem sai por conta própria não encontra a escolha ao voltar', async () => {
        let sessao = ok({ id: 1, nome: 'Igor' });
        await abrir({
            'get sessao': () => sessao,
            'delete sessao': () => { sessao = sessaoVencida; return ok('', 204); },
            'post sessao': () => (sessao = ok({ id: 1, nome: 'Igor' })),
        });
        userEvent.click(await screen.findByRole('button', { name: 'Arroz' }));
        userEvent.click(botao('Igor'));
        userEvent.click(botao('Sair'));
        await entrar();
        userEvent.click(await screen.findByRole('link', { name: 'Fazer o primeiro pedido' }));
        expect(await screen.findByRole('button', { name: 'Arroz' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('pedido já gravado não volta marcado, mesmo se a sessão vencer com o aviso aberto', async () => {
        let sessao = ok({ id: 1, nome: 'Igor' });
        await abrir({
            'get sessao': () => sessao,
            'post pedido': ok({ id: 7, numero: '012/2026' }, 201),
            'post sessao': () => (sessao = ok({ id: 1, nome: 'Igor' })),
        });
        userEvent.click(await screen.findByRole('button', { name: 'Arroz' }));
        userEvent.click(botao('Finalizar pedido'));
        userEvent.click(botao('Confirmar'));
        await screen.findByRole('heading', { name: 'Pedido nº 012/2026 finalizado' });

        sessao = sessaoVencida; // a janela volta ao foco, e a sessão é conferida
        act(() => { window.dispatchEvent(new Event('focus')); });
        await entrar();

        expect(await screen.findByRole('link', { name: 'Fazer o primeiro pedido' })).toBeInTheDocument();
    });

    test('voltar aos pedidos sem finalizar esquece a escolha', async () => {
        await abrir();
        userEvent.click(await screen.findByRole('button', { name: 'Arroz' }));
        userEvent.click(screen.getByRole('link', { name: 'Voltar' }));
        userEvent.click(await screen.findByRole('link', { name: 'Fazer o primeiro pedido' }));
        expect(await screen.findByRole('button', { name: 'Arroz' })).toHaveAttribute('aria-pressed', 'false');
    });
});
