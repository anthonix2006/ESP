import { useState, useEffect } from 'react';
import { X, CheckCircle2, Smartphone, CreditCard, ShieldCheck } from 'lucide-react';
import { PaymentMethodId } from '../types';
import {
  formatFcfa,
  generatePaymentRef,
  isValidMobileMoneyPhone,
  maskPhoneNumber,
  PAYMENT_METHODS,
} from '../utils/currency';

export interface PaymentConfirmPayload {
  paymentMethod: PaymentMethodId;
  paymentRef: string;
  paymentPhoneMasked?: string;
}

interface PaymentModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  amountFcfa: number;
  onClose: () => void;
  onConfirm: (payload: PaymentConfirmPayload) => void;
}

export function PaymentModal({
  open,
  title,
  subtitle,
  amountFcfa,
  onClose,
  onConfirm,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethodId>('mtn_momo');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentConfirmPayload | null>(null);

  useEffect(() => {
    if (open) {
      setMethod('mtn_momo');
      setPhone('');
      setError(null);
      setReceipt(null);
    }
  }, [open]);

  if (!open) return null;

  const selectedMeta =
    PAYMENT_METHODS.find((m) => m.id === method) ?? PAYMENT_METHODS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedMeta.requiresPhone && !isValidMobileMoneyPhone(phone, method)) {
      setError(
        method === 'wave'
          ? 'Veuillez saisir un numéro mobile valide.'
          : 'Veuillez saisir un numéro camerounais valide (ex : 677 00 00 00 ou +237 699 00 00 00).',
      );
      return;
    }

    const payload: PaymentConfirmPayload = {
      paymentMethod: method,
      paymentRef: generatePaymentRef(method),
      paymentPhoneMasked: selectedMeta.requiresPhone ? maskPhoneNumber(phone) : undefined,
    };
    onConfirm(payload);
    setReceipt(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Paiement pour ${title}`}
      >
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0CCC3]" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-medium text-[#14191D] truncate">
              {receipt ? 'Demande enregistrée' : 'Finaliser en FCFA'}
            </h2>
            <p className="text-xs text-[#6C757D] truncate">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#4D5760] hover:bg-[#EFEDE7] cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#1C5D4E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-base font-medium text-[#14191D]">
                  Votre accès est ouvert pour ce test MVP.
                </p>
                <p className="text-sm text-[#4D5760]">
                  Montant :{' '}
                  <span className="font-mono font-medium text-[#14191D] tabular-nums">
                    {formatFcfa(amountFcfa)}
                  </span>{' '}
                  via {selectedMeta.shortLabel}
                </p>
              </div>
            </div>

            <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#6C757D]">Référence</span>
                <span className="font-mono font-semibold text-[#14191D]">
                  {receipt.paymentRef}
                </span>
              </div>
              {receipt.paymentPhoneMasked && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#6C757D]">Numéro</span>
                  <span className="font-mono text-[#14191D]">
                    {receipt.paymentPhoneMasked}
                  </span>
                </div>
              )}
              {selectedMeta.ussdCode && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#6C757D]">Code USSD de confirmation</span>
                  <span className="font-mono text-[#1C5D4E] font-medium">
                    {selectedMeta.ussdCode}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-[#6C757D] leading-relaxed">
              En version de production, le débit automatique et la confirmation instantanée par webhook seront connectés via un agrégateur camerounais (Campay, NotchPay ou CinetPay). Aucun prélèvement réel n’a été effectué ici.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Continuer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4">
              <div className="min-w-0">
                <div className="text-xs text-[#6C757D] truncate">
                  {subtitle ?? 'Accès complet au contenu'}
                </div>
                <div className="text-sm font-medium text-[#14191D] truncate mt-0.5">
                  {title}
                </div>
              </div>
              <div className="font-mono text-lg font-semibold text-[#1C5D4E] tabular-nums shrink-0">
                {formatFcfa(amountFcfa)}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#14191D]">
                Choisissez votre moyen de paiement (Cameroun & Afrique)
              </label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((pm) => {
                  const active = method === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setMethod(pm.id);
                        setError(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? `${pm.accentClass} ring-1 ring-[#14191D]/15`
                          : 'border-[#E2DFD7] bg-white hover:border-[#14191D]/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {pm.requiresPhone ? (
                          <Smartphone className="w-4 h-4 text-[#14191D] shrink-0" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-[#14191D] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#14191D] truncate">
                            {pm.label}
                          </div>
                          <div className="text-[11px] text-[#4D5760] truncate">
                            {pm.region}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                          active ? 'border-[#1C5D4E] bg-[#1C5D4E]' : 'border-[#BDB8AE]'
                        }`}
                      >
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedMeta.requiresPhone && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#14191D]">
                  Numéro {selectedMeta.shortLabel}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={
                    method === 'mtn_momo'
                      ? 'Ex : +237 677 00 00 00'
                      : method === 'orange_money'
                        ? 'Ex : +237 699 00 00 00'
                        : 'Ex : +237 6XX XX XX XX'
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono focus:outline-none focus:border-[#1C5D4E]"
                />
                <p className="text-[11px] text-[#6C757D]">
                  {selectedMeta.hint}. Par confidentialité, seul un numéro masqué est conservé dans le suivi.
                </p>
              </div>
            )}

            {error && (
              <p className="text-xs text-[#7D2E24] bg-[#FDF4F3] border border-[#C97B70] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-start gap-2 text-[11px] text-[#6C757D] leading-relaxed bg-[#F7F6F2] rounded-xl px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1C5D4E] shrink-0 mt-0.5" />
              <span>
                Mode test MVP : aucun débit réel n’est effectué ici. La référence générée prépare le branchement direct vers Campay, NotchPay ou CinetPay.
              </span>
            </div>

            <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#6C757D]">Total à régler</div>
                <div className="font-mono text-lg font-medium text-[#14191D] tabular-nums">
                  {formatFcfa(amountFcfa)}
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[46px] px-5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Confirmer via {selectedMeta.shortLabel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
