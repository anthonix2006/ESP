import { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  CheckCircle2,
  Clock,
  Smartphone,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { MentorProfile, PaymentMethodId, TutorBooking } from '../types';
import {
  formatFcfa,
  generatePaymentRef,
  getPaymentMethodMeta,
  isValidMobileMoneyPhone,
  maskPhoneNumber,
  PAYMENT_METHODS,
  resolvePriceFcfa,
  roundToNearest500,
  toEurApproxFromFcfa,
} from '../utils/currency';
import { generateUniqueId } from '../utils/id';

interface BookingModalProps {
  open: boolean;
  tutor: MentorProfile | null;
  diagnosticSummary?: string;
  defaultNote?: string;
  onClose: () => void;
  onConfirm: (booking: TutorBooking) => void;
}

type FormatOption = {
  label: TutorBooking['format'];
  priceFcfa: (tutor: MentorProfile) => number;
  desc: string;
};

const FORMAT_OPTIONS: FormatOption[] = [
  {
    label: 'Découverte · 30 min',
    priceFcfa: (t) =>
      t.discoveryFree
        ? 0
        : roundToNearest500(resolvePriceFcfa(t.sessionRateFcfa, t.sessionRateEur) * 0.5),
    desc: 'Clarifier votre besoin et vérifier l’adéquation.',
  },
  {
    label: 'Revue projet · 45 min',
    priceFcfa: (t) =>
      roundToNearest500(resolvePriceFcfa(t.sessionRateFcfa, t.sessionRateEur) * 0.8),
    desc: 'Débloquer un jalon précis ou relire une étape.',
  },
  {
    label: 'Accompagnement · 60 min',
    priceFcfa: (t) => resolvePriceFcfa(t.sessionRateFcfa, t.sessionRateEur),
    desc: 'Travail approfondi sur votre diagnostic ou méthode.',
  },
];

export function BookingModal({
  open,
  tutor,
  diagnosticSummary,
  defaultNote,
  onClose,
  onConfirm,
}: BookingModalProps) {
  const [format, setFormat] = useState<TutorBooking['format']>('Découverte · 30 min');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [attachDiag, setAttachDiag] = useState<boolean>(Boolean(diagnosticSummary));
  const [note, setNote] = useState<string>(defaultNote ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('mtn_momo');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<TutorBooking | null>(null);

  useEffect(() => {
    if (open && tutor) {
      setFormat(tutor.discoveryFree ? 'Découverte · 30 min' : 'Accompagnement · 60 min');
      setSelectedSlot(tutor.nextSlots[0] ?? 'Créneau à convenir');
      setAttachDiag(Boolean(diagnosticSummary));
      setNote(defaultNote ?? '');
      setPaymentMethod('mtn_momo');
      setPhone('');
      setPhoneError(null);
      setConfirmedBooking(null);
    }
  }, [open, tutor, diagnosticSummary, defaultNote]);

  if (!open || !tutor) return null;

  const currentFormatObj =
    FORMAT_OPTIONS.find((f) => f.label === format) ?? FORMAT_OPTIONS[0];
  const priceFcfa = currentFormatObj.priceFcfa(tutor);
  const selectedPaymentMeta = getPaymentMethodMeta(paymentMethod) ?? PAYMENT_METHODS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);

    if (
      priceFcfa > 0 &&
      selectedPaymentMeta.requiresPhone &&
      !isValidMobileMoneyPhone(phone, paymentMethod)
    ) {
      setPhoneError(
        paymentMethod === 'wave'
          ? 'Veuillez saisir un numéro mobile valide.'
          : 'Veuillez saisir un numéro camerounais valide (ex : 677 00 00 00 ou +237 699 00 00 00).',
      );
      return;
    }

    const booking: TutorBooking = {
      id: generateUniqueId('bk'),
      tutorId: tutor.id,
      tutorName: tutor.name,
      tutorRole: tutor.role,
      format,
      slotLabel: selectedSlot || 'À convenir',
      priceEur: toEurApproxFromFcfa(priceFcfa),
      priceFcfa,
      paymentMethod: priceFcfa > 0 ? paymentMethod : undefined,
      paymentRef: priceFcfa > 0 ? generatePaymentRef(paymentMethod) : undefined,
      paymentPhoneMasked:
        priceFcfa > 0 && selectedPaymentMeta.requiresPhone
          ? maskPhoneNumber(phone)
          : undefined,
      paymentStatus: priceFcfa === 0 ? 'Gratuit' : 'En attente de validation',
      attachedDiagnosticSummary: attachDiag ? diagnosticSummary : undefined,
      note: note.trim(),
      status: 'Confirmée',
      createdAt: new Date().toISOString(),
    };
    onConfirm(booking);
    setConfirmedBooking(booking);
  };

  const confirmedPaymentMeta = getPaymentMethodMeta(confirmedBooking?.paymentMethod);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Réserver une séance avec ${tutor.name}`}
      >
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0CCC3]" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-medium text-[#14191D] truncate">
              {confirmedBooking ? 'Séance réservée' : `Réserver avec ${tutor.name}`}
            </h2>
            <p className="text-xs text-[#6C757D] truncate">{tutor.role}</p>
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

        {confirmedBooking ? (
          <div className="overflow-y-auto p-6 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#1C5D4E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-base font-medium text-[#14191D]">
                  Votre créneau est bien enregistré.
                </p>
                <p className="text-sm text-[#4D5760]">
                  {format} · {selectedSlot} ·{' '}
                  <span className="font-mono font-medium text-[#14191D] tabular-nums">
                    {formatFcfa(priceFcfa)}
                  </span>
                </p>
              </div>
            </div>

            {priceFcfa > 0 && confirmedBooking.paymentRef && (
              <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#6C757D]">Moyen choisi</span>
                  <span className="font-medium text-[#14191D]">
                    {confirmedPaymentMeta?.label ?? 'Mobile Money'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6C757D]">Référence</span>
                  <span className="font-mono font-semibold text-[#14191D]">
                    {confirmedBooking.paymentRef}
                  </span>
                </div>
                {confirmedBooking.paymentPhoneMasked && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6C757D]">Numéro</span>
                    <span className="font-mono text-[#14191D]">
                      {confirmedBooking.paymentPhoneMasked}
                    </span>
                  </div>
                )}
                {confirmedPaymentMeta?.ussdCode && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6C757D]">Code USSD</span>
                    <span className="font-mono font-medium text-[#1C5D4E]">
                      {confirmedPaymentMeta.ussdCode}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-[#6C757D]">Statut paiement</span>
                  <span className="font-medium text-[#8C5A1B]">
                    {confirmedBooking.paymentStatus}
                  </span>
                </div>
              </div>
            )}

            {attachDiag && diagnosticSummary && (
              <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 text-xs text-[#4D5760]">
                <span className="font-semibold text-[#14191D] block mb-1">
                  Synthèse Synapter jointe
                </span>
                {diagnosticSummary}
              </div>
            )}

            <p className="text-xs text-[#6C757D] leading-relaxed">
              Vous retrouvez toutes vos réservations dans votre onglet Profil. En mode MVP, aucun prélèvement réel n’est déclenché : le paiement Mobile Money (MTN MoMo / Orange Money) sera automatisé dès connexion d’un agrégateur (Campay, NotchPay ou CinetPay).
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Terminer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
            {/* Format Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#14191D]">
                Format d’accompagnement
              </label>
              <div className="space-y-2">
                {FORMAT_OPTIONS.map((opt) => {
                  const p = opt.priceFcfa(tutor);
                  const active = format === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setFormat(opt.label);
                        setPhoneError(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1C5D4E] bg-[#E6EFEC]/50'
                          : 'border-[#E2DFD7] bg-[#F7F6F2]/60 hover:border-[#14191D]/30'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-[#14191D]">
                          {opt.label}
                        </div>
                        <div className="text-xs text-[#4D5760] mt-0.5">{opt.desc}</div>
                      </div>
                      <span className="font-mono text-sm font-medium text-[#14191D] tabular-nums shrink-0">
                        {formatFcfa(p)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slot Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#14191D] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#1C5D4E]" />
                Prochains créneaux disponibles
              </label>
              <div className="flex flex-wrap gap-2">
                {tutor.nextSlots.map((slot) => {
                  const active = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#14191D] text-white border-[#14191D]'
                          : 'bg-white text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cameroonian / African Payment Method (when paid) */}
            {priceFcfa > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E2DFD7]">
                <label className="text-xs font-semibold text-[#14191D]">
                  Moyen de paiement (FCFA · Cameroun & Afrique)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(pm.id);
                          setPhoneError(null);
                        }}
                        className={`text-left px-3 py-2.5 rounded-xl border flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? `${pm.accentClass} ring-1 ring-[#14191D]/15`
                            : 'border-[#E2DFD7] bg-white hover:border-[#14191D]/30'
                        }`}
                      >
                        {pm.requiresPhone ? (
                          <Smartphone className="w-3.5 h-3.5 text-[#14191D] shrink-0" />
                        ) : (
                          <CreditCard className="w-3.5 h-3.5 text-[#14191D] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#14191D] truncate">
                            {pm.shortLabel}
                          </div>
                          <div className="text-[10px] text-[#6C757D] truncate">
                            {pm.region}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedPaymentMeta.requiresPhone && (
                  <div className="space-y-1">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (phoneError) setPhoneError(null);
                      }}
                      placeholder={
                        paymentMethod === 'mtn_momo'
                          ? 'Numéro MTN MoMo (ex : +237 677 00 00 00)'
                          : paymentMethod === 'orange_money'
                            ? 'Numéro Orange Money (ex : +237 699 00 00 00)'
                            : 'Numéro mobile (+237 6XX XX XX XX)'
                      }
                      className="w-full min-h-[42px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-xs font-mono focus:outline-none focus:border-[#1C5D4E]"
                    />
                    <p className="text-[11px] text-[#6C757D]">
                      {selectedPaymentMeta.hint} — seul le numéro masqué est enregistré.
                    </p>
                  </div>
                )}

                {phoneError && (
                  <p className="text-xs text-[#7D2E24] bg-[#FDF4F3] border border-[#C97B70] rounded-lg px-3 py-2">
                    {phoneError}
                  </p>
                )}

                <div className="flex items-start gap-2 text-[11px] text-[#6C757D] bg-[#F7F6F2] rounded-lg px-3 py-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1C5D4E] shrink-0 mt-0.5" />
                  <span>
                    Aucun débit réel en mode MVP : votre demande génère une référence de validation.
                  </span>
                </div>
              </div>
            )}

            {/* Optional diagnostic attachment */}
            {diagnosticSummary && (
              <label className="flex items-start gap-3 p-3.5 bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachDiag}
                  onChange={(e) => setAttachDiag(e.target.checked)}
                  className="mt-0.5 accent-[#1C5D4E] w-4 h-4"
                />
                <div className="text-xs text-[#4D5760] leading-relaxed">
                  <span className="font-semibold text-[#14191D] block">
                    Partager ma synthèse Synapter actuelle
                  </span>
                  Permet à {tutor.name} d’arriver préparé sans tout vous faire répéter.
                </div>
              </label>
            )}

            {/* Personal note */}
            <div>
              <label className="block text-xs font-semibold text-[#14191D] mb-1.5">
                Ce que vous aimeriez aborder (optionnel)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex : Mieux organiser ma semaine, débloquer mon projet…"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm focus:outline-none focus:border-[#1C5D4E]"
              />
            </div>

            <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#6C757D]">Total séance</div>
                <div className="font-mono text-lg font-medium text-[#14191D] tabular-nums">
                  {formatFcfa(priceFcfa)}
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[46px] px-5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {priceFcfa > 0
                  ? `Réserver (${selectedPaymentMeta.shortLabel})`
                  : 'Confirmer la place'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
