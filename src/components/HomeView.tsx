import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Clock,
  Headphones,
  MessageSquareQuote,
  Moon,
  Newspaper,
  PlayCircle,
  Plus,
  Star,
  Volume2,
} from 'lucide-react';
import {
  Elite1Emblem,
  Elite2Emblem,
  EuropeCupEmblem,
  FranceRugbyCoqEmblem,
  ProD2Emblem,
  Top14Emblem,
} from './CompetitionEmblems';
import { SpeakButton } from './SpeakButton';
import { YouTubeCard } from './YouTubeCard';
import { useArticleReader } from '../contexts/ArticleReaderContext';
import { sanitizeText, validateHttpsUrl } from '../security/sanitize';
import {
  AppView,
  ClubRecord,
  PodcastAudioItem,
  RssArticle,
  UserAccount,
  YouTubeVideoItem,
} from '../types/ovalia';

interface HomeViewProps {
  user: UserAccount | null;
  favoriteClubs: ClubRecord[];
  rssArticles: (RssArticle & { tags?: string[] })[];
  podcastVideos: YouTubeVideoItem[];
  audioPodcasts: PodcastAudioItem[];
  activeAlertCount: number;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
  onOpenFavoritesPicker: () => void;
  onOpenNotifications: () => void;
}

type RightPanelTab = 'videos' | 'rss' | 'audio';

/**
 * TABLEAU DE BORD COMPACT SUR 1 SEUL ÉCRAN EN PAYSAGE (PC) + PORTRAIT RESPONSIVE (TÉLÉPHONE) :
 * - Colonne gauche (7/12) :
 *     - Grille 2×3 des 6 compétitions (accès direct aux icônes d'équipes)
 *     - Ligne partagée en bas : Mes équipes favorites (discret/optionnel) | Troisième mi-temps (accès direct aux 5 sous-onglets)
 * - Colonne droite (5/12) :
 *     - Panneau Médias & Presse : Vidéos YouTube | Flux RSS (mode sombre sans cookies + bouton Lecture) | Podcasts Audio
 */
export const HomeView: React.FC<HomeViewProps> = ({
  user,
  favoriteClubs,
  rssArticles,
  podcastVideos,
  audioPodcasts,
  activeAlertCount,
  onNavigate,
  onOpenAuth,
  onOpenFavoritesPicker,
  onOpenNotifications,
}) => {
  const { openArticle } = useArticleReader();
  const [rightTab, setRightTab] = useState<RightPanelTab>('videos');
  const [playingAudio, setPlayingAudio] = useState<PodcastAudioItem | null>(null);

  const competitions = [
    {
      id: 'top14',
      title: 'TOP 14',
      badge: 'Masculin • Div. 1',
      desc: '14 clubs • Effectifs, Classement & Compos',
      accent: 'yellow' as const,
      Emblem: Top14Emblem,
      speak: 'Top 14, accès direct aux icônes des 14 clubs',
      action: () => onNavigate({ type: 'competition', competitionId: 'top14' }),
    },
    {
      id: 'prod2',
      title: 'PRO D2',
      badge: 'Masculin • Div. 2',
      desc: '16 clubs • Effectifs, Classement & Compos',
      accent: 'blue' as const,
      Emblem: ProD2Emblem,
      speak: 'Pro D2, accès direct aux icônes des 16 clubs',
      action: () => onNavigate({ type: 'competition', competitionId: 'prod2' }),
    },
    {
      id: 'elite1',
      title: 'ÉLITE 1',
      badge: 'Féminin • Div. 1',
      desc: '10 clubs • Effectifs, Classement & Compos',
      accent: 'yellow' as const,
      Emblem: Elite1Emblem,
      speak: 'Élite 1 féminine, accès direct aux icônes des clubs',
      action: () => onNavigate({ type: 'competition', competitionId: 'elite1' }),
    },
    {
      id: 'elite2',
      title: 'ÉLITE 2',
      badge: 'Féminin • Div. 2',
      desc: '10 clubs • Effectifs, Classement & Compos',
      accent: 'blue' as const,
      Emblem: Elite2Emblem,
      speak: 'Élite 2 féminine, accès direct aux icônes des clubs',
      action: () => onNavigate({ type: 'competition', competitionId: 'elite2' }),
    },
    {
      id: 'europe',
      title: 'Coupes d’Europe',
      badge: 'EPCR • Champions & Challenge',
      desc: 'Clubs français engagés, Classements & Compos',
      accent: 'blue' as const,
      Emblem: EuropeCupEmblem,
      speak: 'Coupes d’Europe, accès direct aux clubs engagés',
      action: () => onNavigate({ type: 'europe' }),
    },
    {
      id: 'france',
      title: 'Équipes de France',
      badge: 'FFR • Coq Officiel',
      desc: 'XV Masculin, XV Féminin & France U20',
      accent: 'yellow' as const,
      Emblem: FranceRugbyCoqEmblem,
      speak: 'Équipes de France, accès direct aux équipes et fiches joueurs',
      action: () => onNavigate({ type: 'france' }),
    },
  ];

  const validRss = rssArticles
    .map((a) => ({
      ...a,
      safeTitle: sanitizeText(a.title),
      safeSummary: sanitizeText(a.summary || ''),
      safeSource: sanitizeText(a.source),
      safeUrl: validateHttpsUrl(a.url),
    }))
    .filter((a) => a.safeTitle && a.safeUrl)
    .slice(0, 14);

  return (
    <div className="grid grid-cols-1 gap-3 lg:h-full lg:grid-cols-12 lg:overflow-hidden">
      {/* COLONNE GAUCHE : 6 COMPÉTITIONS (GRILLE 2x3) + LIGNE PARTAGÉE FAVORIS / TROISIÈME MI-TEMPS */}
      <div className="flex flex-col gap-2.5 lg:col-span-7 lg:min-h-0">
        <div className="grid flex-1 grid-cols-2 gap-2 sm:gap-2.5 lg:min-h-0 lg:grid-rows-3">
          {competitions.map((comp) => {
            const Emblem = comp.Emblem;
            const isYellow = comp.accent === 'yellow';
            return (
              <button
                key={comp.id}
                type="button"
                onClick={comp.action}
                data-speak={comp.speak}
                className={`twitch-card ${
                  isYellow ? 'twitch-card-yellow' : ''
                } group flex flex-col items-start justify-between gap-1.5 rounded-2xl px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 sm:flex-row sm:items-center sm:px-4 sm:py-3 ${
                  isYellow ? 'focus-visible:ring-[#FFD600]' : 'focus-visible:ring-[#00A8FF]'
                }`}
              >
                <div className="flex w-full min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3.5">
                  <Emblem className="h-10 w-10 shrink-0 transition group-hover:scale-105 sm:h-14 sm:w-14 xl:h-16 xl:w-16" />
                  <div className="w-full min-w-0">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                        isYellow
                          ? 'bg-[#FFD600]/15 text-[#FFD600]'
                          : 'bg-[#00A8FF]/15 text-[#38BDF8]'
                      }`}
                    >
                      {comp.badge}
                    </span>
                    <h3
                      className={`mt-0.5 truncate text-sm font-black text-white sm:text-lg xl:text-xl ${
                        isYellow ? 'group-hover:text-[#FFD600]' : 'group-hover:text-[#00A8FF]'
                      }`}
                    >
                      {comp.title}
                    </h3>
                    <p className="line-clamp-1 text-[10px] text-zinc-400 sm:truncate sm:text-[11px]">{comp.desc}</p>
                  </div>
                </div>
                <ChevronRight
                  className={`hidden h-5 w-5 shrink-0 text-zinc-600 transition group-hover:translate-x-1 sm:block ${
                    isYellow ? 'group-hover:text-[#FFD600]' : 'group-hover:text-[#00A8FF]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* LIGNE PARTAGÉE EN BAS À GAUCHE : MES ÉQUIPES FAVORITES (discret) + TROISIÈME MI-TEMPS */}
        <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
          {/* Bloc 1 : Mes équipes favorites (discret / optionnel) */}
          <section
            aria-label="Mes équipes favorites"
            className="flex flex-col justify-between gap-2 rounded-2xl border border-zinc-800 bg-[#141418] px-3.5 py-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 text-[#FFD600]" />
                <h2 className="text-xs font-black uppercase tracking-wider text-zinc-200">
                  Mes équipes favorites
                </h2>
              </div>
              <div className="flex items-center gap-1">
                {user ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenNotifications}
                      data-speak="Bouton Alertes Push pour mes équipes favorites"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#18181B] px-2 py-1 text-[10px] font-bold text-[#38BDF8] hover:border-[#00A8FF]"
                    >
                      <Bell className="h-3 w-3" />
                      <span>{activeAlertCount > 0 ? activeAlertCount : 'Alertes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenFavoritesPicker}
                      data-speak="Bouton Choisir mes équipes favorites"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#18181B] px-2 py-1 text-[10px] font-bold text-[#FFD600] hover:border-[#FFD600]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Choisir</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    data-speak="Se connecter pour choisir des équipes favorites"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#18181B] px-2 py-1 text-[10px] font-bold text-zinc-300 hover:border-[#FFD600] hover:text-[#FFD600]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Ajouter</span>
                  </button>
                )}
              </div>
            </div>

            {!user || favoriteClubs.length === 0 ? (
              <p className="truncate text-[11px] text-zinc-500">
                Optionnel : épinglez vos clubs préférés pour un accès rapide.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {favoriteClubs.slice(0, 4).map((club) => (
                  <button
                    key={club.slug}
                    type="button"
                    onClick={() => onNavigate({ type: 'club', clubSlug: club.slug, fromFavorites: true })}
                    data-speak={`Ouvrir mon équipe favorite ${club.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#0E0E10] px-2 py-1 text-[11px] font-bold text-zinc-100 transition hover:border-[#FFD600] hover:text-[#FFD600]"
                  >
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded text-[8px] font-black text-white"
                      style={{
                        background: `linear-gradient(135deg, ${club.badgeColorPrimary}, ${club.badgeColorSecondary})`,
                      }}
                    >
                      {club.shortCode}
                    </span>
                    <span className="max-w-[110px] truncate">{club.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Bloc 2 : Troisième mi-temps (accès direct aux 6 sous-onglets) */}
          <button
            type="button"
            onClick={() => onNavigate({ type: 'vestiaire' })}
            data-speak="Bouton Troisième mi-temps : Perles et citations, Pronostics, Quiz sur 20, Records, Histoire et Bibliothèque rugby"
            className="twitch-card twitch-card-yellow group flex items-center justify-between gap-3 rounded-2xl border-[#FFD600]/55 bg-gradient-to-r from-[#1A1812] via-[#151822] to-[#18181B] px-4 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFD600]/50 bg-[#FFD600]/15 text-[#FFD600]">
                <MessageSquareQuote className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="inline-block rounded bg-[#FFD600]/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#FFD600]">
                  6 sous-onglets
                </span>
                <h2 className="truncate text-sm font-black text-white group-hover:text-[#FFD600]">
                  Troisième mi-temps
                </h2>
                <p className="truncate text-[10px] text-zinc-400">
                  Perles • Pronostics • Quiz /20 • Records • Histoire • Livres
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#FFD600] transition group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* COLONNE DROITE : VIDÉOS YOUTUBE, FLUX RSS (MODE SOMBRE) & PODCASTS AUDIO */}
      <div className="flex flex-col rounded-2xl border border-zinc-800 bg-[#141418] p-3 lg:col-span-5 lg:min-h-0 lg:overflow-hidden">
        <div
          className="mb-2.5 grid shrink-0 grid-cols-3 gap-1.5 rounded-xl border border-zinc-800 bg-[#0E0E10] p-1"
          role="tablist"
        >
          {(
            [
              ['videos', 'Vidéos YouTube', PlayCircle, 'Onglet Vidéos YouTube rugby'],
              ['rss', 'Flux RSS', Newspaper, 'Onglet Flux RSS et annonces rugby en mode sombre'],
              ['audio', 'Podcasts Audio', Headphones, 'Onglet Podcasts Audio rugby'],
            ] as const
          ).map(([tabId, label, Icon, speakLabel]) => (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={rightTab === tabId}
              onClick={() => setRightTab(tabId)}
              data-speak={speakLabel}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-black transition sm:gap-1.5 sm:px-2 sm:py-1.5 sm:text-[11px] ${
                rightTab === tabId
                  ? 'bg-[#00A8FF] text-[#0E0E10] shadow-electric'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pr-0.5">
          {rightTab === 'videos' && (
            podcastVideos.length === 0 ? (
              <p className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-4 text-xs text-zinc-400">
                En attente de la synchronisation YouTube.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {podcastVideos.slice(0, 16).map((video) => (
                  <YouTubeCard key={video.videoId} video={video} compact />
                ))}
              </div>
            )
          )}

          {rightTab === 'rss' && (
            validRss.length === 0 ? (
              <p className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-4 text-xs text-zinc-400">
                Synchronisation des flux RSS en cours…
              </p>
            ) : (
              <div className="space-y-2">
                {validRss.map((article, idx) => {
                  const dt = new Date(article.publishedAt);
                  const dateStr = Number.isNaN(dt.getTime())
                    ? ''
                    : dt.toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                  return (
                    <div
                      key={`${article.id}-${idx}`}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        openArticle({
                          title: article.safeTitle,
                          summary: article.safeSummary,
                          source: article.safeSource,
                          url: article.safeUrl!,
                          publishedAt: article.publishedAt,
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openArticle({
                            title: article.safeTitle,
                            summary: article.safeSummary,
                            source: article.safeSource,
                            url: article.safeUrl!,
                            publishedAt: article.publishedAt,
                          });
                        }
                      }}
                      data-speak={`Annonce ${article.safeSource} : ${article.safeTitle}`}
                      className="twitch-card group flex cursor-pointer flex-col gap-1.5 rounded-xl p-2.5 text-left"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="rounded bg-[#00A8FF]/15 px-1.5 py-0.5 font-bold text-[#38BDF8]">
                          {article.safeSource}
                        </span>
                        {dateStr && (
                          <span className="inline-flex items-center gap-1 text-zinc-400">
                            <Clock className="h-3 w-3" />
                            {dateStr}
                          </span>
                        )}
                      </div>
                      <h4 className="line-clamp-2 text-xs font-bold text-zinc-100 group-hover:text-[#FFD600]">
                        {article.safeTitle}
                      </h4>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00A8FF]">
                          <Moon className="h-3 w-3" />
                          Mode sombre sans cookies
                        </span>
                        <SpeakButton
                          compact
                          label="Lecture"
                          speakLabel={`Bouton Lecture de l'annonce ${article.safeSource}`}
                          text={`${article.safeSource}. ${article.safeTitle}. ${article.safeSummary || ''}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {rightTab === 'audio' && (
            <div className="space-y-2">
              {playingAudio && validateHttpsUrl(playingAudio.audioUrl) && (
                <div className="rounded-xl border border-[#FFD600]/50 bg-[#0E0E10] p-2.5">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="truncate font-black text-[#FFD600]">
                      {sanitizeText(playingAudio.title)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPlayingAudio(null)}
                      data-speak="Bouton Fermer le lecteur audio"
                      className="text-[10px] font-bold text-zinc-400 hover:text-white"
                    >
                      Fermer
                    </button>
                  </div>
                  <audio
                    controls
                    autoPlay
                    src={validateHttpsUrl(playingAudio.audioUrl)!}
                    className="h-8 w-full"
                  />
                </div>
              )}

              {audioPodcasts.length === 0 ? (
                <p className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-4 text-xs text-zinc-400">
                  Aucun épisode audio collecté pour l’instant.
                </p>
              ) : (
                audioPodcasts.slice(0, 12).map((ep, idx) => {
                  const safeAudio = validateHttpsUrl(ep.audioUrl);
                  const safeTitle = sanitizeText(ep.title);
                  const safeShow = sanitizeText(ep.showName);
                  return (
                    <button
                      key={`${ep.id}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (safeAudio) setPlayingAudio(ep);
                      }}
                      data-speak={`Bouton Lecture du podcast ${safeShow} : ${safeTitle}`}
                      className="twitch-card twitch-card-yellow flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase text-[#FFD600]">
                          {safeShow}
                        </span>
                        <h4 className="truncate text-xs font-bold text-zinc-100">{safeTitle}</h4>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FFD600]/15 px-2 py-1 text-[10px] font-black text-[#FFD600]">
                        <Volume2 className="h-3 w-3" />
                        Lecture
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
