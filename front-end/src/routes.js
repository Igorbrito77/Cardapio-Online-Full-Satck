import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { RotaDeAdministrador, RotaDeVisitante, RotaPrivada, SessaoProvider } from './sessao';
import LoginForm from './components/LoginForm';
import PaginaInicial from './components/PaginaInicial';
import ListaPedido from './components/ListaPedido';
import ResumoDoDia from './components/ResumoDoDia';
import TrocarSenha from './components/TrocarSenha';
import Funcionarios from './components/Funcionarios';
import { EditarFuncionario, NovoFuncionario } from './components/FormularioFuncionario';

export default function AppRoutes() {
    return (
        <SessaoProvider>
            <BrowserRouter>
                <Routes>
                    <Route element={<RotaDeVisitante />}>
                        <Route path="/" element={<LoginForm />} />
                    </Route>
                    <Route element={<RotaPrivada />}>
                        <Route path="/pedidos" element={<ListaPedido />} />
                        <Route path="/lista" element={<PaginaInicial />} />
                        <Route path="/senha" element={<TrocarSenha />} />
                        <Route element={<RotaDeAdministrador />}>
                            <Route path="/resumo" element={<ResumoDoDia />} />
                            <Route path="/funcionarios" element={<Funcionarios />} />
                            <Route path="/funcionarios/novo" element={<NovoFuncionario />} />
                            <Route path="/funcionarios/:id" element={<EditarFuncionario />} />
                        </Route>
                    </Route>
                </Routes>
            </BrowserRouter>
        </SessaoProvider>
    );
}
