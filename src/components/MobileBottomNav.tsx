import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Home,
  MessageCircle,
  MessageSquareQuote,
  Search,
  Share2,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  Elite1Emblem,
  Elite2Emblem,
  EuropeCupEmblem,
  FranceRugbyCoqEmblem,
  ProD2Emblem,
  Top14Emblem,
} from './CompetitionEmblems';
import { AppView } from '../types/ovalia';

interface MobileBottomNavProps {
  currentView: AppView;
  isAdmin: boolean;
  isInstalled: boolean;
  installFeedback: string | null;
  onClearInstallFeedback: () => void;
  onNavigate: (view: AppView) => void;
  onOpenSearch: () => void;
  onInstallPwa: () => void;
  onShare: () => void;
  onOpenAdminDash: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  isAdmin,
  isInstalled,
  installFeedback,
  onClearInstallFeedback,
  onNavigate,
  onOpenSearch,
  onInstallPwa,
  onShare,
  onOpenAdminDash,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);

  const isCompActive =
    currentView.type === 'competition' ||
    currentView.type === 'europe' ||
    currentView.type === 'france' ||
    currentView.type === 'club';

  const competitions = [
    {
      id: 'top14',
      label: 'TOP 14',
      sub: '14 clubs • M',
      Emblem: Top14Emblem,
      action: () => onNavigate({ type: 'competition', competitionId: 'top14' }),
    },
    {
      id: 'prod2',
      label: 'PRO D2',
      sub: '16 clubs • M',
      Emblem: ProD2Emblem,
      action: () => onNavigate({ type: 'competition', competitionId: 'prod2' }),
    },
    {
      id: 'elite1',
      label: 'ÉLITE 1',
      sub: '10 clubs • F',
      Emblem: Elite1Emblem,
      action: () => onNavigate({ type: 'competition', competitionId: 'elite1' }),
    },
    {
      id: 'elite2',
      label: 'ÉLITE 2',
      sub: '10 clubs • F',
      Emblem: Elite2Emblem,
      action: () => onNavigate({ type: 'competition', competitionId: 'elite2' }),
    },
    {
      id: 'europe',
      label: 'Coupes d’Europe',
      sub: 'Champions & Challenge',
      Emblem: EuropeCupEmblem,
      action: () => onNavigate({ type: 'europe' }),
    },
    {
      id: 'france',
      label: 'Équipes de France',
      sub: 'XV M, XV F & U20',
      Emblem: FranceRugbyCoqEmblem,
      action: () => onNavigate({ type: 'france' }),
    },
  ];

  const handleSheetNavigate = (fn: () => void) => {
    setSheetOpen(false);
    fn();
  };

  return (
    <>
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Compétitions et outils OVALIA"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div className="pb-safe max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-[#00A8FF]/50 bg-[#141418] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#FFD600]" />
                <h2 className="text-sm font-black uppercase tracking-wider text-[#FFD600]">
                  Compétitions &amp; Outils
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Fermer le menu compétitions"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-[#0E0E10] text-zinc-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {competitions.map(({ id, label, sub, Emblem, action }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSheetNavigate(action)}
                  data-speak={`Ouvrir ${label}`}
                  className="flex min-h-[64px] items-center gap-2.5 rounded-2xl border border-zinc-800 bg-[#0E0E10] p-2.5 text-left transition active:scale-[0.98] active:border-[#FFD600]"
                >
                  <Emblem className="h-10 w-10 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-black text-white">{label}</div>
                    <div className="truncate text-[10px] text-zinc-400">{sub}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-zinc-800 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onInstallPwa();
                  }}
                  data-speak={isInstalled ? 'Application OVALIA installée' : 'Installer l’application OVALIA sur ce téléphone'}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#00A8FF]/60 bg-[#00A8FF]/15 px-3 py-2 text-xs font-black text-[#38BDF8]"
                >
                  <Download className="h-4 w-4" />
                  <span>{isInstalled ? 'Installée' : 'Installer l’appli'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSheetNavigate(onShare)}
                  data-speak="Partager OVALIA"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2 text-xs font-black text-zinc-100"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Partager</span>
                </button>
              </div>

              {installFeedback && (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-[#00A8FF]/40 bg-[#141A24] p-2.5 text-[11px] leading-snug text-sky-200">
                  <span>{installFeedback}</span>
                  <button
                    type="button"
                    onClick={onClearInstallFeedback}
                    className="shrink-0 font-bold text-[#FFD600]"
                  >
                    OK
                  </button>
                </div>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleSheetNavigate(onOpenAdminDash)}
                  data-speak="Ouvrir le tableau de bord Administrateur"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFD600]/60 bg-[#FFD600]/15 px-3 py-2 text-xs font-black text-[#FFD600]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Tableau de bord Administrateur</span>
                  <BarChart3 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Navigation mobile OVALIA"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-[#0E0E10]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid h-[58px] grid-cols-5 items-stretch">
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              onNavigate({ type: 'home' });
            }}
            data-speak="Accueil OVALIA"
            aria-label="Accueil"
            aria-current={currentView.type === 'home' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
              currentView.type === 'home' ? 'text-[#FFD600]' : 'text-zinc-400 active:text-white'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Accueil</span>
          </button>

          <button
            type="button"
            onClick={() => setSheetOpen((prev) => !prev)}
            data-speak="Ouvrir le menu des compétitions, installation et partage"
            aria-label="Compétitions et outils"
            aria-expanded={sheetOpen}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
              sheetOpen || isCompActive ? 'text-[#FFD600]' : 'text-zinc-400 active:text-white'
            }`}
          >
            <Trophy className="h-5 w-5" />
            <span>Compét.</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              onNavigate({ type: 'vestiaire' });
            }}
            data-speak="Troisième mi-temps : perles, pronostics, quiz sur 20, records, histoire et livres"
            aria-label="Troisième mi-temps"
            aria-current={currentView.type === 'vestiaire' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
              currentView.type === 'vestiaire' ? 'text-[#FFD600]' : 'text-zinc-400 active:text-white'
            }`}
          >
            <MessageSquareQuote className="h-5 w-5" />
            <span>3e mi-t.</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              onNavigate({ type: 'community' });
            }}
            data-speak="Tribune communautaire modérée OVALIA"
            aria-label="Tribune"
            aria-current={currentView.type === 'community' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
              currentView.type === 'community' ? 'text-[#FFD600]' : 'text-zinc-400 active:text-white'
            }`}
          >
            <MessageCircle className="h-5 w-5" />
            <span>Tribune</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              onOpenSearch();
            }}
            data-speak="Rechercher un club, un joueur ou une annonce"
            aria-label="Rechercher"
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-zinc-400 transition active:text-[#00A8FF]"
          >
            <Search className="h-5 w-5" />
            <span>Chercher</span>
          </button>
        </div>
      </nav>
    </>
  );
};
