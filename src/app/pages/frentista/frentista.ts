import { Assistente } from '../../components/assistente/assistente';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth'; // ajuste o caminho conforme sua pasta
import { FormsModule } from '@angular/forms';
import { RedemptionCodesService } from '../../services/redemption-codes';
import { ClienteIaService } from '../../components/cliente-ia.service';

export type PumpStatus = 'livre' | 'ocupado' | 'pausado' | 'manutencao';

export interface Occurrence {
  time: Date;
  note: string;
}

export interface TransactionSummary {
  customerName: string;
  fuelType: string;
  requestedLiters: number;
  liters: number;
  pricePerLiter: number;
  grossAmount: number;
  discountAmount: number;
  totalAmount: number;
  bonusPoints: number;
  couponCode?: string;
  finishedAt: Date;
}

export interface Pump {
  id: number;
  label: string;
  status: PumpStatus;
  fuelType?: string;
  nozzle?: number;
  pricePerLiter?: number;
  volume?: number;
  targetVolume?: number;
  litersPerSecond?: number;
  startTime?: Date;
  attendant?: string;
  customerName?: string;
  discountPerLiter?: number;
  discountLimitLiters?: number;
  fixedDiscount?: number;
  bonusPoints?: number;
  couponCode?: string;
  lastTransaction?: TransactionSummary;
  maintenanceReason?: string;
  occurrences: Occurrence[];
}

const FUELS: { name: string; price: number }[] = [
  { name: 'Gasolina Comum', price: 5.77 },
  { name: 'Gasolina Aditivada', price: 6.09 },
  { name: 'Etanol', price: 4.29 },
  { name: 'Diesel S10', price: 6.15 }
];

const ATTENDANTS = ['João Marcos', 'Carla Souza', 'Rafael Lima', 'Beatriz Alves'];
const CUSTOMERS = ['Lucas Almeida', 'Ricardo Santos', 'Marina Costa', 'Ana Souza', 'Pedro Lima'];

function randomCustomerName(): string {
  return CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
}

function randomTargetLiters(): number {
  return Math.floor(Math.random() * 46) + 5;
}

const initialTargetVolume = randomTargetLiters();

@Component({
  selector: 'app-frentista-painel',
  standalone: true,
  imports: [CommonModule, FormsModule, Assistente],
  templateUrl: './frentista.html',
  styleUrls: ['./frentista.css']
})
export class Frentista implements OnInit, OnDestroy {

  pumps: Pump[] = [
    { id: 1, label: 'BOMBA 01', status: 'livre', occurrences: [] },
    {
      id: 2,
      label: 'BOMBA 02',
      status: 'ocupado',
      fuelType: 'Gasolina Comum',
      nozzle: 2,
      pricePerLiter: 5.77,
      volume: Math.round(initialTargetVolume * 0.49 * 100) / 100,
      targetVolume: initialTargetVolume,
      litersPerSecond: 0.18,
      startTime: this.minutesAgo(5, 42),
      attendant: 'João Marcos',
      customerName: randomCustomerName(),
      occurrences: []
    },
    { id: 3, label: 'BOMBA 03', status: 'livre', occurrences: [] },
    {
      id: 4,
      label: 'BOMBA 04',
      status: 'manutencao',
      maintenanceReason: 'Bico com vazamento — aguardando técnico',
      occurrences: []
    }
  ];

  selectedPump: Pump | null = null;
  now: Date = new Date();

  codigoCliente: string = '';
  mensagemCliente: string = '';
  mensagemClienteTipo: 'success' | 'error' = 'success';

  movementHistory: { label: string; count: number }[] = [];

  private tickId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.buildMovementHistory();
    this.tickId = setInterval(() => this.tick(), 1000);
  }

  ngOnDestroy(): void {
    if (this.tickId) clearInterval(this.tickId);
  }

  async inserirCodigoCliente(): Promise<void> {
    if (!this.codigoCliente.trim()) {
      this.mensagemCliente = 'Digite o código do cliente.';
      this.mensagemClienteTipo = 'error';
      return;
    }

    const pump = this.selectedPump;
    if (!pump) {
      this.mensagemCliente = 'Abra uma bomba para validar o cupom.';
      this.mensagemClienteTipo = 'error';
      return;
    }

    const isActive = pump.status === 'ocupado' || pump.status === 'pausado';
    if (!isActive && !pump.lastTransaction) {
      this.mensagemCliente = 'Não há um abastecimento para aplicar este cupom.';
      this.mensagemClienteTipo = 'error';
      return;
    }
    if (pump.couponCode || pump.lastTransaction?.couponCode) {
      this.mensagemCliente = 'Esta compra já tem um cupom aplicado.';
      this.mensagemClienteTipo = 'error';
      return;
    }

    const codigo = this.codigoCliente.trim().toUpperCase();
    let status: 'valid' | 'invalid' | 'expired' | 'used';
    let descontoPorLitro = 0;
    let limiteLitros = 0;
    let descontoFixo = 0;
    let pontosBonus = 0;

    if (codigo.startsWith('OFR-')) {
      try {
        const validacao = await this.clienteIa.validarCodigoOferta(codigo);
        status = validacao.resultado;
        if (status === 'valid') {
          descontoPorLitro = validacao.descontoPorLitro ?? 0;
          limiteLitros = validacao.limiteLitros ?? 0;
          pontosBonus = validacao.pontosBonus ?? 0;
        }
      } catch {
        this.mensagemCliente = 'Não foi possível verificar o cupom. Confira a conexão e tente novamente.';
        this.mensagemClienteTipo = 'error';
        return;
      }
    } else {
      const validacao = this.redemptionCodes.redeem(codigo);
      status = validacao.status;
      if (status === 'valid') {
        descontoFixo = validacao.discountAmount ?? 0;
      }
    }

    this.mensagemClienteTipo = status === 'valid' ? 'success' : 'error';

    switch (status) {
      case 'valid':
        this.aplicarCupom(pump, codigo, { descontoPorLitro, limiteLitros, descontoFixo, pontosBonus });
        this.mensagemCliente = pontosBonus
          ? `Cupom validado! Cliente receberá ${pontosBonus} pontos bônus.`
          : 'Cupom validado! Desconto aplicado ao abastecimento.';
        this.codigoCliente = '';
        break;
      case 'used':
        this.mensagemCliente = 'Este código já foi utilizado.';
        break;
      case 'expired':
        this.mensagemCliente = 'Este código expirou. Peça ao cliente para resgatar novamente.';
        break;
      default:
        this.mensagemCliente = 'Código inválido. Confira o código gerado no app do cliente.';
    }
  }

  private aplicarCupom(
    pump: Pump,
    codigo: string,
    beneficio: { descontoPorLitro: number; limiteLitros: number; descontoFixo: number; pontosBonus: number }
  ): void {
    if (pump.lastTransaction && pump.status === 'livre') {
      const transacao = pump.lastTransaction;
      const litrosElegiveis = Math.min(transacao.liters, beneficio.limiteLitros);
      const desconto = Math.min(
        transacao.grossAmount,
        litrosElegiveis * beneficio.descontoPorLitro + beneficio.descontoFixo
      );
      transacao.discountAmount = desconto;
      transacao.totalAmount = Math.max(0, transacao.grossAmount - desconto);
      transacao.bonusPoints = beneficio.pontosBonus;
      transacao.couponCode = codigo;
      return;
    }

    pump.discountPerLiter = beneficio.descontoPorLitro;
    pump.discountLimitLiters = beneficio.limiteLitros;
    pump.fixedDiscount = beneficio.descontoFixo;
    pump.bonusPoints = beneficio.pontosBonus;
    pump.couponCode = codigo;
  }

  // ---------- simulação em tempo real ----------
  private tick(): void {
    this.now = new Date();

    for (const pump of this.pumps) {
      if (pump.status === 'ocupado' && pump.litersPerSecond) {
        pump.volume = (pump.volume ?? 0) + pump.litersPerSecond;

        if (pump.targetVolume && pump.volume >= pump.targetVolume) {
          this.finishPump(pump);
          continue;
        }
      }

      const podeIniciarNovoAbastecimento = !pump.lastTransaction || !!pump.lastTransaction.couponCode;
      if (pump.status === 'livre' && podeIniciarNovoAbastecimento && Math.random() < 0.02) {
        this.startPump(pump);
      }
    }

    if (this.selectedPump) {
      const updated = this.pumps.find(p => p.id === this.selectedPump!.id);
      if (updated) this.selectedPump = updated;
    }
  }

  private startPump(pump: Pump): void {
    const fuel = FUELS[Math.floor(Math.random() * FUELS.length)];
    pump.status = 'ocupado';
    pump.fuelType = fuel.name;
    pump.pricePerLiter = fuel.price;
    pump.nozzle = Math.random() < 0.5 ? 1 : 2;
    pump.volume = 0;
    pump.targetVolume = randomTargetLiters();
    pump.litersPerSecond = 0.12 + Math.random() * 0.15;
    pump.startTime = new Date();
    pump.attendant = ATTENDANTS[Math.floor(Math.random() * ATTENDANTS.length)];
    pump.customerName = randomCustomerName();
    pump.discountPerLiter = 0;
    pump.discountLimitLiters = 0;
    pump.fixedDiscount = 0;
    pump.bonusPoints = 0;
    pump.couponCode = undefined;
    pump.lastTransaction = undefined;
  }

  private finishPump(pump: Pump): void {
    const liters = Math.min(pump.volume ?? 0, pump.targetVolume ?? pump.volume ?? 0);
    const pricePerLiter = pump.pricePerLiter ?? 0;
    const grossAmount = liters * pricePerLiter;
    const discountAmount = this.discountValue(pump);
    pump.lastTransaction = {
      customerName: pump.customerName ?? 'Cliente',
      fuelType: pump.fuelType ?? 'Combustível',
      requestedLiters: pump.targetVolume ?? liters,
      liters,
      pricePerLiter,
      grossAmount,
      discountAmount,
      totalAmount: Math.max(0, grossAmount - discountAmount),
      bonusPoints: pump.bonusPoints ?? 0,
      couponCode: pump.couponCode,
      finishedAt: new Date()
    };

    pump.status = 'livre';
    pump.fuelType = undefined;
    pump.nozzle = undefined;
    pump.pricePerLiter = undefined;
    pump.volume = undefined;
    pump.targetVolume = undefined;
    pump.litersPerSecond = undefined;
    pump.startTime = undefined;
    pump.attendant = undefined;
    pump.customerName = undefined;
    pump.discountPerLiter = undefined;
    pump.discountLimitLiters = undefined;
    pump.fixedDiscount = undefined;
    pump.bonusPoints = undefined;
    pump.couponCode = undefined;
    pump.occurrences = [];
  }

  // ---------- interação ----------
  openPump(pump: Pump): void {
    this.selectedPump = pump;
  }

  closePanel(): void {
    this.selectedPump = null;
  }

  togglePause(pump: Pump): void {
    if (pump.status === 'ocupado') {
      pump.status = 'pausado';
    } else if (pump.status === 'pausado') {
      pump.status = 'ocupado';
    }
  }

  registerOccurrence(pump: Pump): void {
    pump.occurrences.unshift({
      time: new Date(),
      note: 'Ocorrência registrada pelo gerente'
    });
  }

  // ---------- contadores do cabeçalho ----------
  get countLivre(): number {
    return this.pumps.filter(p => p.status === 'livre').length;
  }

  get countOcupado(): number {
    return this.pumps.filter(p => p.status === 'ocupado' || p.status === 'pausado').length;
  }

  get countManutencao(): number {
    return this.pumps.filter(p => p.status === 'manutencao').length;
  }

  get occupancyRate(): number {
    if (!this.pumps.length) return 0;
    return Math.round((this.countOcupado / this.pumps.length) * 100);
  }

  get maxMovement(): number {
    return Math.max(...this.movementHistory.map(m => m.count), 1);
  }

  movementBarWidth(count: number): number {
    return (count / this.maxMovement) * 100;
  }

  // ---------- histórico de movimento (simulado) ----------
  private buildMovementHistory(): void {
    const mockCounts = [4, 7, 9, 5, 3, 2]; // mais recente primeiro
    const history: { label: string; count: number }[] = [];

    for (let i = 0; i < mockCounts.length; i++) {
      const d = new Date();
      d.setHours(d.getHours() - i);
      history.push({
        label: String(d.getHours()).padStart(2, '0') + 'h',
        count: mockCounts[i]
      });
    }

    this.movementHistory = history;
  }

  // ---------- formatação ----------
  statusLabel(status: PumpStatus): string {
    switch (status) {
      case 'livre': return 'LIVRE';
      case 'ocupado': return 'ABASTECENDO';
      case 'pausado': return 'PAUSADA';
      case 'manutencao': return 'MANUT.';
    }
  }

  formatVolume(value?: number): string {
    if (value === undefined) return '—';
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' L';
  }

  formatCurrency(value?: number): string {
    if (value === undefined) return '—';
    return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  formatTime(date?: Date): string {
    if (!date) return '—';
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  formatElapsed(pump: Pump): string {
    if (!pump.startTime) return '—';
    const totalSeconds = Math.max(0, Math.floor((this.now.getTime() - pump.startTime.getTime()) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')} min ${String(seconds).padStart(2, '0')} s`;
  }

  partialValue(pump: Pump): number | undefined {
    if (pump.volume === undefined || pump.pricePerLiter === undefined) return undefined;
    return pump.volume * pump.pricePerLiter;
  }

  discountValue(pump: Pump): number {
    const liters = pump.volume ?? 0;
    const grossAmount = this.partialValue(pump) ?? 0;
    const eligibleLiters = Math.min(liters, pump.discountLimitLiters ?? 0);
    const calculated = eligibleLiters * (pump.discountPerLiter ?? 0) + (pump.fixedDiscount ?? 0);
    return Math.min(grossAmount, calculated);
  }

  totalValue(pump: Pump): number | undefined {
    const grossAmount = this.partialValue(pump);
    if (grossAmount === undefined) return undefined;
    return Math.max(0, grossAmount - this.discountValue(pump));
  }

  private minutesAgo(minutes: number, seconds: number): Date {
    const d = new Date();
    d.setMinutes(d.getMinutes() - minutes);
    d.setSeconds(d.getSeconds() - seconds);
    return d;
  }
  constructor(
    private router: Router,
    private authService: AuthService,
    private redemptionCodes: RedemptionCodesService,
    private clienteIa: ClienteIaService
  ) { }

  get frentistaName(): string {
    return this.authService.currentUser?.nome ?? 'Frentista';
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    this.router.navigate(['/login']);
  }
}
