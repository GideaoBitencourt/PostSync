import { Injectable } from '@angular/core';

export interface PerfilCliente {
  nome: string;
  diasSemAbastecer: number;
  combustivelPreferido: string;
  ticketMedio: number;
  pontos: number;
}

export interface Oferta {
  titulo: string;
  mensagem: string;
  beneficio: string;
  validade_dias: number;
  codigo: string;
  origem: 'ia' | 'padrao';
}

export interface MensagemSuporte {
  role: 'user' | 'model';
  texto: string;
}

// Endereço do backend. Em produção, troque pela URL onde ele estiver hospedado.
const API_BASE = 'https://postsync-btji.onrender.com/api';

@Injectable({ providedIn: 'root' })
export class ClienteIaService {

  async gerarOferta(perfil: PerfilCliente): Promise<Oferta> {
    return this.post<Oferta>('/oferta', { perfil });
  }

  async validarCodigoOferta(codigo: string): Promise<'valid' | 'invalid' | 'expired' | 'used'> {
    const dados = await this.post<{ resultado: 'valid' | 'invalid' | 'expired' | 'used' }>(
      '/oferta/validar',
      { codigo }
    );
    return dados.resultado;
  }

  async perguntarSuporte(mensagens: MensagemSuporte[], perfil: Pick<PerfilCliente, 'nome' | 'pontos'>): Promise<string> {
    const dados = await this.post<{ resposta: string }>('/suporte', { mensagens, perfil });
    return dados.resposta;
  }

  private async post<T>(caminho: string, corpo: unknown): Promise<T> {
    const resposta = await fetch(API_BASE + caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo)
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(dados.erro || 'Erro ao falar com o servidor.');
    }

    return dados as T;
  }
}
