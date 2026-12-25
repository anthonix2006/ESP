import { useState, useEffect } from 'react';
import { X, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { MentorProfile, TutorBooking } from '../types';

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
  price: (tutor: MentorProfile) => number;
  desc: string;
};

const FORMAT_OPTIONS: FormatOption[] = [
  {
    label: 'Découverte · 30 min',
    price: (t) => (t.discoveryFree ? 0 : Math.round(t.sessionRateEur * 0.5)),
    desc: 'Clarifier votre besoin et vérifier l’adéquation.',
  },
  {
    label: 'Revue projet · 45 min',
    price: (t) => Math.round(t.sessionRateEur * 0.8),
    desc: 'Débloquer un jalon précis ou relire une étape.',
  },
  {
    label: 'Accompagnement · 60 min',
    price: (t) => t.sessionRateEur,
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
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (open && tutor) {
      setFormat(tutor.discoveryFree ? 'Découverte · 30 min' : 'Accompagnement · 60 min');
      setSelectedSlot(tutor.nextSlots[0] ?? 'Créneau à convenir');
      setAttachDiag(Boolean(diagnosticSummary));
      setNote(defaultNote ?? '');
      setConfirmed(false);
    }
  }, [open, tutor, diagnosticSummary, defaultNote]);

  if (!open || !tutor) return null;

  const currentFormatObj =
    FORMAT_OPTIONS.find((f) => f.label === format) ?? FORMAT_OPTIONS[0];
  const priceEur = currentFormatObj.price(tutor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const booking: TutorBooking = {
      id: `bk-${Date.now()}`,
      tutorId: tutor.id,
      tutorName: tutor.name,
      tutorRole: tutor.role,
      format,
      slotLabel: selectedSlot || 'À convenir',
      priceEur,
      attachedDiagnosticSummary: attachDiag ? diagnosticSummary : undefined,
      note: note.trim(),
      status: 'Confirmée',
      createdAt: new Date().toISOString(),
    };
    onConfirm(booking);
    setConfirmed(true);
  };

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
              {confirmed ? 'Séance réservée' : `Réserver avec ${tutor.name}`}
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

        {confirmed ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#1C5D4E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-base font-medium text-[#14191D]">
                  Votre créneau est bien enregistré localement.
                </p>
                <p className="text-sm text-[#4D5760]">
                  {format} · {selectedSlot} ·{' '}
                  <span className="font-mono tabular-nums">
                    {priceEur === 0 ? 'Gratuit' : `${priceEur} €`}
                  </span>
                </p>
              </div>
            </div>
            {attachDiag && diagnosticSummary && (
              <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 text-xs text-[#4D5760]">
                <span className="font-semibold text-[#14191D] block mb-1">
                  Synthèse Synapter jointe
                </span>
                {diagnosticSummary}
              </div>
            )}
            <p className="text-xs text-[#6C757D] leading-relaxed">
              Vous retrouvez toutes vos réservations dans votre onglet Profil. (Simulation locale de réservation — les paiements en ligne et notifications par e-mail pourront être connectés ensuite.)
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
                  const p = opt.price(tutor);
                  const active = format === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setFormat(opt.label)}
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
                        {p === 0 ? 'Gratuit' : `${p} €`}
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
                  {priceEur === 0 ? 'Gratuit' : `${priceEur} €`}
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[46px] px-6 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Confirmer la place
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
