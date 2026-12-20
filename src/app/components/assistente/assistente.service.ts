import { Injectable } from '@angular/core';

export interface MensagemChat {
  role: 'user' | 'model';
  texto: string;
}

// Endereço do backend do assistente. Em produção, troque pela URL onde ele estiver hospedado.
const API_URL = 'http://localhost:3000/api/assistente';

@Injectable({ providedIn: 'root' })
export class AssistenteService {

  async perguntar(mensagens: MensagemChat[]): Promise<string> {
    const resposta = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensagens })
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(dados.erro || 'Erro ao falar com o assistente.');
    }

    return dados.resposta as string;
  }
}