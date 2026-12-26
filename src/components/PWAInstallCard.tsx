import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallCardProps {
  compact?: boolean;
}

export function PWAInstallCard({ compact = false }: PWAInstallCardProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled || dismissed) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setShowIOSGuide(true);
  };

  return (
    <>
      <div
        className={`bg-[#E6EFEC] border border-[#1C5D4E]/20 rounded-xl flex items-center justify-between gap-3 ${
          compact ? 'px-4 py-3' : 'p-4'
        }`}
      >
        <div className="min-w-0">
          <div className="text-sm font-medium text-[#14191D]">
            Installer l’application ESP
          </div>
          <p className="text-xs text-[#4D5760] truncate">
            Accès rapide sur l’écran d’accueil mobile pour vos conseils du matin.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleInstall}
            className="min-h-[40px] px-3.5 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Installer
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#4D5760] hover:bg-white/60 cursor-pointer"
            aria-label="Masquer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191D]/45 p-4">
          <div className="w-full max-w-sm bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-medium text-[#14191D]">
              Ajouter à l’écran d’accueil
            </h3>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              {isIOS ? (
                <>
                  Sur iPhone ou iPad : appuyez sur le bouton <strong>Partager</strong> de Safari, puis choisissez <strong>Sur l’écran d’accueil</strong>.
                </>
              ) : (
                <>
                  Ouvrez le menu de votre navigateur (⋮) puis sélectionnez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}
