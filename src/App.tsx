import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Star } from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AuthModal } from './components/AuthModal';
import { BreakingNewsTicker } from './components/BreakingNewsTicker';
import { ClubDetailView } from './components/ClubDetailView';
import { CommunityView } from './components/CommunityView';
import { CompetitionView } from './components/CompetitionView';
import { EuropeView } from './components/EuropeView';
import { FavoriteClubsModal } from './components/FavoriteClubsModal';
import { FranceTeamsView } from './components/FranceTeamsView';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NotificationPreferencesModal } from './components/NotificationPreferencesModal';
import { ShareModal } from './components/ShareModal';
import { SplitFlapCounter } from './components/SplitFlapCounter';
import { VestiaireView } from './components/VestiaireView';
import { ArticleReaderProvider } from './contexts/ArticleReaderContext';
import { VoiceProvider } from './contexts/VoiceContext';
import { CLUBS_CATALOG, CURRENT_SEASON, getClubBySlug } from './data/clubsCatalog';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useVoiceAccessibility } from './hooks/useVoiceAccessibility';
import {
  AdminRealtimeMetrics,
  computeAdminMetrics,
  ensureAdminAccountInitialized,
  getActiveSession,
  getActiveUser,
  logoutUser,
  subscribeRealtimeMetrics,
  touchOnlineHeartbeat,
  updateUserFavorites,
} from './services/authService';
import {
  loadBreakingOnly,
  loadOvaliaLiveBundle,
  OvaliaLiveBundle,
} from './services/dataService';
import { countActiveAlertRules } from './services/notificationService';
import {
  AppRatingSummary,
  computeAppRatingSummary,
  getUserAppRating,
  saveUserAppRating,
} from './services/ratingService';
import { AppView, CompetitionId, UserAccount } from './types/ovalia';

const EMPTY_BUNDLE: OvaliaLiveBundle = {
  breaking: { updatedAt: null, items: [] },
  rss: { updatedAt: null, articles: [] },
  youtube: { updatedAt: null, videos: [] },
  podcasts: { updatedAt: null, audio: [] },
  books: { updatedAt: null, books: [] },
  history: { generatedAt: null, model: 'Ollama llama3:latest', pages: [] },
  sports: { updatedAt: null, season: CURRENT_SEASON, competitions: {}, france: {} },
  clubSquads: {},
  playerHonours: {},
  health: {},
};

export default function App() {
  const voice = useVoiceAccessibility();
  const [view, setView] = useState<AppView>({ type: 'home' });
  const [previousView, setPreviousView] = useState<AppView>({ type: 'home' });
  const [user, setUser] = useState<UserAccount | null>(null);
  const [metrics, setMetrics] = useState<AdminRealtimeMetrics>(() => computeAdminMetrics());
  const [ratingSummary, setRatingSummary] = useState<AppRatingSummary>(() => computeAppRatingSummary());
  const [bundle, setBundle] = useState<OvaliaLiveBundle>(EMPTY_BUNDLE);

  const [authOpen, setAuthOpen] = useState(false);
  const [adminDashOpen, setAdminDashOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const pwaInstall = usePwaInstall();

  const handleMobileShare = useCallback(async () => {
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
  }, []);

  const navigateTo = useCallback((next: AppView) => {
    setView((curr) => {
      if (next.type === 'club' && curr.type !== 'club') {
        setPreviousView(curr);
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshMetrics = useCallback(() => {
    setMetrics(computeAdminMetrics());
    setRatingSummary(computeAppRatingSummary());
  }, []);

  useEffect(() => {
    let mounted = true;
    ensureAdminAccountInitialized().then(() => {
      if (!mounted) return;
      const existing = getActiveUser();
      setUser(existing);
      refreshMetrics();
    });

    const unsub = subscribeRealtimeMetrics(() => {
      refreshMetrics();
    });

    const hb = window.setInterval(() => {
      touchOnlineHeartbeat(getActiveSession());
      refreshMetrics();
    }, 30_000);

    return () => {
      mounted = false;
      unsub();
      window.clearInterval(hb);
    };
  }, [refreshMetrics]);

  useEffect(() => {
    loadOvaliaLiveBundle().then((data) => setBundle(data));

    const breakingPoll = window.setInterval(() => {
      loadBreakingOnly().then((fresh) => {
        setBundle((prev) => ({ ...prev, breaking: fresh }));
      });
    }, 60_000);

    const fullPoll = window.setInterval(() => {
      loadOvaliaLiveBundle().then((data) => setBundle(data));
    }, 2 * 60 * 60 * 1000);

    return () => {
      window.clearInterval(breakingPoll);
      window.clearInterval(fullPoll);
    };
  }, []);

  const favoriteClubs = useMemo(() => {
    if (!user) return [];
    return user.favoriteClubIds
      .map((slug) => getClubBySlug(slug))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [user]);

  const clubNamesBySlug = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of CLUBS_CATALOG) map[c.slug] = c.name;
    return map;
  }, []);

  const podcastVideos = useMemo(
    () =>
      bundle.youtube.videos.filter(
        (v) => v.category === 'podcast-video' || v.tag === 'podcast' || v.tag === 'canal'
      ),
    [bundle.youtube.videos]
  );

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setAdminDashOpen(false);
    setFavoritesOpen(false);
    setNotificationsOpen(false);
    refreshMetrics();
  };

  const handleSaveFavorites = (slugs: string[]) => {
    if (!user) return;
    const updated = updateUserFavorites(user.id, slugs);
    if (updated) {
      setUser(updated);
      refreshMetrics();
    }
  };

  const handleToggleClubFavorite = (slug: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const exists = user.favoriteClubIds.includes(slug);
    const next = exists
      ? user.favoriteClubIds.filter((s) => s !== slug)
      : [...user.favoriteClubIds, slug];
    handleSaveFavorites(next);
  };

  const activeClub = view.type === 'club' ? getClubBySlug(view.clubSlug) : undefined;

  return (
    <VoiceProvider voice={voice}>
      <ArticleReaderProvider voice={voice}>
      <div className="flex min-h-screen flex-col bg-[#0E0E10] text-zinc-100 lg:h-screen lg:overflow-hidden">
        {/* EN-TÊTE COMPACT */}
        <Header
          user={
            user
              ? {
                  id: user.id,
                  email: user.email,
                  displayName: user.displayName,
                  role: user.role,
                }
              : null
          }
          voice={voice}
          adminCounterSlot={
            user?.role === 'admin' ? (
              <SplitFlapCounter
                value={metrics.totalUsers}
                onClick={() => setAdminDashOpen(true)}
              />
            ) : (
              <div
                className="pointer-events-none select-none opacity-90"
                aria-label={`${metrics.totalUsers} inscrits`}
                title="Compteur d'inscrits (accès tableau de bord réservé à l'Administrateur)"
              >
                <SplitFlapCounter value={metrics.totalUsers} onClick={() => {}} />
              </div>
            )
          }
          canGoBack={view.type !== 'home'}
          onBack={() => {
            if (view.type === 'club') {
              navigateTo(previousView);
            } else {
              navigateTo({ type: 'home' });
            }
          }}
          onGoHome={() => navigateTo({ type: 'home' })}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenCommunity={() => navigateTo({ type: 'community' })}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={handleLogout}
        />

        {/* INFOLINE FIXE EN HAUT (BREAKING NEWS EN CONTINU, MODE SOMBRE SANS COOKIES) */}
        <BreakingNewsTicker
          items={bundle.breaking.items}
          lastCheckedAt={bundle.breaking.updatedAt}
        />

        {/* CONTENU PRINCIPAL : 1 ÉCRAN EN PAYSAGE SUR PC, PORTRAIT RESPONSIVE SUR MOBILE */}
        <main className="mx-auto w-full max-w-[1680px] flex-1 px-3 py-2.5 lg:min-h-0 lg:overflow-hidden lg:px-5">
          {view.type === 'home' && (
            <HomeView
              user={user}
              favoriteClubs={favoriteClubs}
              rssArticles={bundle.rss.articles}
              podcastVideos={bundle.youtube.videos.length > 0 ? bundle.youtube.videos : podcastVideos}
              audioPodcasts={bundle.podcasts.audio}
              activeAlertCount={user ? countActiveAlertRules(user.notificationPrefs) : 0}
              onNavigate={navigateTo}
              onOpenAuth={() => setAuthOpen(true)}
              onOpenFavoritesPicker={() => setFavoritesOpen(true)}
              onOpenNotifications={() => setNotificationsOpen(true)}
            />
          )}

          {view.type === 'competition' &&
            (view.competitionId === 'top14' ||
              view.competitionId === 'prod2' ||
              view.competitionId === 'elite1' ||
              view.competitionId === 'elite2') && (
              <CompetitionView
                competitionId={view.competitionId}
                sportsData={bundle.sports.competitions[view.competitionId]}
                clubSquads={bundle.clubSquads}
                rssArticles={bundle.rss.articles}
                youtubeVideos={bundle.youtube.videos}
                onBack={() => navigateTo({ type: 'home' })}
                onSelectClub={(clubSlug) => navigateTo({ type: 'club', clubSlug })}
              />
            )}

          {view.type === 'europe' && (
            <EuropeView
              championsCup={bundle.sports.competitions['champions-cup']}
              challengeCup={bundle.sports.competitions['challenge-cup']}
              clubSquads={bundle.clubSquads}
              rssArticles={bundle.rss.articles}
              youtubeVideos={bundle.youtube.videos}
              onBack={() => navigateTo({ type: 'home' })}
              onSelectClub={(clubSlug) => navigateTo({ type: 'club', clubSlug })}
            />
          )}

          {view.type === 'france' && (
            <FranceTeamsView
              franceData={bundle.sports.france}
              playerHonours={bundle.playerHonours}
              rssArticles={bundle.rss.articles}
              youtubeVideos={bundle.youtube.videos}
              voice={voice}
              onBack={() => navigateTo({ type: 'home' })}
            />
          )}

          {view.type === 'vestiaire' && (
            <div className="h-full overflow-y-auto pr-0.5">
              <VestiaireView
                user={user}
                top14={bundle.sports.competitions.top14}
                prod2={bundle.sports.competitions.prod2}
                books={bundle.books.books}
                booksUpdatedAt={bundle.books.updatedAt}
                history={bundle.history}
                voice={voice}
                onBack={() => navigateTo({ type: 'home' })}
                onOpenAuth={() => setAuthOpen(true)}
              />
            </div>
          )}

          {view.type === 'community' && (
            <div className="h-full overflow-y-auto pr-0.5">
              <CommunityView
                user={user}
                onBack={() => navigateTo({ type: 'home' })}
                onOpenAuth={() => setAuthOpen(true)}
              />
            </div>
          )}

          {view.type === 'club' && activeClub && (
            <ClubDetailView
              club={activeClub}
              liveSquad={bundle.clubSquads[activeClub.slug]}
              isFavorite={Boolean(user?.favoriteClubIds.includes(activeClub.slug))}
              canToggleFavorite={Boolean(user)}
              divisionSportsData={
                bundle.sports.competitions[activeClub.division as CompetitionId]
              }
              rssArticles={bundle.rss.articles}
              youtubeVideos={bundle.youtube.videos}
              voice={voice}
              onBack={() => navigateTo(previousView)}
              onToggleFavorite={handleToggleClubFavorite}
            />
          )}
        </main>

        {/* PIED DE PAGE COMPACT */}
        <footer className="shrink-0 border-t border-zinc-800/80 bg-[#09090B] px-3 py-1.5 pb-[calc(64px+env(safe-area-inset-bottom,0px))] text-[11px] text-zinc-500 lg:px-5 lg:pb-1.5">
          <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00A8FF]" />
              <span>
                <strong className="text-zinc-300">OVALIA</strong> • Saison {CURRENT_SEASON} • Mode sombre intégral, zéro cookie
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-zinc-400">Note :</span>
              <div className="flex items-center gap-0.5" role="group" aria-label="Noter OVALIA de 1 à 5 étoiles">
                {([1, 2, 3, 4, 5] as const).map((star) => {
                  const currentUserRating = getUserAppRating(user?.id ?? null) || 0;
                  const filled = star <= currentUserRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => {
                        if (!user) {
                          setAuthOpen(true);
                          return;
                        }
                        const updated = saveUserAppRating(user.id, star);
                        setRatingSummary(updated);
                      }}
                      aria-label={`Donner ${star} étoile${star > 1 ? 's' : ''} sur 5`}
                      className="p-0.5 transition hover:scale-110"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          filled ? 'fill-[#FFD600] text-[#FFD600]' : 'text-zinc-600 hover:text-[#FFD600]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              {ratingSummary.average !== null && (
                <span className="font-mono text-[10px] font-bold text-[#FFD600]">
                  {ratingSummary.average}/5 ({ratingSummary.totalVotes})
                </span>
              )}
            </div>

            <div>
              RSS :{' '}
              {bundle.rss.updatedAt
                ? new Date(bundle.rss.updatedAt).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Synchronisation…'}
            </div>
          </div>
        </footer>

        <MobileBottomNav
          currentView={view}
          isAdmin={user?.role === 'admin'}
          isInstalled={pwaInstall.isInstalled}
          installFeedback={pwaInstall.installFeedback}
          onClearInstallFeedback={pwaInstall.clearFeedback}
          onNavigate={navigateTo}
          onOpenSearch={() => setSearchOpen(true)}
          onInstallPwa={() => {
            void pwaInstall.promptInstall();
          }}
          onShare={() => {
            void handleMobileShare();
          }}
          onOpenAdminDash={() => setAdminDashOpen(true)}
        />

        <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />

        <GlobalSearchModal
          open={searchOpen}
          bundle={bundle}
          onClose={() => setSearchOpen(false)}
          onSelectClub={(clubSlug) => navigateTo({ type: 'club', clubSlug })}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={(loggedUser) => {
            setUser(loggedUser);
            refreshMetrics();
          }}
        />

        {user?.role === 'admin' && (
          <AdminDashboardModal
            open={adminDashOpen}
            metrics={metrics}
            ratingSummary={ratingSummary}
            clubNamesBySlug={clubNamesBySlug}
            onClose={() => setAdminDashOpen(false)}
          />
        )}

        {user && (
          <>
            <FavoriteClubsModal
              open={favoritesOpen}
              allClubs={CLUBS_CATALOG}
              selectedSlugs={user.favoriteClubIds}
              onClose={() => setFavoritesOpen(false)}
              onSave={handleSaveFavorites}
            />
            <NotificationPreferencesModal
              open={notificationsOpen}
              user={user}
              favoriteClubs={favoriteClubs}
              onClose={() => setNotificationsOpen(false)}
              onUpdated={(updated) => setUser(updated)}
            />
          </>
        )}
      </div>
    </ArticleReaderProvider>
    </VoiceProvider>
  );
}
