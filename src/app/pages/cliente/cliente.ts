import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Informacoes } from '../../components/informacoes/informacoes';
import { OfertaIa } from '../../components/oferta-ia/oferta-ia';
import { SuporteChat } from '../../components/suporte-chat/suporte-chat';
import { PerfilCliente } from '../../components/cliente-ia.service';
import { AuthService } from '../../auth/auth';
import { RedemptionCodesService } from '../../services/redemption-codes';


interface FuelUp {
  date: Date;
  fuel: string;
  liters: number;
  total: number;
  pointsEarned: number;
  icon: string;
  iconColor: string;
}

interface Reward {
  points: number;
  discount: number;
  featured?: boolean;
}

interface CustomerNotification {
  title: string;
  message: string;
  time: string;
  icon: string;
  unread: boolean;
}

@Component({
  selector: 'app-cliente-painel',
  standalone: true,
  imports: [CommonModule, Informacoes, OfertaIa, SuporteChat],
  templateUrl: './cliente.html',
  styleUrls: ['./cliente.css']
})
export class Cliente {

  constructor(
    private authService: AuthService,
    private redemptionCodes: RedemptionCodesService
  ) { }

  get customerName(): string {
    return this.authService.currentUser?.nome ?? 'Cliente';
  }

  get customerEmail(): string {
    return this.authService.currentUser?.email ?? 'Email não disponível';
  }

  // ---------- preço em destaque ----------
  todayFuel = 'Gasolina Comum';
  todayPrice = 5.89;
  priceChange = -0.10; // negativo = queda em relação à semana passada

  otherPrices = [
    { fuel: 'Etanol', price: 4.35 },
    { fuel: 'Gasolina Aditivada', price: 6.73 }
  ];

  // ---------- histórico de abastecimentos ----------
  fuelUps: FuelUp[] = [
    { date: new Date(2026, 8, 12), fuel: 'Gasolina Comum', liters: 40.00, total: 235.60, pointsEarned: 23, icon: '⛽', iconColor: '#2F6FED' },
    { date: new Date(2026, 7, 28), fuel: 'Gasolina Comum', liters: 32.50, total: 191.75, pointsEarned: 19, icon: '⛽', iconColor: '#2F6FED' },
    { date: new Date(2026, 7, 14), fuel: 'Etanol', liters: 30.00, total: 123.00, pointsEarned: 12, icon: '🌱', iconColor: '#2E9E5B' },
    { date: new Date(2026, 7, 2), fuel: 'Gasolina Aditivada', liters: 45.00, total: 270.45, pointsEarned: 27, icon: '⛽', iconColor: '#D9A404' },
    { date: new Date(2026, 6, 15), fuel: 'Gasolina Comum', liters: 38.00, total: 223.42, pointsEarned: 22, icon: '⛽', iconColor: '#2F6FED' }
  ];

  // saldo de pontos: soma de todos os pontos ganhos no histórico de abastecimentos.
  // à medida que o cliente resgata descontos, esse valor vai sendo debitado (ver redeem()).
  pointsBalance = this.fuelUps.reduce((sum, f) => sum + f.pointsEarned, 0);

  nextMilestone = 1500;

  rewards: Reward[] = [
    { points: 50, discount: 1.00 },
    { points: 100, discount: 2.50 },
    { points: 200, discount: 5.00, featured: true }
  ];

  isMenuOpen = false;
  isProfileOpen = false;
  isNotificationsOpen = false;

  notifications: CustomerNotification[] = [
    {
      title: 'Pontos adicionados',
      message: 'Seu último abastecimento rendeu 23 pontos. Continue acumulando!',
      time: 'Hoje',
      icon: '🪙',
      unread: true
    },
    {
      title: 'Oferta especial para você',
      message: 'Passe no PostSync esta semana e aproveite condições especiais no etanol.',
      time: 'Ontem',
      icon: '🎉',
      unread: true
    },
    {
      title: 'Seu próximo benefício',
      message: 'Você está juntando pontos para liberar novos descontos.',
      time: 'Esta semana',
      icon: '⭐',
      unread: true
    }
  ];

  // ---------- modal de código de resgate ----------
  redeemedReward: Reward | null = null;
  redeemCode = '';
  redeemExpiresAt: Date | null = null;

  get progressPercent(): number {
    return Math.min(100, Math.round((this.pointsBalance / this.nextMilestone) * 100));
  }

  get pointsToNextMilestone(): number {
    return Math.max(0, this.nextMilestone - this.pointsBalance);
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    this.isNotificationsOpen = false;
  }

  openProfile(): void {
    this.isMenuOpen = false;
    this.isProfileOpen = true;
  }

  closeProfile(): void {
    this.isProfileOpen = false;
  }

  toggleNotifications(): void {
    this.isNotificationsOpen = !this.isNotificationsOpen;
    this.isMenuOpen = false;
    if (this.isNotificationsOpen) {
      this.notifications = this.notifications.map(notification => ({ ...notification, unread: false }));
    }
  }

  get unreadNotifications(): number {
    return this.notifications.filter(notification => notification.unread).length;
  }

  canRedeem(reward: Reward): boolean {
    return this.pointsBalance >= reward.points;
  }

  redeem(reward: Reward): void {
    if (!this.canRedeem(reward)) return;

    this.pointsBalance -= reward.points;
    this.redeemedReward = reward;

    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15);
    this.redeemExpiresAt = expires;
    this.redeemCode = this.redemptionCodes.issue(reward.discount, expires);
  }

  closeRedeemModal(): void {
    this.redeemedReward = null;
    this.redeemCode = '';
    this.redeemExpiresAt = null;
  }

  copyCode(): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(this.redeemCode).catch(() => { });
    }
  }

  // ---------- formatação ----------
  formatCurrency(value: number): string {
    return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  formatLiters(value: number): string {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' L';
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  formatNumber(value: number): string {
    return value.toLocaleString('pt-BR');
  }

  private _perfilIA?: PerfilCliente;
  get perfilIA(): PerfilCliente {
    return this._perfilIA ??= this.montarPerfil();
  }

  private montarPerfil(): PerfilCliente {
    const ordenados = [...this.fuelUps].sort((a, b) => b.date.getTime() - a.date.getTime());
    const ultimo = ordenados[0];
    const diasSemAbastecer = ultimo
      ? Math.max(0, Math.floor((Date.now() - ultimo.date.getTime()) / 86_400_000))
      : 0;

    const contagem = new Map<string, number>();
    for (const f of this.fuelUps) contagem.set(f.fuel, (contagem.get(f.fuel) ?? 0) + 1);
    const combustivelPreferido = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Gasolina Comum';

    const ticketMedio = this.fuelUps.length
      ? this.fuelUps.reduce((s, f) => s + f.total, 0) / this.fuelUps.length
      : 0;

    return {
      nome: this.customerName,
      diasSemAbastecer,
      combustivelPreferido,
      ticketMedio: Math.round(ticketMedio * 100) / 100,
      pontos: this.pointsBalance
    };
  }
}
