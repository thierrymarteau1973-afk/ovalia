import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ListOrdered,
  Newspaper,
  PlaySquare,
  Shield,
  Trophy,
} from 'lucide-react';
import { getClubsByCompetitionSortedByCity } from '../data/clubsCatalog';
import { CLUB_PRO_SQUADS } from '../data/squadsCatalog';
import { CompetitionSportsData } from '../services/dataService';
import { CompetitionId, PlayerRecord, RssArticle, YouTubeVideoItem } from '../types/ovalia';
import {
  Elite1Emblem,
  Elite2Emblem,
  ProD2Emblem,
  Top14Emblem,
} from './CompetitionEmblems';
import {
  MatchResultsList,
  StandingsAndLeadersPanel,
  UpcomingMatchesPanel,
} from './MatchAndStandingsKit';
import { RssFeedList } from './RssFeedList';
import { SpeakButton } from './SpeakButton';
import { YouTubeCard } from './YouTubeCard';

interface CompetitionViewProps {
  competitionId: Extract<CompetitionId, 'top14' | 'prod2' | 'elite1' | 'elite2'>;
  sportsData?: CompetitionSportsData;
  clubSquads?: Record<string, PlayerRecord[]>;
  rssArticles: (RssArticle & { tags?: string[] })[];
  youtubeVideos: YouTubeVideoItem[];
  onBack: () => void;
  onSelectClub: (clubSlug: string) => void;
}

const COMP_META = {
  top14: {
    title: 'TOP 14',
    subtitle: 'Championnat de France Masculin — LNR',
    broadcaster: 'Canal+ / Canal+ Sport',
    feminine: false,
    officialUrl: 'https://top14.lnr.fr/',
    sourceName: 'LNR Top 14',
    Emblem: Top14Emblem,
  },
  prod2: {
    title: 'PRO D2',
    subtitle: 'Championnat de France Masculin Division 2 — LNR',
    broadcaster: 'Canal+ Sport / Canal+ Live',
    feminine: false,
    officialUrl: 'https://prod2.lnr.fr/',
    sourceName: 'LNR Pro D2',
    Emblem: ProD2Emblem,
  },
  elite1: {
    title: 'ÉLITE 1 FÉMININE',
    subtitle: 'Championnat de France Féminin Division 1 — FFR',
    broadcaster: 'Canal+ / France TV / FFR TV',
    feminine: true,
    officialUrl: 'https://competitions.ffr.fr/competitions/elite-1-feminine.html',
    sourceName: 'FFR Compétitions (Élite 1)',
    Emblem: Elite1Emblem,
  },
  elite2: {
    title: 'ÉLITE 2 FÉMININE',
    subtitle: 'Championnat de France Féminin Division 2 — FFR',
    broadcaster: 'FFR TV / Streaming officiel',
    feminine: true,
    officialUrl: 'https://competitions.ffr.fr/competitions/elite-2-feminine.html',
    sourceName: 'FFR Compétitions (Élite 2)',
    Emblem: Elite2Emblem,
  },
} as const;

type CompSubTab = 'clubs' | 'standings' | 'results' | 'upcoming' | 'videos' | 'news';

export const CompetitionView: React.FC<CompetitionViewProps> = ({
  competitionId,
  sportsData,
  clubSquads = {},
  rssArticles,
  youtubeVideos,
  onBack,
  onSelectClub,
}) => {
  // Ouverture directe sur les icônes des équipes / clubs !
  const [subTab, setSubTab] = useState<CompSubTab>('clubs');
  const meta = COMP_META[competitionId];
  const clubs = useMemo(() => getClubsByCompetitionSortedByCity(competitionId), [competitionId]);

  const filteredRss = useMemo(() => {
    const matched = rssArticles.filter((a) => a.tags?.includes(competitionId));
    return matched.length > 0 ? matched : rssArticles.slice(0, 10);
  }, [rssArticles, competitionId]);

  const filteredVideos = useMemo(() => {
    const direct = youtubeVideos.filter(
      (v) =>
        v.tag === competitionId ||
        (competitionId === 'elite1' && /élite\s?1|féminin|feminin/i.test(v.title)) ||
        (competitionId === 'elite2' && /élite\s?2|féminin|feminin/i.test(v.title))
    );
    return direct.slice(0, 8);
  }, [youtubeVideos, competitionId]);

  const Emblem = meta.Emblem;

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
      {/* En-tête compacte + barre d'onglets */}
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
          <Emblem className="h-11 w-11 shrink-0" />
          <div>
            <h1 className="text-lg font-black text-[#FFD600] sm:text-xl">{meta.title}</h1>
            <p className="text-[11px] text-zinc-400">
              {meta.subtitle} • {clubs.length} clubs • Saison {sportsData?.season || '2026-2027'}
            </p>
          </div>
          <SpeakButton
            label="Lecture"
            speakLabel={`Bouton Lecture de la page ${meta.title}`}
            text={`${meta.title}. ${meta.subtitle}. ${clubs.length} clubs disponibles : ${clubs.map((c) => c.name).join(', ')}.`}
          />
        </div>

        {/* Onglets directs : Clubs en 1er */}
        <div
          className="no-scrollbar flex w-full flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-zinc-800 bg-[#141418] p-1 lg:w-auto lg:flex-wrap"
          role="tablist"
        >
          {(
            [
              ['clubs', `Clubs (${clubs.length})`, Shield],
              ['standings', 'Classement', ListOrdered],
              ['results', 'Résultats', Trophy],
              ['upcoming', 'Matchs & Compos', Calendar],
              ['videos', 'Vidéos', PlaySquare],
              ['news', 'Annonces', Newspaper],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              data-speak={`${meta.title}, ${label}`}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
                subTab === id
                  ? 'bg-[#00A8FF] text-[#0E0E10] shadow-electric'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Zone de contenu principale (tient sur un seul écran en paysage) */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {subTab === 'clubs' && (
          <section className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#FFD600]">
                Cliquez sur une équipe pour ouvrir le club et ses fiches joueurs
              </h2>
              <span className="text-[11px] text-zinc-400">Tri alphabétique par ville</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
              {clubs.map((club) => {
                const playerCount =
                  clubSquads[club.slug]?.length ||
                  (club.proSquad.length > 0
                    ? club.proSquad.length
                    : (CLUB_PRO_SQUADS[club.slug]?.length || 0));
                return (
                  <button
                    key={club.slug}
                    type="button"
                    onClick={() => onSelectClub(club.slug)}
                    data-speak={`Ouvrir ${club.name}, ville de ${club.city}`}
                    className="twitch-card twitch-card-yellow group flex flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
                  >
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 text-base font-black text-white shadow-twitch transition group-hover:scale-110"
                      style={{
                        background: `linear-gradient(135deg, ${club.badgeColorPrimary}, ${club.badgeColorSecondary})`,
                      }}
                    >
                      {club.shortCode}
                    </span>
                    <div className="min-w-0 w-full">
                      <div className="truncate text-xs font-black text-white group-hover:text-[#FFD600]">
                        {club.city}
                      </div>
                      <div className="truncate text-[10px] text-zinc-400">{club.name}</div>
                      <div className="mt-1 text-[10px] font-bold text-[#38BDF8]">
                        {playerCount} fiches joueurs
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {subTab === 'standings' && (
          <StandingsAndLeadersPanel
            standings={sportsData?.standings || []}
            topTryScorers={sportsData?.topTryScorers || []}
            topPointScorers={sportsData?.topPointScorers || []}
            feminineLabels={meta.feminine}
            sourceName={sportsData?.sourceName || meta.sourceName}
            sourceUrl={sportsData?.sourceUrl || meta.officialUrl}
            onSelectClub={onSelectClub}
          />
        )}

        {subTab === 'results' && (
          <MatchResultsList
            matches={sportsData?.results || []}
            sourceName={sportsData?.sourceName || meta.sourceName}
            sourceUrl={sportsData?.sourceUrl || meta.officialUrl}
          />
        )}

        {subTab === 'upcoming' && (
          <UpcomingMatchesPanel
            matches={sportsData?.upcoming || []}
            defaultBroadcaster={meta.broadcaster}
            feminineLabels={meta.feminine}
            sourceName={sportsData?.sourceName || meta.sourceName}
            sourceUrl={sportsData?.sourceUrl || meta.officialUrl}
          />
        )}

        {subTab === 'videos' && (
          filteredVideos.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
              Information non disponible — aucun résumé YouTube spécifique collecté pour {meta.title}.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredVideos.map((v) => (
                <YouTubeCard key={v.videoId} video={v} />
              ))}
            </div>
          )
        )}

        {subTab === 'news' && (
          <RssFeedList
            title={`Annonces — ${meta.title}`}
            articles={filteredRss}
            maxItems={14}
          />
        )}
      </div>
    </div>
  );
};
