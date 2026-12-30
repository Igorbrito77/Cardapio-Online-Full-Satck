import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThan, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { conferirSenha } from '../users/senha';
import type { CredenciaisDto } from './dto/credenciais.dto';
import { Sessao } from './entities/sessao.entity';
import { CredenciaisInvalidas } from './sessao.erros';

const DURACAO_EM_MS = 8 * 60 * 60 * 1000;

@Injectable()
export class SessaoService {
  constructor(
    @InjectRepository(Sessao) private readonly sessoes: Repository<Sessao>,
    @InjectRepository(User) private readonly usuarios: Repository<User>,
  ) {}

  async entrar({
    email,
    senha,
  }: CredenciaisDto): Promise<{ usuario: User; token: string }> {
    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.senhaHash')
      .where('lower(trim(u.email)) = lower(trim(:email))', { email })
      .getOne();
    const confere = await conferirSenha(senha, usuario?.senhaHash);
    if (!usuario || !confere) throw new CredenciaisInvalidas();
    return { usuario, token: await this.abrir(usuario.id) };
  }

  /** Usuário da sessão em vigor, ou null se ela não existir, tiver sido encerrada ou estiver vencida. */
  async identificar(token: string): Promise<User | null> {
    const sessao = await this.sessoes.findOne({
      where: { tokenHash: resumir(token), expiraEm: MoreThan(new Date()) },
      relations: { usuario: true },
    });
    return sessao?.usuario ?? null;
  }

  async sair(token: string): Promise<void> {
    await this.sessoes.delete({ tokenHash: resumir(token) });
  }

  private async abrir(usuarioId: number): Promise<string> {
    const agora = new Date();
    await this.sessoes.delete({ expiraEm: LessThanOrEqual(agora) });

    const token = randomBytes(32).toString('base64url');
    await this.sessoes.insert({
      tokenHash: resumir(token),
      usuarioId,
      expiraEm: new Date(agora.getTime() + DURACAO_EM_MS),
    });
    return token;
  }
}

/** O token já é aleatório e longo, então um hash rápido basta. */
export function resumir(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
