import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  Share2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OvaliaBasqueWordmark, OvaliaLogoBadge } from './OvaliaWordmark';
import { ShareModal } from './ShareModal';
import { VoiceAccessibilityAPI, VoiceLangCode } from '../hooks/useVoiceAccessibility';
import { usePwaInstall } from '../hooks/usePwaInstall';

export interface ActiveUserSummary {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
}

interface HeaderProps {
  user: ActiveUserSummary | null;
  voice: VoiceAccessibilityAPI;
  adminCounterSlot?: React.ReactNode;
  canGoBack?: boolean;
  onBack?: () => void;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenCommunity: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  voice,
  adminCounterSlot,
  canGoBack = false,
  onBack,
  onGoHome,
  onOpenSearch,
  onOpenCommunity,
  onOpenAuth,
  onLogout,
}) => {
  const { isInstalled, installFeedback, clearFeedback, promptInstall } = usePwaInstall();
  const [shareOpen, setShareOpen] = useState(false);

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'OVALIA — Rugby Français & Européen',
          text: 'Suivez le rugby masculin et féminin (Top 14, Pro D2, Élite 1, Élite 2, Coupes d’Europe, Équipes de France) sur OVALIA.',
          url: window.location.href,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    setShareOpen(true);
  };

  return (
    <>
      <header className="pt-safe sticky top-0 z-40 w-full shrink-0 border-b border-zinc-800 bg-[#0E0E10]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-[1680px] flex-nowrap items-center justify-between gap-1.5 px-2.5 py-1 lg:h-auto lg:gap-2 lg:px-5 lg:py-1.5">
          {/* GAUCHE : Logo futuriste OVALIA + Typographie basque + Actions rapides */}
          <div className="flex min-w-0 flex-nowrap items-center gap-1.5 lg:gap-2">
            {canGoBack && onBack && (
              <button
                type="button"
                onClick={onBack}
                data-speak="Bouton Retour à la page précédente"
                aria-label="Retour à la page précédente"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#FFD600] bg-[#FFD600] px-2 py-1.5 text-xs font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:hidden"
              >
                <ArrowLeft className="h-4 w-4 stroke-[3]" />
                <span className="hidden sm:inline">Retour</span>
              </button>
            )}

            <button
              type="button"
              onClick={onGoHome}
              data-speak="Accueil OVALIA"
              aria-label="Retour à l'accueil OVALIA"
              className="group flex shrink-0 items-center gap-2 rounded-xl p-0.5 transition hover:bg-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8FF] lg:gap-2.5"
            >
              <span className={canGoBack ? 'hidden sm:inline-flex' : 'inline-flex'}>
                <OvaliaLogoBadge size={34} className="transition group-hover:scale-105 lg:h-[38px] lg:w-[38px]" />
              </span>
              <div className="flex flex-col items-start">
                <OvaliaBasqueWordmark className="h-5 w-auto sm:h-6 lg:h-7" />
                <span className="hidden text-[9px] font-bold uppercase tracking-[0.2em] text-[#00A8FF] lg:inline">
                  Rugby Français &amp; Européen • M &amp; F
                </span>
              </div>
            </button>

            <div className="ml-1 hidden items-center gap-1.5 lg:flex">
              {canGoBack && onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  data-speak="Bouton Retour à la page précédente"
                  aria-label="Retour à la page précédente"
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FFD600] bg-[#FFD600] px-3.5 py-1.5 text-xs font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ArrowLeft className="h-4 w-4 stroke-[3]" />
                  <span>Retour</span>
                </button>
              )}

              <button
                type="button"
                onClick={promptInstall}
                data-speak={isInstalled ? 'Application OVALIA installée' : 'Installation rapide de la PWA OVALIA'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#00A8FF]/50 bg-[#00A8FF]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#38BDF8] transition hover:bg-[#00A8FF] hover:text-[#0E0E10]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isInstalled ? 'Installée' : 'Installer'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                data-speak="Partager OVALIA"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#FFD600]/70 hover:text-[#FFD600]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Partager</span>
              </button>

              <button
                type="button"
                onClick={onOpenSearch}
                data-speak="Rechercher un club, un joueur ou une annonce"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#00A8FF] hover:text-[#00A8FF]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Rechercher</span>
              </button>

              <button
                type="button"
                onClick={onOpenCommunity}
                data-speak="Tribune communautaire modérée OVALIA"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#FFD600] hover:text-[#FFD600]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Tribune</span>
              </button>
            </div>
          </div>

          {/* DROITE : Compteur aéroport (visible, cliquable uniquement Admin) + Connexion/Déconnexion + Voix */}
          <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
            {adminCounterSlot}

            {user ? (
              <div className="flex items-center gap-1.5">
                <div
                  className="hidden items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1 text-[11px] md:flex"
                  title={user.email}
                >
                  {user.role === 'admin' && (
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FFD600]" aria-label="Compte Administrateur" />
                  )}
                  <span className="max-w-[140px] truncate font-semibold text-zinc-100">
                    {user.displayName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label={`Déconnexion du compte ${user.displayName}`}
                  data-speak={`Déconnexion du compte ${user.displayName}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2 py-1.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500 hover:text-white sm:px-2.5"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Déconnexion</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Connexion ou inscription au compte OVALIA"
                data-speak="Connexion ou inscription au compte OVALIA"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFD600]/60 bg-[#FFD600] px-2 py-1.5 text-[11px] font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300 sm:px-3"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Connexion</span>
              </button>
            )}

            {voice.enabled && (
              <select
                value={voice.lang}
                onChange={(e) => voice.setLang(e.target.value as VoiceLangCode)}
                aria-label="Langue de synthèse vocale"
                className="rounded-lg border border-[#FFD600]/50 bg-[#18181B] px-1.5 py-1 text-[11px] font-bold text-[#FFD600] focus:outline-none"
              >
                <option value="fr-FR">FR</option>
                <option value="en-GB">EN</option>
                <option value="es-ES">ES</option>
              </select>
            )}

            <button
              type="button"
              onClick={voice.toggle}
              aria-pressed={voice.enabled}
              aria-label={
                voice.enabled
                  ? 'Désactiver l’accessibilité vocale au survol'
                  : 'Activer l’accessibilité vocale au survol'
              }
              data-speak={
                voice.enabled
                  ? 'Accessibilité vocale active, cliquer pour désactiver'
                  : 'Activer l’accessibilité vocale au survol'
              }
              title="Accessibilité vocale (lecture au survol, clavier et appui long)"
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] ${
                voice.enabled
                  ? 'border-[#FFD600] bg-[#FFD600] text-[#0E0E10] shadow-yellow'
                  : 'border-[#00A8FF]/60 bg-[#18181B] text-[#00A8FF] hover:border-[#00A8FF] hover:bg-[#00A8FF]/15'
              }`}
            >
              {voice.enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {installFeedback && (
          <div className="border-t border-[#00A8FF]/30 bg-[#141A24] px-4 py-1.5 text-xs text-sky-200">
            <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4">
              <span>{installFeedback}</span>
              <button
                type="button"
                onClick={clearFeedback}
                className="font-bold text-[#FFD600] hover:underline"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </header>

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </>
  );
};
