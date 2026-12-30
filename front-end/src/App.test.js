import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from './App';
import { ok, recusa, semResposta, semSessao, sessaoVencida, simularApi } from './testes/apiFalsa';

const logado = { 'get sessao': ok({ id: 1, nome: 'Igor' }), 'get pedido': ok([]), 'get alimento': ok([]) };

function abrir(endereco) {
    window.history.pushState(null, '', endereco);
    return render(<App />);
}

async function preencherEEntrar(email, senha) {
    await screen.findByRole('button', { name: 'Entrar' });
    if (email) userEvent.type(screen.getByLabelText('E-mail'), email);
    if (senha) userEvent.type(screen.getByLabelText('Senha'), senha);
    userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

beforeEach(() => localStorage.clear());

test('002 CA07: os campos têm rótulo visível, e só há opção que funciona', async () => {
    simularApi({ 'get sessao': semSessao });
    abrir('/');
    expect((await screen.findByText('E-mail')).tagName).toBe('LABEL');
    expect(screen.getByText('Senha').tagName).toBe('LABEL');
    expect(screen.queryByText(/Não tenho cadastro/)).not.toBeInTheDocument();
});

test('CA01: entrar leva aos pedidos, com o nome no cabeçalho', async () => {
    let sessao = semSessao;
    const chamadas = simularApi({
        ...logado,
        'get sessao': () => sessao,
        'post sessao': () => (sessao = ok({ id: 1, nome: 'Igor' })),
    });
    abrir('/');
    await preencherEEntrar('igor@gmail.com', '123');

    expect(await screen.findByRole('button', { name: 'Igor' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/pedidos');
    expect(chamadas).toContainEqual({ rota: 'post sessao', dados: { email: 'igor@gmail.com', senha: '123' } });
});

test.each([
    ['sem a senha', 'igor@gmail.com', ''],
    ['sem o e-mail', '', '123'],
])('CA02: a tela recusa o login %s', async (_caso, email, senha) => {
    const chamadas = simularApi({ 'get sessao': semSessao });
    abrir('/');
    await preencherEEntrar(email, senha);

    expect(await screen.findByRole('alert')).toHaveTextContent('Informe o e-mail e a senha.');
    expect(chamadas.map(({ rota }) => rota)).not.toContain('post sessao');
});

test('CA03: mostra na tela o motivo da recusa e deixa tentar de novo', async () => {
    simularApi({
        'get sessao': semSessao,
        'post sessao': recusa(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha inválidos.'),
    });
    abrir('/');
    await preencherEEntrar('igor@gmail.com', 'errada');

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    expect(screen.getByLabelText('E-mail')).toHaveValue('igor@gmail.com');
});

test('avisa quando o servidor não responde ao login', async () => {
    simularApi({ 'get sessao': semSessao, 'post sessao': semResposta });
    abrir('/');
    await preencherEEntrar('igor@gmail.com', '123');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor.');
});

test.each(['/pedidos', '/lista'])('CA07: sem sessão, %s leva ao login com o aviso', async (endereco) => {
    simularApi({ 'get sessao': semSessao });
    abrir(endereco);

    expect(await screen.findByText('Entre para continuar.')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
});

test('abrir o login direto não mostra aviso', async () => {
    simularApi({ 'get sessao': semSessao });
    abrir('/');
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('quem já entrou não vê o login de novo', async () => {
    simularApi(logado);
    abrir('/');
    await waitFor(() => expect(window.location.pathname).toBe('/pedidos'));
});

test('CA08: sair encerra a sessão na API e volta ao login, sem aviso', async () => {
    const chamadas = simularApi({ ...logado, 'delete sessao': ok('', 204) });
    abrir('/pedidos');
    userEvent.click(await screen.findByRole('button', { name: 'Igor' }));
    userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(chamadas.map(({ rota }) => rota)).toContain('delete sessao');
});

test('enquanto sai, o botão fica desabilitado e só vai uma chamada', async () => {
    const chamadas = simularApi({ ...logado, 'delete sessao': new Promise(() => {}) });
    abrir('/pedidos');
    userEvent.click(await screen.findByRole('button', { name: 'Igor' }));
    userEvent.dblClick(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('button', { name: 'Saindo...' })).toBeDisabled();
    expect(chamadas.filter(({ rota }) => rota === 'delete sessao')).toHaveLength(1);
});

test('CA08: se a API não encerrar a sessão, a tela não diz que saiu', async () => {
    simularApi({ ...logado, 'delete sessao': semResposta });
    abrir('/pedidos');
    userEvent.click(await screen.findByRole('button', { name: 'Igor' }));
    userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByText(/Sua sessão continua aberta/)).toBeInTheDocument();
    expect(window.location.pathname).toBe('/pedidos');
});

test('002 CA06: o logo leva aos pedidos, e o menu fecha com Esc', async () => {
    simularApi(logado);
    abrir('/lista');
    const nome = await screen.findByRole('button', { name: 'Igor' });
    userEvent.click(nome);
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    userEvent.keyboard('{esc}');
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    expect(nome).toHaveFocus();

    userEvent.click(screen.getByRole('link', { name: 'Cardápio Diário' }));
    expect(await screen.findByRole('heading', { name: /Pedidos anteriores/ })).toBeInTheDocument();
});

test('CA09: sessão vencida durante o uso leva ao login com o aviso', async () => {
    simularApi({ ...logado, 'get pedido': sessaoVencida });
    abrir('/pedidos');

    expect(await screen.findByText('Sua sessão terminou. Entre de novo para continuar.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
});

test('CA09: com a sessão vencida, "Novo pedido" leva ao login, e não ao cardápio', async () => {
    let sessao = ok({ id: 1, nome: 'Igor' });
    simularApi({
        ...logado,
        'get sessao': () => sessao,
        'get pedido': ok([{ id: 1, numero: 71, data: '2026-12-29T12:00:00.000Z', alimentos: [{ id: 1, nome: 'Arroz' }] }]),
    });
    abrir('/pedidos');
    await screen.findByText(/71/);

    sessao = sessaoVencida;
    userEvent.click(screen.getByRole('link', { name: 'Novo pedido' }));
    expect(await screen.findByText('Sua sessão terminou. Entre de novo para continuar.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
});

test('se outra aba trocou de usuário, a volta à janela mostra o nome e os pedidos dele', async () => {
    let sessao = ok({ id: 1, nome: 'Igor' });
    let pedidos = ok([{ id: 1, numero: 71, data: '2026-12-29T12:00:00.000Z', alimentos: [{ id: 1, nome: 'Arroz' }] }]);
    simularApi({ ...logado, 'get sessao': () => sessao, 'get pedido': () => pedidos });
    abrir('/pedidos');
    await screen.findByText('Pedido nº 71');

    sessao = ok({ id: 2, nome: 'João' });
    pedidos = ok([]);
    fireEvent.focus(window);
    expect(await screen.findByRole('button', { name: 'João' })).toBeInTheDocument();
    expect(await screen.findByText(/Você ainda não fez pedidos/)).toBeInTheDocument();
    expect(screen.queryByText('Pedido nº 71')).not.toBeInTheDocument();
});

test('sem resposta ao verificar a sessão, oferece tentar de novo', async () => {
    let resposta = semResposta;
    simularApi({ ...logado, 'get sessao': () => resposta });
    abrir('/pedidos');
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });

    resposta = ok({ id: 1, nome: 'Igor' });
    userEvent.click(tentar);
    expect(await screen.findByRole('button', { name: 'Igor' })).toBeInTheDocument();
});

test('apaga do navegador os dados que a versão anterior guardava', async () => {
    localStorage.setItem('usuario_id', '1');
    localStorage.setItem('usuario_email', 'igor@gmail.com');
    simularApi({ 'get sessao': semSessao });
    abrir('/');
    await screen.findByRole('button', { name: 'Entrar' });
    expect(localStorage).toHaveLength(0);
});
