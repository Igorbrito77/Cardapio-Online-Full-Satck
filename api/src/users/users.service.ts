import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Not, QueryFailedError } from 'typeorm';
import { type Pagina, paginar } from '../comum/paginacao';
import { Sessao } from '../sessao/entities/sessao.entity';
import { resumir } from '../sessao/token';
import type {
  CriarFuncionarioDto,
  EditarFuncionarioDto,
} from './dto/funcionario.dto';
import type { TrocarSenhaDto } from './dto/trocar-senha.dto';
import { User } from './entities/user.entity';
import { conferirSenha, gerarHash } from './senha';
import {
  EmailEmUso,
  FuncionarioNaoEncontrado,
  SenhaAtualIncorreta,
} from './users.erros';

export type Funcionario = Pick<User, 'id' | 'nome' | 'email' | 'ativo'>;

const CAMPOS = { id: true, nome: true, email: true, ativo: true } as const;
// Toda busca leva o perfil: para estes métodos, a conta de um administrador não existe.
const FUNCIONARIO = { perfil: 'funcionario' } as const;

@Injectable()
export class UsersService {
  constructor(@InjectDataSource() private readonly banco: DataSource) {}

  async listar(pagina: number): Promise<Pagina<Funcionario>> {
    const total = await this.banco.manager.countBy(User, FUNCIONARIO);
    return paginar(pagina, total, (corte) =>
      this.banco.manager.find(User, {
        select: CAMPOS,
        where: FUNCIONARIO,
        order: { nome: 'ASC', id: 'ASC' },
        ...corte,
      }),
    );
  }

  async buscar(id: number): Promise<Funcionario> {
    const funcionario = await this.banco.manager.findOne(User, {
      select: CAMPOS,
      where: { id, ...FUNCIONARIO },
    });
    if (!funcionario) throw new FuncionarioNaoEncontrado();
    return funcionario;
  }

  async criar({
    nome,
    email,
    senha,
  }: CriarFuncionarioDto): Promise<Funcionario> {
    const senhaHash = await gerarHash(senha);
    const { id } = await recusarEmailRepetido(
      this.banco.manager.save(User, { nome, email, senhaHash, ...FUNCIONARIO }),
    );
    return this.buscar(id);
  }

  /** Sem senha, a atual continua. Com senha, a pessoa precisa entrar de novo em todo lugar. */
  async editar(
    id: number,
    { nome, email, senha }: EditarFuncionarioDto,
  ): Promise<Funcionario> {
    const nova = senha ? { senhaHash: await gerarHash(senha) } : {};
    await recusarEmailRepetido(
      this.banco.transaction(async (manager) => {
        const { affected } = await manager.update(
          User,
          { id, ...FUNCIONARIO },
          { nome, email, ...nova },
        );
        if (!affected) throw new FuncionarioNaoEncontrado();
        if (senha) await manager.delete(Sessao, { usuarioId: id });
      }),
    );
    return this.buscar(id);
  }

  async mudarSituacao(id: number, ativo: boolean): Promise<Funcionario> {
    await this.banco.transaction(async (manager) => {
      const { affected } = await manager.update(
        User,
        { id, ...FUNCIONARIO },
        { ativo },
      );
      if (!affected) throw new FuncionarioNaoEncontrado();
      if (!ativo) await manager.delete(Sessao, { usuarioId: id });
    });
    return this.buscar(id);
  }

  /** Troca a senha de quem está logado e encerra as outras sessões dele. `token` é o da sessão em uso. */
  async trocarSenha(
    usuarioId: number,
    token: string,
    { senha_atual, senha_nova }: TrocarSenhaDto,
  ): Promise<void> {
    const { senhaHash } = await this.banco.manager.findOneOrFail(User, {
      select: { id: true, senhaHash: true },
      where: { id: usuarioId },
    });
    if (!(await conferirSenha(senha_atual, senhaHash))) {
      throw new SenhaAtualIncorreta();
    }
    const nova = await gerarHash(senha_nova);
    await this.banco.transaction(async (manager) => {
      // Só troca a senha que foi conferida: se o administrador definiu outra nesse meio-tempo, vale a dele.
      const { affected } = await manager.update(
        User,
        { id: usuarioId, senhaHash },
        { senhaHash: nova },
      );
      if (!affected) throw new SenhaAtualIncorreta();
      await manager.delete(Sessao, {
        usuarioId,
        tokenHash: Not(resumir(token)),
      });
    });
  }
}

/** Quem garante é o índice do banco, então dois cadastros ao mesmo tempo também não passam. */
async function recusarEmailRepetido<T>(gravacao: Promise<T>): Promise<T> {
  try {
    return await gravacao;
  } catch (erro) {
    if (
      erro instanceof QueryFailedError &&
      (erro.driverError as { constraint?: string }).constraint ===
        'UQ_usuario_email'
    ) {
      throw new EmailEmUso();
    }
    throw erro;
  }
}
