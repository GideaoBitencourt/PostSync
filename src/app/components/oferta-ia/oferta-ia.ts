import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClienteIaService, Oferta, PerfilCliente } from '../cliente-ia.service';

@Component({
  selector: 'app-oferta-ia',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './oferta-ia.html',
  styleUrls: ['./oferta-ia.css']
})
export class OfertaIa implements OnChanges {

  @Input() perfil?: PerfilCliente;

  oferta: Oferta | null = null;
  carregando = false;
  copiado = false;

  // Pede a oferta uma única vez por visita, para economizar a cota da IA.
  private solicitada = false;

  constructor(private servico: ClienteIaService) {}

  ngOnChanges(): void {
    if (this.perfil && !this.solicitada) {
      this.solicitada = true;
      this.carregar(this.perfil);
    }
  }

  private async carregar(perfil: PerfilCliente): Promise<void> {
    this.carregando = true;
    try {
      this.oferta = await this.servico.gerarOferta(perfil);
    } catch (e) {
      // A oferta é um extra: se o servidor estiver fora do ar, o card simplesmente não aparece.
      console.warn('Não foi possível carregar a oferta personalizada.', e);
      this.oferta = null;
    } finally {
      this.carregando = false;
    }
  }

  copiarCodigo(): void {
    if (!this.oferta || typeof navigator === 'undefined' || !navigator.clipboard) return;

    navigator.clipboard.writeText(this.oferta.codigo).then(() => {
      this.copiado = true;
      setTimeout(() => this.copiado = false, 2000);
    }).catch(() => {});
  }
}