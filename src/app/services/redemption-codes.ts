import { Injectable } from '@angular/core';

interface RedemptionCode {
  code: string;
  discount: number;
  expiresAt: number;
  usedAt: number | null;
}

export interface RedemptionResult {
  status: 'valid' | 'invalid' | 'expired' | 'used';
  discountAmount?: number;
}

const STORAGE_KEY = 'post-sync-redemption-codes';

@Injectable({ providedIn: 'root' })
export class RedemptionCodesService {
  issue(discount: number, expiresAt: Date): string {
    const codes = this.readCodes().filter(code => code.expiresAt > Date.now() && code.usedAt === null);
    let code: string;

    do {
      code = `PSY-${Math.floor(100000 + Math.random() * 900000)}`;
    } while (codes.some(item => item.code === code));

    codes.push({ code, discount, expiresAt: expiresAt.getTime(), usedAt: null });
    this.writeCodes(codes);
    return code;
  }

  redeem(value: string): RedemptionResult {
    const normalized = value.trim().toUpperCase();
    const codes = this.readCodes();
    const redemption = codes.find(item => item.code === normalized);

    if (!redemption) return { status: 'invalid' };
    if (redemption.usedAt !== null) return { status: 'used' };
    if (redemption.expiresAt <= Date.now()) return { status: 'expired' };

    redemption.usedAt = Date.now();
    this.writeCodes(codes);
    return { status: 'valid', discountAmount: redemption.discount };
  }

  private readCodes(): RedemptionCode[] {
    if (typeof localStorage === 'undefined') return [];

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) as RedemptionCode[] : [];
    } catch {
      return [];
    }
  }

  private writeCodes(codes: RedemptionCode[]): void {
    if (typeof localStorage === 'undefined') return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
    } catch {
      // The UI will report an invalid code if browser storage is unavailable.
    }
  }
}
