import { PaymentMethodId } from '../types';

export const EUR_TO_FCFA = 655.957;

export interface PaymentMethodMeta {
  id: PaymentMethodId;
  label: string;
  shortLabel: string;
  region: string;
  hint: string;
  requiresPhone: boolean;
  ussdCode?: string;
  accentClass: string;
}

export const PAYMENT_METHODS: PaymentMethodMeta[] = [
  {
    id: 'mtn_momo',
    label: 'MTN Mobile Money (MoMo)',
    shortLabel: 'MTN MoMo',
    region: 'Cameroun',
    hint: 'Numéro MTN (+237 67 / 68 / 650–654)',
    requiresPhone: true,
    ussdCode: '*126#',
    accentClass: 'border-[#C99A00] bg-[#FFFBEB]',
  },
  {
    id: 'orange_money',
    label: 'Orange Money (OM)',
    shortLabel: 'Orange Money',
    region: 'Cameroun',
    hint: 'Numéro Orange (+237 69 / 655–659)',
    requiresPhone: true,
    ussdCode: '#150#',
    accentClass: 'border-[#D9601A] bg-[#FFF6F0]',
  },
  {
    id: 'express_union',
    label: 'Express Union Mobile',
    shortLabel: 'Express Union',
    region: 'Cameroun & CEMAC',
    hint: 'Compte ou numéro mobile Express Union',
    requiresPhone: true,
    accentClass: 'border-[#2B5D9E] bg-[#F2F6FC]',
  },
  {
    id: 'wave',
    label: 'Wave',
    shortLabel: 'Wave',
    region: 'Afrique de l’Ouest',
    hint: 'Numéro associé à votre compte Wave',
    requiresPhone: true,
    accentClass: 'border-[#1B8EB7] bg-[#F0F9FC]',
  },
  {
    id: 'card',
    label: 'Carte bancaire (Visa / Mastercard)',
    shortLabel: 'Carte bancaire',
    region: 'International & Diaspora',
    hint: 'Règlement sécurisé par lien de paiement',
    requiresPhone: false,
    accentClass: 'border-[#1C5D4E] bg-[#EEF4F1]',
  },
];

export function getPaymentMethodMeta(id?: PaymentMethodId): PaymentMethodMeta | undefined {
  if (!id) return undefined;
  return PAYMENT_METHODS.find((m) => m.id === id);
}

export function roundToNearest500(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount / 500) * 500;
}

export function toFcfaFromEur(eur: number): number {
  if (!Number.isFinite(eur) || eur <= 0) return 0;
  return roundToNearest500(eur * EUR_TO_FCFA);
}

export function toEurApproxFromFcfa(fcfa: number): number {
  if (!Number.isFinite(fcfa) || fcfa <= 0) return 0;
  return Math.round(fcfa / EUR_TO_FCFA);
}

export function resolvePriceFcfa(priceFcfa?: number, legacyPriceEur?: number): number {
  if (typeof priceFcfa === 'number' && Number.isFinite(priceFcfa) && priceFcfa >= 0) {
    return Math.round(priceFcfa);
  }
  return toFcfaFromEur(legacyPriceEur ?? 0);
}

export function formatFcfa(
  amountFcfa: number,
  options?: { perHour?: boolean; freeLabel?: string },
): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amountFcfa) ? amountFcfa : 0));
  if (safe === 0) return options?.freeLabel ?? 'Gratuit';
  const formatted = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
    .format(safe)
    .replace(/[\u202f\u00a0]/g, ' ');
  return options?.perHour ? `${formatted} FCFA / h` : `${formatted} FCFA`;
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isValidMobileMoneyPhone(raw: string, method: PaymentMethodId): boolean {
  const digits = normalizeDigits(raw);
  if (method === 'mtn_momo' || method === 'orange_money' || method === 'express_union') {
    const local = digits.startsWith('237') ? digits.slice(3) : digits;
    return /^6\d{8}$/.test(local);
  }
  return digits.length >= 8 && digits.length <= 15;
}

export function maskPhoneNumber(raw: string): string {
  const digits = normalizeDigits(raw);
  if (digits.length < 6) return '';
  const local = digits.startsWith('237') ? digits.slice(3) : digits;
  const prefix = digits.startsWith('237') ? '+237 ' : '';
  const head = local.slice(0, 2);
  const tail = local.slice(-2);
  return `${prefix}${head} •• •• ${tail}`;
}

export function generatePaymentRef(method: PaymentMethodId): string {
  const tag =
    method === 'mtn_momo'
      ? 'MOMO'
      : method === 'orange_money'
        ? 'OM'
        : method === 'express_union'
          ? 'EU'
          : method === 'wave'
            ? 'WAVE'
            : 'CB';
  const num = Math.floor(100000 + Math.random() * 900000);
  return `ESP-${tag}-${num}`;
}
