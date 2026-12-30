import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, paginado, recusa, simularApi } from '../../testes/apiFalsa';

async function trocar(resposta) {
    const chamadas = simularApi({
        'get sessao': ok({ id: 4, nome: 'Melissa', perfil: 'funcionario' }),
        'get pedido': paginado([]),
        'put senha': resposta,
    });
    window.history.pushState(null, '', '/pedidos');
    render(<App />);
    userEvent.click(await screen.findByRole('button', { name: 'Melissa' }));
    userEvent.click(screen.getByRole('link', { name: 'Trocar senha' }));
    userEvent.type(await screen.findByLabelText('Senha atual'), '123');
    userEvent.type(screen.getByLabelText('Senha nova'), 'feijoada-1');
    userEvent.click(screen.getByRole('button', { name: 'Trocar senha' }));
    return chamadas;
}

test('003 CA26: troca a senha, avisa e limpa os campos', async () => {
    const chamadas = await trocar(ok('', 204));
    expect(await screen.findByText(/Senha trocada/)).toBeInTheDocument();
    expect(screen.getByLabelText('Senha atual')).toHaveValue('');
    expect(screen.getByLabelText('Senha nova')).toHaveValue('');
    expect(chamadas).toContainEqual({ rota: 'put senha', dados: { senha_atual: '123', senha_nova: 'feijoada-1' } });
});

test('003 CA27: a recusa aparece, e a pessoa continua na tela', async () => {
    await trocar(recusa(400, 'SENHA_ATUAL_INCORRETA', 'A senha atual está errada.'));
    expect(await screen.findByRole('alert')).toHaveTextContent('A senha atual está errada.');
    expect(screen.queryByText(/Senha trocada/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Senha nova')).toHaveValue('feijoada-1');
    expect(window.location.pathname).toBe('/senha');
});
