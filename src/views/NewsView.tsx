import { useState } from 'react';
import { Bell, ArrowRight, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { CourseDomain, EspState, NewsCategory, NotificationPrefs } from '../types';
import { PWAInstallCard } from '../components/PWAInstallCard';
import {
  getDailyTipForUser,
  getPersonaMeta,
  hasReachedPreferredTime,
} from '../utils/personalization';

interface NewsViewProps {
  state: EspState;
  onUpdatePrefs: (prefs: NotificationPrefs) => void;
  onExploreDomain: (domain?: CourseDomain) => void;
  onOpenOnboarding: () => void;
}

const ALL_CATEGORIES: NewsCategory[] = [
  'Tech & IA',
  'Beauté & Bien-être',
  'Études & Carrière',
  'Entrepreneuriat',
  'Design & Création',
];

export function NewsView({
  state,
  onUpdatePrefs,
  onExploreDomain,
  onOpenOnboarding,
}: NewsViewProps) {
  const [filter, setFilter] = useState<'Tous' | NewsCategory>('Tous');
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const prefs = state.notificationPrefs;
  const personaMeta = getPersonaMeta(state.profile.persona);
  const dailyTip = getDailyTipForUser(state.newsItems, state.profile, prefs);
  const reachedHour = hasReachedPreferredTime(prefs.time);

  const visibleItems =
    filter === 'Tous'
      ? state.newsItems
      : state.newsItems.filter((n) => n.category === filter);

  const toggleTopic = (cat: NewsCategory) => {
    const exists = prefs.topics.includes(cat);
    const topics = exists
      ? prefs.topics.filter((t) => t !== cat)
      : [...prefs.topics, cat];
    onUpdatePrefs({ ...prefs, topics });
  };

  const handleEnableBrowserNotif = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onUpdatePrefs({ ...prefs, enabled: !prefs.enabled });
      setNotifFeedback(
        'Préférence enregistrée : votre conseil du jour s’affichera automatiquement dans l’application dès l’heure choisie.',
      );
      return;
    }

    if (Notification.permission === 'granted') {
      const next = !prefs.enabled;
      onUpdatePrefs({ ...prefs, enabled: next });
      setNotifFeedback(
        next
          ? `Rappel quotidien activé pour ${prefs.time}.`
          : 'Rappel quotidien désactivé.',
      );
      return;
    }

    const permission = await Notification.requestPermission();
    onUpdatePrefs({ ...prefs, enabled: true });
    if (permission === 'granted') {
      setNotifFeedback(
        `Autorisation accordée : votre conseil personnalisé sera envoyé dès ${prefs.time}.`,
      );
    } else {
      setNotifFeedback(
        'Notifications navigateur bloquées. Votre conseil du jour reste affiché chaque matin dans l’application.',
      );
    }
  };

  const handleTestNotification = () => {
    const sample = dailyTip ?? visibleItems[0] ?? state.newsItems[0];
    if (!sample) return;
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(sample.morningLine, {
        body: sample.title,
        icon: '/pwa-192x192.png',
      });
      setNotifFeedback('Notification du jour envoyée sur cet appareil.');
    } else {
      setNotifFeedback(
        `Aperçu (${prefs.time}) : « ${sample.morningLine} — ${sample.title} »`,
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Actualités & conseils quotidiens personnalisés
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            {personaMeta ? `Vos conseils · ${personaMeta.label}` : 'Conseils pratiques au quotidien'}
          </h1>
          <p className="text-sm text-[#4D5760] mt-2 max-w-2xl">
            Sélectionnés automatiquement chaque jour selon votre profil, votre filière et l’heure choisie.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="min-h-[42px] px-4 py-2 bg-white border border-[#E2DFD7] hover:border-[#1C5D4E] rounded-lg text-xs font-medium text-[#14191D] inline-flex items-center gap-2 self-start cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1C5D4E]" />
          Ajuster mon profil
        </button>
      </div>

      {/* Featured Personalized Daily Tip */}
      {dailyTip && (
        <section className="bg-[#E6EFEC] border border-[#1C5D4E]/30 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1C5D4E]">
              Votre conseil du jour · {dailyTip.category}
            </span>
            <span className="font-mono text-[#4D5760] tabular-nums">
              {reachedHour
                ? `Disponible depuis ${prefs.time}`
                : `Programmé pour ${prefs.time}`}
            </span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14191D] leading-snug">
            {dailyTip.title}
          </h2>
          <p className="text-sm text-[#14191D]/85 leading-relaxed max-w-3xl">
            {dailyTip.body}
          </p>
          <div className="bg-white/90 border border-[#1C5D4E]/20 rounded-xl p-4 text-sm text-[#14191D]">
            <span className="font-semibold text-[#1C5D4E]">Action recommandée aujourd’hui : </span>
            {dailyTip.actionTip}
          </div>
          {dailyTip.relatedDomain && (
            <button
              type="button"
              onClick={() => onExploreDomain(dailyTip.relatedDomain)}
              className="min-h-[40px] text-xs font-medium text-[#1C5D4E] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              Ouvrir les formations et vidéos « {dailyTip.relatedDomain} »
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </section>
      )}

      {/* Morning notification preferences */}
      <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6EFEC] text-[#1C5D4E] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#14191D]">
                Heure & thématiques de votre conseil quotidien
              </h2>
              <p className="text-xs text-[#4D5760] mt-0.5 leading-relaxed">
                Dès l’heure choisie, votre conseil personnalisé du jour est affiché automatiquement et déclenche une notification navigateur si autorisée.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              type="time"
              value={prefs.time}
              onChange={(e) => onUpdatePrefs({ ...prefs, time: e.target.value })}
              aria-label="Heure du rappel matinal"
              className="min-h-[42px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={handleEnableBrowserNotif}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                prefs.enabled
                  ? 'bg-[#E6EFEC] text-[#1C5D4E] border border-[#1C5D4E]/30'
                  : 'bg-[#1C5D4E] text-white hover:bg-[#15483C]'
              }`}
            >
              {prefs.enabled ? 'Rappel activé' : 'Activer le rappel'}
            </button>
            <button
              type="button"
              onClick={handleTestNotification}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] text-xs font-medium text-[#14191D] cursor-pointer whitespace-nowrap"
            >
              Recevoir maintenant
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-[#E2DFD7]">
          <span className="text-xs text-[#6C757D] mr-1">Thématiques suivies :</span>
          {ALL_CATEGORIES.map((cat) => {
            const active = prefs.topics.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleTopic(cat)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14191D] text-white border-[#14191D]'
                    : 'bg-[#F7F6F2] text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {notifFeedback && (
          <div className="flex items-start gap-2 text-xs text-[#1C5D4E] bg-[#E6EFEC]/70 px-3.5 py-2.5 rounded-lg">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notifFeedback}</span>
          </div>
        )}
      </section>

      <PWAInstallCard compact />

      {/* Filter bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(['Tous', ...ALL_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
              filter === cat
                ? 'bg-[#14191D] text-white border-[#14191D]'
                : 'bg-white text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* News cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleItems.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="text-xs text-[#6C757D] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="font-medium text-[#1C5D4E]">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.publishedLabel}</span>
              </div>
              <h2 className="font-display text-2xl font-medium text-[#14191D] leading-snug">
                {item.title}
              </h2>
              <p className="text-sm text-[#4D5760] leading-relaxed">{item.body}</p>
              <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-3.5 text-xs text-[#14191D] leading-relaxed">
                <span className="font-semibold text-[#1C5D4E]">Action du jour : </span>
                {item.actionTip}
              </div>
            </div>

            {item.relatedDomain && (
              <button
                type="button"
                onClick={() => onExploreDomain(item.relatedDomain)}
                className="self-start min-h-[40px] text-xs font-medium text-[#1C5D4E] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                Voir les formations {item.relatedDomain}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
