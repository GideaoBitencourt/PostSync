import { Injectable } from '@angular/core';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type UserRole = 'cliente' | 'frentista' | 'gerente';

export interface Perfil {
  id: string;
  nome: string;
  papel: UserRole;
}

export interface Resultado {
  ok: boolean;
  mensagem?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  private session: Session | null = null;
  private perfil: Perfil | null = null;

  /** Resolve quando a sessão salva (se houver) terminou de carregar. O guard espera por isso. */
  readonly pronto: Promise<void>;

  constructor() {
    this.pronto = this.restaurarSessao();

    // Mantém a sessão atualizada (renovação de token, logout em outra aba...).
    // Importante: não faça chamadas com await ao Supabase dentro deste callback.
    supabase.auth.onAuthStateChange((_evento, session) => {
      this.session = session;
      if (!session) this.perfil = null;
    });
  }

  get isLoggedIn(): boolean {
    return this.session !== null && this.perfil !== null;
  }

  get currentRole(): UserRole | null {
    return this.perfil?.papel ?? null;
  }

  get currentUser(): { nome: string; email: string; role: UserRole } | null {
    if (!this.session || !this.perfil) return null;
    return {
      nome: this.perfil.nome,
      email: this.session.user.email ?? '',
      role: this.perfil.papel
    };
  }

  /** Para onde mandar o usuário depois do login. O gerente usa a tela do frentista. */
  get rotaInicial(): 'cliente' | 'frentista' {
    return this.perfil?.papel === 'cliente' ? 'cliente' : 'frentista';
  }

  /** O gerente também pode acessar a área do frentista. */
  temAcesso(exigido: UserRole): boolean {
    const papel = this.perfil?.papel;
    if (!papel) return false;
    if (exigido === 'frentista') return papel === 'frentista' || papel === 'gerente';
    return papel === exigido;
  }

  async login(email: string, senha: string): Promise<Resultado> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha
    });

    if (error || !data.session) {
      return { ok: false, mensagem: this.traduzirErro(error?.message) };
    }

    this.session = data.session;
    return this.finalizarEntrada();
  }

  async register(nome: string, email: string, senha: string): Promise<Resultado> {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } }
    });

    if (error) {
      return { ok: false, mensagem: this.traduzirErro(error.message) };
    }

    // Sem sessão = o projeto exige confirmar o email antes do primeiro login.
    if (!data.session) {
      return { ok: false, mensagem: 'Conta criada! Confirme seu email para poder entrar.' };
    }

    this.session = data.session;
    return this.finalizarEntrada();
  }

  async logout(): Promise<void> {
    await supabase.auth.signOut();
    this.session = null;
    this.perfil = null;
  }

  // ---------- internos ----------

  private async finalizarEntrada(): Promise<Resultado> {
    const carregou = await this.carregarPerfil();

    if (!carregou) {
      await supabase.auth.signOut();
      this.session = null;
      return { ok: false, mensagem: 'Não foi possível carregar seu perfil. Tente novamente.' };
    }

    return { ok: true };
  }

  private async restaurarSessao(): Promise<void> {
    const { data } = await supabase.auth.getSession();
    this.session = data.session;
    if (this.session) {
      await this.carregarPerfil();
    }
  }

  private async carregarPerfil(): Promise<boolean> {
    if (!this.session) return false;

    const { data, error } = await supabase
      .from('perfis')
      .select('id, nome, papel')
      .eq('id', this.session.user.id)
      .single();

    if (error || !data) {
      this.perfil = null;
      return false;
    }

    this.perfil = data as Perfil;
    return true;
  }

  private traduzirErro(mensagem?: string): string {
    const m = (mensagem ?? '').toLowerCase();

    if (m.includes('invalid login credentials')) return 'Email ou senha incorretos.';
    if (m.includes('already registered')) return 'Este email já está cadastrado.';
    if (m.includes('email not confirmed')) return 'Confirme seu email antes de entrar.';
    if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (m.includes('password')) return 'A senha não atende aos requisitos (mínimo de 6 caracteres).';
    if (m.includes('fetch') || m.includes('network')) return 'Sem conexão com o servidor. Verifique sua internet.';

    return 'Não foi possível concluir. Tente novamente.';
  }
}