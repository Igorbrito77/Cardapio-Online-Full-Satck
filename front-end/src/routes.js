import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { RotaDeVisitante, RotaPrivada, SessaoProvider } from './sessao';
import LoginForm from './components/LoginForm';
import PaginaInicial from './components/PaginaInicial';
import ListaPedido from './components/ListaPedido';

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
                    </Route>
                </Routes>
            </BrowserRouter>
        </SessaoProvider>
    );
}
