import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallFeedback('OVALIA est installée sur cet appareil.');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setInstallFeedback('Installation lancée avec succès.');
      }
      setDeferredPrompt(null);
      return;
    }
    if (isInstalled) {
      setInstallFeedback('OVALIA est déjà installée sur cet appareil.');
      return;
    }
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isIos =
      /iPad|iPhone|iPod/i.test(ua) ||
      (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIos) {
      setInstallFeedback(
        'Sur iPhone/iPad (Safari) : touchez le bouton Partager (carré avec flèche vers le haut), puis « Sur l’écran d’accueil ».'
      );
      return;
    }
    setInstallFeedback(
      'Pour installer OVALIA : ouvrez le menu du navigateur (⋮ ou icône d’installation dans la barre d’adresse) puis « Installer l’application ».'
    );
  }, [deferredPrompt, isInstalled]);

  return {
    canPromptNative: Boolean(deferredPrompt),
    isInstalled,
    installFeedback,
    clearFeedback: () => setInstallFeedback(null),
    promptInstall,
  };
}
