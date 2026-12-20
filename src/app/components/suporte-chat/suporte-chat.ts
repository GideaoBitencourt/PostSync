import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClienteIaService, MensagemSuporte } from '../cliente-ia.service';

@Component({
  selector: 'app-suporte-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './suporte-chat.html',
  styleUrls: ['./suporte-chat.css']
})
export class SuporteChat {

  // O app informa nome e saldo atual para o suporte poder responder "quantos pontos eu tenho?".
  @Input() nome = 'cliente';
  @Input() pontos = 0;

  @ViewChild('lista') lista?: ElementRef<HTMLDivElement>;

  aberto = false;
  mensagens: MensagemSuporte[] = [];
  entrada = '';
  carregando = false;
  erro: string | null = null;

  sugestoes = [
    'Como resgato meus pontos?',
    'Quantos pontos eu tenho?',
    'Quanto custa o etanol hoje?',
    'Como o frentista usa meu código?'
  ];

  constructor(private servico: ClienteIaService) {}

  alternar(): void {
    this.aberto = !this.aberto;
    if (this.aberto) this.rolarParaOFim();
  }

  async enviar(texto?: string): Promise<void> {
    const pergunta = (texto ?? this.entrada).trim();
    if (!pergunta || this.carregando) return;

    this.erro = null;
    this.mensagens.push({ role: 'user', texto: pergunta });
    this.entrada = '';
    this.carregando = true;
    this.rolarParaOFim();

    try {
      const resposta = await this.servico.perguntarSuporte(
        this.historicoParaEnvio(),
        { nome: this.nome, pontos: this.pontos }
      );
      this.mensagens.push({ role: 'model', texto: resposta });
    } catch (e) {
      // Remove a pergunta sem resposta e devolve o texto ao campo, para tentar de novo.
      this.mensagens.pop();
      this.entrada = pergunta;

      const mensagem = e instanceof Error ? e.message : '';
      this.erro = mensagem && mensagem !== 'Failed to fetch'
        ? mensagem
        : 'Não consegui falar com o suporte agora. Tente novamente em instantes.';
    } finally {
      this.carregando = false;
      this.rolarParaOFim();
    }
  }

  private historicoParaEnvio(): MensagemSuporte[] {
    const recentes = this.mensagens.slice(-8);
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