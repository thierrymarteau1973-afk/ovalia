import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRightLeft,
  Award,
  Newspaper,
  PlaySquare,
  Search,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { CLUB_PRO_SQUADS } from '../data/squadsCatalog';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { CompetitionSportsData } from '../services/dataService';
import { sanitizeText } from '../security/sanitize';
import { ClubRecord, PlayerRecord, RssArticle, YouTubeVideoItem } from '../types/ovalia';
import {
  MatchResultsList,
  StandingsAndLeadersPanel,
  UpcomingMatchesPanel,
} from './MatchAndStandingsKit';
import { PlayerCard } from './PlayerCard';
import { RssFeedList } from './RssFeedList';
import { SpeakButton } from './SpeakButton';
import { YouTubeCard } from './YouTubeCard';

interface ClubDetailViewProps {
  club: ClubRecord;
  liveSquad?: PlayerRecord[];
  isFavorite: boolean;
  canToggleFavorite: boolean;
  divisionSportsData?: CompetitionSportsData;
  rssArticles: (RssArticle & { tags?: string[] })[];
  youtubeVideos: YouTubeVideoItem[];
  voice: VoiceAccessibilityAPI;
  onBack: () => void;
  onToggleFavorite: (slug: string) => void;
}

type ClubTabId = 'pro' | 'videos' | 'infirmerie' | 'transferts' | 'actu' | 'suivi-favori';

export const ClubDetailView: React.FC<ClubDetailViewProps> = ({
  club,
  liveSquad,
  isFavorite,
  canToggleFavorite,
  divisionSportsData,
  rssArticles,
  youtubeVideos,
  voice,
  onBack,
  onToggleFavorite,
}) => {
  const [activeTab, setActiveTab] = useState<ClubTabId>('pro');
  const [playerQuery, setPlayerQuery] = useState('');
  const [positionGroup, setPositionGroup] = useState<'all' | 'avants' | 'charniere' | 'arrieres'>('all');
  const [titlesModal, setTitlesModal] = useState<'france' | 'europe' | null>(null);

  const allClubPlayers = useMemo(() => {
    const fallback = club.proSquad.length > 0 ? club.proSquad : CLUB_PRO_SQUADS[club.slug] || [];
    if (!liveSquad || liveSquad.length === 0) return fallback;
    // Fusionner les données enrichies du catalogue (mensurations/palmarès) avec l'effectif complet officiel
    const byNorm = new Map(
      fallback.map((p) => [
        p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
        p,
      ])
    );
    return liveSquad.map((p) => {
      const k = p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const extra = byNorm.get(k);
      if (!extra) return p;
      return {
        ...p,
        heightCm: p.heightCm ?? extra.heightCm ?? null,
        weightKg: p.weightKg ?? extra.weightKg ?? null,
        caps: p.caps ?? extra.caps ?? null,
        honours: p.honours && p.honours.length > 0 ? p.honours : extra.honours || [],
      };
    });
  }, [club, liveSquad]);

  const squadPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    return allClubPlayers.filter((p) => {
      if (positionGroup !== 'all') {
        const pos = p.position.toLowerCase();
        if (positionGroup === 'avants' && !/pilier|talonneur|ligne|flanker|avant/i.test(pos)) return false;
        if (positionGroup === 'charniere' && !/m[êe]l[ée]e|ouverture/i.test(pos)) return false;
        if (positionGroup === 'arrieres' && !/centre|ailier|arri[èe]re|trois[- ]quarts/i.test(pos)) return false;
      }
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.position.toLowerCase().includes(q);
    });
  }, [allClubPlayers, playerQuery, positionGroup]);

  const clubKeywords = useMemo(() => {
    const raw = [club.name, club.city, club.shortCode]
      .join(' ')
      .toLowerCase()
      .split(/[\s/-]+/)
      .filter(
        (w) =>
          w.length >= 4 &&
          !['rugby', 'stade', 'club', 'feminin', 'féminin', 'olympique', 'union', 'section'].includes(w)
      );
    return Array.from(new Set([club.name.toLowerCase(), club.city.toLowerCase(), ...raw]));
  }, [club]);

  const matchesClubText = (text: string) => {
    const lower = text.toLowerCase();
    return clubKeywords.some((k) => lower.includes(k));
  };

  const clubRss = useMemo(
    () =>
      rssArticles.filter(
        (a) =>
          a.clubSlug === club.slug ||
          a.tags?.includes(club.slug) ||
          matchesClubText(`${a.title} ${a.summary || ''}`)
      ),
    [rssArticles, club.slug, clubKeywords]
  );

  const transferRss = useMemo(() => {
    const clubTransfers = clubRss.filter((a) => a.tags?.includes('transferts'));
    if (clubTransfers.length > 0) return clubTransfers;
    return rssArticles.filter((a) => a.tags?.includes('transferts')).slice(0, 8);
  }, [clubRss, rssArticles]);

  const infirmaryRss = useMemo(
    () => clubRss.filter((a) => a.tags?.includes('infirmerie-discipline')),
    [clubRss]
  );

  const clubVideos = useMemo(
    () =>
      youtubeVideos.filter(
        (v) => v.tag === club.slug || matchesClubText(`${v.title} ${v.channelTitle}`)
      ),
    [youtubeVideos, club.slug, clubKeywords]
  );

  const clubResults = useMemo(
    () =>
      (divisionSportsData?.results || []).filter(
        (m) => matchesClubText(m.homeTeam) || matchesClubText(m.awayTeam)
      ),
    [divisionSportsData, clubKeywords]
  );

  const clubUpcoming = useMemo(
    () =>
      (divisionSportsData?.upcoming || []).filter(
        (m) => matchesClubText(m.homeTeam) || matchesClubText(m.awayTeam)
      ),
    [divisionSportsData, clubKeywords]
  );

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
      {/* En-tête compacte du club avec palmarès intégré */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            data-speak="Bouton Retour"
            aria-label="Retour"
            className="hidden items-center gap-1.5 rounded-xl border-2 border-[#FFD600] bg-[#FFD600] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300 lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4 stroke-[3]" />
            Retour
          </button>
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 text-sm font-black text-white shadow-twitch"
            style={{
              background: `linear-gradient(135deg, ${club.badgeColorPrimary}, ${club.badgeColorSecondary})`,
            }}
          >
            {club.shortCode}
          </div>
          <div>
            <h1 className="text-lg font-black text-[#FFD600] sm:text-xl">{club.name}</h1>
            <p className="text-[11px] text-zinc-400">
              {club.city}
              {club.postalCode ? ` (${club.postalCode})` : ''} • {club.divisionLabel} •{' '}
              {club.gender === 'feminin' ? 'Féminin' : 'Masculin'}
            </p>
          </div>
        </div>

        {/* Palmarès rapide + Lecture + Favori */}
        <div className="flex flex-wrap items-center gap-1.5">
          <SpeakButton
            label="Lecture"
            speakLabel={`Bouton Lecture de la fiche du club ${club.name}`}
            text={`${club.name}, ville de ${club.city}, division ${club.divisionLabel}. ${club.frenchChampionshipTitles.length} titre de Champion de France et ${club.europeanCupTitles.length} titre européen. ${squadPlayers.length} fiches joueurs disponibles.`}
          />
          <button
            type="button"
            onClick={() => setTitlesModal('france')}
            data-speak={`Palmarès France de ${club.name}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#FFD600]/50 bg-[#FFD600]/10 px-2.5 py-1.5 text-[11px] font-black text-[#FFD600] hover:bg-[#FFD600] hover:text-[#0E0E10]"
          >
            <Trophy className="h-3.5 w-3.5" />
            France ({club.frenchChampionshipTitles.length})
          </button>
          <button
            type="button"
            onClick={() => setTitlesModal('europe')}
            data-speak={`Palmarès Europe de ${club.name}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#00A8FF]/50 bg-[#00A8FF]/15 px-2.5 py-1.5 text-[11px] font-black text-[#38BDF8] hover:bg-[#00A8FF] hover:text-[#0E0E10]"
          >
            <Award className="h-3.5 w-3.5" />
            Europe ({club.europeanCupTitles.length})
          </button>
          {canToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(club.slug)}
              data-speak={isFavorite ? `Retirer ${club.name} des favoris` : `Ajouter ${club.name} aux favoris`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-black transition ${
                isFavorite
                  ? 'border-[#FFD600] bg-[#FFD600] text-[#0E0E10]'
                  : 'border-zinc-700 bg-[#18181B] text-zinc-200 hover:border-[#FFD600] hover:text-[#FFD600]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'Favori' : 'Ajouter favori'}
            </button>
          )}
        </div>
      </div>

      {/* Onglets du club + filtre joueur */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-[#141418] p-1">
        <div className="no-scrollbar flex w-full flex-nowrap gap-1 overflow-x-auto lg:w-auto lg:flex-wrap" role="tablist">
          {(
            [
              ['pro', `Fiches Joueurs (${squadPlayers.length})`, Users],
              ['actu', 'Annonces', Newspaper],
              ['videos', 'Vidéos', PlaySquare],
              ['infirmerie', 'Infirmerie', Activity],
              ['transferts', 'Transferts', ArrowRightLeft],
              ...(isFavorite ? ([['suivi-favori', 'Suivi sportif', Trophy]] as const) : []),
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              data-speak={`${club.name}, ${label}`}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
                activeTab === id
                  ? 'bg-[#00A8FF] text-[#0E0E10] shadow-electric'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'pro' && (
          <div className="flex w-full flex-wrap items-center gap-1.5 lg:w-auto">
            <div className="no-scrollbar flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto sm:w-auto">
              {(
                [
                  ['all', `Tous (${allClubPlayers.length})`],
                  ['avants', 'Avants'],
                  ['charniere', 'Charnière'],
                  ['arrieres', 'Trois-quarts'],
                ] as const
              ).map(([gid, glabel]) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setPositionGroup(gid)}
                  data-speak={`Filtrer ${glabel}`}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[10px] font-black transition lg:px-2 lg:py-1 ${
                    positionGroup === gid
                      ? 'border-[#FFD600] bg-[#FFD600]/20 text-[#FFD600]'
                      : 'border-zinc-700 bg-[#0E0E10] text-zinc-400 hover:text-white'
                  }`}
                >
                  {glabel}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-[190px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
                placeholder="Nom ou poste…"
                className="w-full rounded-lg border border-zinc-700 bg-[#0E0E10] py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-[#00A8FF] focus:outline-none lg:py-1"
              />
            </div>
          </div>
        )}
      </div>

      {/* Zone centrale */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {activeTab === 'pro' && (
          squadPlayers.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-5 text-xs text-zinc-400">
              Aucun joueur trouvé pour ce filtre.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {squadPlayers.map((player) => {
                const normName = player.name
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '');
                const lastName = normName.split(/\s+/).pop() || normName;
                const directMatches = youtubeVideos.filter((v) => {
                  const t = v.title
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '');
                  return t.includes(normName) || (lastName.length >= 4 && t.includes(lastName));
                });
                const combinedVideos =
                  directMatches.length > 0
                    ? directMatches
                    : clubVideos.length > 0
                      ? clubVideos.slice(0, 4)
                      : youtubeVideos
                          .filter((v) => v.tag === club.division || v.tag === 'top14')
                          .slice(0, 4);
                return (
                  <PlayerCard
                    key={player.id}
                    player={player}
                    variant="pro"
                    voice={voice}
                    matchedYoutubeVideos={combinedVideos}
                  />
                );
              })}
            </div>
          )
        )}

        {activeTab === 'actu' && (
          <RssFeedList
            title={`Annonces — ${club.name}`}
            articles={clubRss}
            emptyMessage={`Aucune annonce récente mentionnant ${club.name} dans les flux RSS synchronisés.`}
            maxItems={12}
          />
        )}

        {activeTab === 'videos' && (
          clubVideos.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
              Aucune vidéo YouTube récente synchronisée pour {club.name}.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {clubVideos.slice(0, 8).map((v) => (
                <YouTubeCard key={v.videoId} video={v} />
              ))}
            </div>
          )
        )}

        {activeTab === 'infirmerie' && (
          <div className="space-y-3">
            {club.infirmaryAndDiscipline.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {club.infirmaryAndDiscipline.map((item, idx) => (
                  <div key={idx} className="twitch-card rounded-xl p-3 text-xs">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-black text-white">{sanitizeText(item.playerName)}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                          item.type === 'suspension'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {item.type === 'suspension' ? 'Discipline' : 'Infirmerie'}
                      </span>
                    </div>
                    <p className="text-zinc-300">{sanitizeText(item.detail)}</p>
                  </div>
                ))}
              </div>
            )}
            <RssFeedList
              title={`Annonces Infirmerie & Discipline — ${club.name}`}
              articles={infirmaryRss}
              emptyMessage={`Aucune blessure ou suspension récente détectée pour ${club.name}.`}
              maxItems={8}
            />
          </div>
        )}

        {activeTab === 'transferts' && (
          <RssFeedList
            title={`Annonces Transferts — ${club.name}`}
            articles={transferRss}
            emptyMessage={`Aucune annonce transfert collectée pour ${club.name}.`}
            maxItems={10}
          />
        )}

        {activeTab === 'suivi-favori' && isFavorite && (
          <div className="space-y-4">
            <MatchResultsList
              matches={clubResults}
              sourceName={divisionSportsData?.sourceName || club.divisionLabel}
              sourceUrl={divisionSportsData?.sourceUrl || 'https://www.ffr.fr/'}
            />
            <StandingsAndLeadersPanel
              standings={divisionSportsData?.standings || []}
              topTryScorers={[]}
              topPointScorers={[]}
              showTop10={false}
              feminineLabels={club.gender === 'feminin'}
              sourceName={divisionSportsData?.sourceName || club.divisionLabel}
              sourceUrl={divisionSportsData?.sourceUrl || 'https://www.ffr.fr/'}
            />
            <UpcomingMatchesPanel
              matches={clubUpcoming}
              defaultBroadcaster={
                club.division === 'top14' || club.division === 'prod2'
                  ? 'Canal+ / Canal+ Sport'
                  : 'FFR TV'
              }
              feminineLabels={club.gender === 'feminin'}
              sourceName={divisionSportsData?.sourceName || club.divisionLabel}
              sourceUrl={divisionSportsData?.sourceUrl || 'https://www.ffr.fr/'}
            />
          </div>
        )}
      </div>

      {/* Modale détail des années du palmarès */}
      {titlesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTitlesModal(null);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#FFD600]/45 bg-[#18181B] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-black text-[#FFD600]">
                {titlesModal === 'france'
                  ? `Titres Championnat de France — ${club.name}`
                  : `Titres Coupe d’Europe — ${club.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setTitlesModal(null)}
                aria-label="Fermer le détail du palmarès"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const list =
                titlesModal === 'france'
                  ? club.frenchChampionshipTitles
                  : club.europeanCupTitles;
              if (list.length === 0) {
                return (
                  <p className="text-xs text-zinc-400">
                    {titlesModal === 'europe' && !club.participatesInEurope
                      ? 'Non applicable / Aucun titre.'
                      : 'Aucun titre enregistré pour cette compétition.'}
                  </p>
                );
              }
              return (
                <ul className="space-y-1.5">
                  {list.map((t, idx) => (
                    <li
                      key={`${t.year}-${idx}`}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#0E0E10] px-3.5 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-white">{t.competition}</span>
                        {t.note && <p className="text-[11px] text-zinc-400">{t.note}</p>}
                      </div>
                      <span className="font-mono text-sm font-black text-[#FFD600]">{t.year}</span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
