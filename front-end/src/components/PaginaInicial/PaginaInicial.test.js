import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, recusa, semResposta, sessaoVencida, simularApi } from '../../testes/apiFalsa';

const alimentos = [
    ['Arroz', 'Acompanhamento'], ['Feijão', 'Acompanhamento'], ['Lasanha', 'Proteína'], ['Peixe frito', 'Proteína'],
    ['Coca-Cola', 'Bebida'], ['Pavê de Bis', 'Sobremesa'],
].map(([nome, categoria_nome], i) => ({ id: i + 1, nome, categoria_nome, foto_url: 'http://foto' }));

const botao = (name) => screen.getByRole('button', { name });
const envios = (chamadas) => chamadas.filter(({ rota }) => rota === 'post pedido');

async function abrir(respostas = {}) {
    const chamadas = simularApi({
        'get sessao': ok({ nome: 'Igor' }),
        'get alimento': ok(alimentos),
        'get pedido': ok([]),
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
    userEvent.click(botao('Finalizar Pedido'));
    return chamadas;
}

beforeEach(() => {
    window.alert = () => { throw new Error('alert não pode ser usado'); };
});

test('escolha única troca o item, e acompanhamento acumula', async () => {
    const chamadas = await escolherEAbrirResumo(
        ok({ id: 1, numero: 1 }, 201), 'Arroz', 'Feijão', 'Lasanha', 'Peixe frito', 'Pavê de Bis', 'Pavê de Bis',
    );
    expect(botao('Peixe frito')).toHaveAttribute('aria-pressed', 'true');
    expect(botao('Lasanha')).toHaveAttribute('aria-pressed', 'false');
    const resumo = within(screen.getByRole('dialog', { name: 'Seu pedido' }));
    expect(resumo.getByText('Arroz, Feijão')).toBeInTheDocument();
    expect(resumo.getByText('Peixe frito')).toBeInTheDocument();

    userEvent.click(botao('Confirmar'));
    await screen.findByText('Pedido Finalizado!');
    expect(envios(chamadas)).toEqual([{ rota: 'post pedido', dados: { alimento_ids: [1, 2, 4] } }]);
    userEvent.click(botao('OK'));
    await waitFor(() => expect(window.location.pathname).toBe('/pedidos'));
});

test('sem nenhum item, avisa e não abre o resumo', async () => {
    await escolherEAbrirResumo(undefined);
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha pelo menos um item');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    userEvent.click(botao('Arroz'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('CA17: clique repetido envia um só pedido, e o sucesso espera a resposta', async () => {
    let responder;
    const resposta = new Promise((resolve) => { responder = resolve; });
    const chamadas = await escolherEAbrirResumo(resposta, 'Arroz');

    userEvent.dblClick(botao('Confirmar'));
    expect(await screen.findByRole('button', { name: 'Enviando...' })).toBeDisabled();
    expect(botao('Fechar')).toBeDisabled();
    userEvent.keyboard('{esc}');
    expect(screen.getByRole('dialog', { name: 'Seu pedido' })).toBeInTheDocument();
    expect(screen.queryByText('Pedido Finalizado!')).not.toBeInTheDocument();

    await act(async () => responder(ok({ id: 1, numero: 1 }, 201)));
    expect(await screen.findByText('Pedido Finalizado!')).toBeInTheDocument();
    expect(envios(chamadas)).toHaveLength(1);
});

test.each([
    [recusa(400, 'PEDIDO_INVALIDO', 'Um dos itens escolhidos não está no cardápio.'), 'não está no cardápio'],
    [recusa(500, 'ERRO_INTERNO', 'Algo deu errado do nosso lado. Tente de novo.'), 'Algo deu errado'],
])('CA18: a recusa aparece na tela e a escolha continua marcada', async (resposta, motivo) => {
    const chamadas = await escolherEAbrirResumo(resposta, 'Arroz', 'Lasanha');
    userEvent.click(botao('Confirmar'));

    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(screen.queryByText('Pedido Finalizado!')).not.toBeInTheDocument();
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
    expect(screen.queryByText('Pedido Finalizado!')).not.toBeInTheDocument();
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
    expect(botao('Finalizar Pedido')).toHaveFocus();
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
    expect(screen.queryByRole('button', { name: 'Finalizar Pedido' })).not.toBeInTheDocument();
});

test('se o cardápio não carregar, avisa e tenta de novo', async () => {
    let resposta = semResposta;
    await abrir({ 'get alimento': () => resposta });
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.queryByRole('button', { name: 'Finalizar Pedido' })).not.toBeInTheDocument();

    resposta = ok(alimentos);
    userEvent.click(tentar);
    expect(await screen.findByRole('button', { name: 'Arroz' })).toBeInTheDocument();
});
