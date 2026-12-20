import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssistenteService, MensagemChat } from './assistente.service';

@Component({
  selector: 'app-assistente',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assistente.html',
  styleUrls: ['./assistente.css']
})
export class Assistente {

  @ViewChild('lista') lista?: ElementRef<HTMLDivElement>;

  mensagens: MensagemChat[] = [];
  entrada = '';
  carregando = false;
  erro: string | null = null;

  sugestoes = [
    'Quanto vendemos de etanol ontem?',
    'Qual bomba teve mais paradas nos últimos 30 dias?',
    'Faça um resumo de ontem',
    'Quais foram as ocorrências da última semana?'
  ];

  constructor(private servico: AssistenteService) {}

  async enviar(texto?: string): Promise<void> {
    const pergunta = (texto ?? this.entrada).trim();
    if (!pergunta || this.carregando) return;

    this.erro = null;
    this.mensagens.push({ role: 'user', texto: pergunta });
    this.entrada = '';
    this.carregando = true;
    this.rolarParaOFim();

    try {
      const resposta = await this.servico.perguntar(this.historicoParaEnvio());
      this.mensagens.push({ role: 'model', texto: resposta });
    } catch (e) {
      // Remove a pergunta sem resposta e devolve o texto ao campo, para tentar de novo.
      this.mensagens.pop();
      this.entrada = pergunta;

      const mensagem = e instanceof Error ? e.message : '';
      this.erro = mensagem && mensagem !== 'Failed to fetch'
        ? mensagem
        : 'Não consegui falar com o servidor do assistente. Ele está rodando?';
    } finally {
      this.carregando = false;
      this.rolarParaOFim();
    }
  }

  limpar(): void {
    this.mensagens = [];
    this.erro = null;
  }

  // Envia só as últimas mensagens e garante que o histórico comece com uma pergunta do usuário.
  private historicoParaEnvio(): MensagemChat[] {
    const recentes = this.mensagens.slice(-10);
    while (recentes.length && recentes[0].role === 'model') {
      recentes.shift();
    }
    return recentes;
  }

  private rolarParaOFim(): void {
    setTimeout(() => {
      const el = this.lista?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
}