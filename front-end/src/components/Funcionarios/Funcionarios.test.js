import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../../App';
import { ok, paginado, recusa, semResposta, simularApi } from '../../testes/apiFalsa';

const maria = { id: 3, nome: 'Maria', email: 'maria@gmail.com', ativo: true };
const caio = { id: 5, nome: 'Caio', email: 'caio@gmail.com', ativo: false };

function abrir(endereco, respostas = {}) {
    const chamadas = simularApi({
        'get sessao': ok({ id: 6, nome: 'Administrador', perfil: 'administrador' }),
        'get pedido': paginado([]),
        'get funcionario': paginado([caio, maria]),
        'get funcionario/3': ok(maria),
        ...respostas,
    });
    window.history.pushState(null, '', endereco);
    render(<App />);
    return chamadas;
}

const botao = (name) => screen.getByRole('button', { name });
const campo = (rotulo) => screen.getByLabelText(rotulo);
const envios = (chamadas) => chamadas.filter(({ rota }) => /^(post|put)/.test(rota));

function preencher(valores) {
    Object.entries(valores).forEach(([rotulo, valor]) => {
        userEvent.clear(campo(rotulo));
        if (valor) userEvent.type(campo(rotulo), valor);
    });
}

test('003 CA08: pelo menu, o administrador cadastra e vê a conta na lista', async () => {
    let lista = [caio, maria];
    const chamadas = abrir('/pedidos', {
        'get funcionario': () => paginado(lista),
        'post funcionario': ({ nome, email }) => {
            const ana = { id: 7, nome, email, ativo: true };
            lista = [ana, ...lista];
            return ok(ana, 201);
        },
    });
    userEvent.click(await screen.findByRole('button', { name: 'Administrador' }));
    userEvent.click(screen.getByRole('link', { name: 'Funcionários' }));
    userEvent.click(await screen.findByRole('link', { name: 'Novo funcionário' }));

    preencher({ Nome: 'Ana', 'E-mail': 'ana@gmail.com', Senha: 'arroz-doce' });
    userEvent.click(botao('Salvar'));

    expect(await screen.findByText(/Conta de Ana criada/)).toBeInTheDocument();
    expect((await screen.findAllByRole('listitem')).map((item) => within(item).getByText(/@/).textContent))
        .toEqual(['ana@gmail.com', 'caio@gmail.com', 'maria@gmail.com']);
    expect(envios(chamadas)).toEqual([
        { rota: 'post funcionario', dados: { nome: 'Ana', email: 'ana@gmail.com', senha: 'arroz-doce' } },
    ]);
    expect(screen.queryByText(/arroz-doce/)).not.toBeInTheDocument();
});

test('a senha pode ser vista enquanto é digitada', async () => {
    abrir('/funcionarios/novo');
    await screen.findByLabelText('Senha');
    expect(campo('Senha')).toHaveAttribute('type', 'password');
    userEvent.click(botao('Mostrar senha'));
    expect(campo('Senha')).toHaveAttribute('type', 'text');
    userEvent.click(botao('Ocultar senha'));
    expect(campo('Senha')).toHaveAttribute('type', 'password');
});

test.each([
    ['003 CA12', recusa(400, 'DADOS_INVALIDOS', 'A senha nova tem no mínimo 8 caracteres.'), 'no mínimo 8 caracteres'],
    ['003 CA13', recusa(409, 'EMAIL_EM_USO', 'Este e-mail já está em uso por outra conta.'), 'já está em uso'],
    ['sem resposta', semResposta, 'Não foi possível falar com o servidor.'],
])('%s: a recusa aparece na tela e o que foi digitado continua', async (_caso, resposta, motivo) => {
    abrir('/funcionarios/novo', { 'post funcionario': resposta });
    await screen.findByLabelText('Nome');
    preencher({ Nome: 'Ana', 'E-mail': 'igor@gmail.com', Senha: '1234567' });
    userEvent.click(botao('Salvar'));

    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(campo('Nome')).toHaveValue('Ana');
    expect(campo('E-mail')).toHaveValue('igor@gmail.com');
    expect(campo('Senha')).toHaveValue('1234567');
    expect(botao('Salvar')).toBeEnabled();
    expect(window.location.pathname).toBe('/funcionarios/novo');
});

test('003 CA10: a edição vem preenchida, com a senha em branco', async () => {
    const chamadas = abrir('/funcionarios', {
        'put funcionario/3': ({ nome, email }) => ok({ ...maria, nome, email }),
    });
    userEvent.click(await screen.findByRole('link', { name: 'Editar Maria' }));
    expect(await screen.findByLabelText('Nome')).toHaveValue('Maria');
    expect(campo('E-mail')).toHaveValue('maria@gmail.com');
    expect(campo('Senha')).toHaveValue('');

    preencher({ Nome: 'Maria Silva' });
    userEvent.click(botao('Salvar'));
    expect(await screen.findByText('Conta de Maria Silva atualizada.')).toBeInTheDocument();
    expect(envios(chamadas)).toEqual([
        { rota: 'put funcionario/3', dados: { nome: 'Maria Silva', email: 'maria@gmail.com', senha: '' } },
    ]);
});

test('conta que não existe não abre o formulário', async () => {
    abrir('/funcionarios/3', {
        'get funcionario/3': recusa(404, 'FUNCIONARIO_NAO_ENCONTRADO', 'Funcionário não encontrado.'),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o funcionário.');
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
});

test('003 CA23 e CA24: desativa e reativa, e a situação muda depois da resposta', async () => {
    const chamadas = abrir('/funcionarios', {
        'put funcionario/3/ativo': ({ ativo }) => ok({ ...maria, ativo }),
    });
    const linha = () => within(screen.getAllByRole('listitem')[1]);
    await screen.findByText('Maria');
    expect(linha().getByText('Ativo')).toBeInTheDocument();
    expect(within(screen.getAllByRole('listitem')[0]).getByText('Desativado')).toBeInTheDocument();

    userEvent.click(botao('Desativar Maria'));
    expect(botao('Desativar Maria')).toBeDisabled();
    expect(await screen.findByRole('button', { name: 'Reativar Maria' })).toBeEnabled();
    expect(linha().getByText('Desativado')).toBeInTheDocument();

    userEvent.click(botao('Reativar Maria'));
    expect(await screen.findByRole('button', { name: 'Desativar Maria' })).toBeInTheDocument();
    expect(envios(chamadas).map(({ dados }) => dados)).toEqual([{ ativo: false }, { ativo: true }]);
});

test('se desativar falhar, avisa na própria conta e não muda a situação', async () => {
    abrir('/funcionarios', { 'put funcionario/3/ativo': semResposta });
    userEvent.click(await screen.findByRole('button', { name: 'Desativar Maria' }));
    const alerta = await screen.findByRole('alert');
    expect(screen.getAllByRole('listitem')[1]).toContainElement(alerta);
    expect(botao('Desativar Maria')).toBeEnabled();
});

test('lista vazia e falha na busca', async () => {
    let resposta = semResposta;
    abrir('/funcionarios', { 'get funcionario': () => resposta });
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    resposta = paginado([]);
    userEvent.click(tentar);
    expect(await screen.findByText('Ainda não há funcionários cadastrados.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Novo funcionário' })).toBeInTheDocument();
});

test('003 CA36: quem edita ou desativa uma conta da página 2 continua nela', async () => {
    const chamadas = abrir('/funcionarios?pagina=2', {
        'get funcionario': (_dados, consulta) => (consulta === 'pagina=2'
            ? paginado([maria], { total: 11, pagina: 2, paginas: 2 })
            : paginado([caio], { total: 11, paginas: 2 })),
        'put funcionario/3': ok(maria),
        'put funcionario/3/ativo': ({ ativo }) => ok({ ...maria, ativo }),
    });
    userEvent.click(await screen.findByRole('button', { name: 'Desativar Maria' }));
    expect(await screen.findByRole('button', { name: 'Reativar Maria' })).toBeInTheDocument();
    expect(screen.getByText('11 funcionários')).toBeInTheDocument();

    userEvent.click(screen.getByRole('link', { name: 'Editar Maria' }));
    await screen.findByLabelText('Nome');
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute('href', '/funcionarios?pagina=2');
    userEvent.click(botao('Salvar'));
    expect(await screen.findByText('Conta de Maria atualizada.')).toBeInTheDocument();
    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();
    expect(chamadas.filter(({ rota }) => rota === 'get funcionario').map(({ consulta }) => consulta))
        .toEqual(['pagina=2', 'pagina=2']);

    // A mensagem é da edição: ao trocar de página, ela sai.
    userEvent.click(screen.getByRole('link', { name: 'Anterior' }));
    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument();
    expect(screen.queryByText(/atualizada/)).not.toBeInTheDocument();
});
