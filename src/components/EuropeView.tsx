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
import { CLUBS_CATALOG } from '../data/clubsCatalog';
import { CLUB_PRO_SQUADS } from '../data/squadsCatalog';
import { CompetitionSportsData } from '../services/dataService';
import { PlayerRecord, RssArticle, YouTubeVideoItem } from '../types/ovalia';
import { EuropeCupEmblem } from './CompetitionEmblems';
import {
  MatchResultsList,
  StandingsAndLeadersPanel,
  UpcomingMatchesPanel,
} from './MatchAndStandingsKit';
import { RssFeedList } from './RssFeedList';
import { SpeakButton } from './SpeakButton';
import { YouTubeCard } from './YouTubeCard';

interface EuropeViewProps {
  championsCup?: CompetitionSportsData;
  challengeCup?: CompetitionSportsData;
  clubSquads?: Record<string, PlayerRecord[]>;
  rssArticles: (RssArticle & { tags?: string[] })[];
  youtubeVideos: YouTubeVideoItem[];
  onBack: () => void;
  onSelectClub: (clubSlug: string) => void;
}

type EuropeSubTab = 'clubs' | 'standings' | 'results' | 'upcoming' | 'videos' | 'news';

export const EuropeView: React.FC<EuropeViewProps> = ({
  championsCup,
  challengeCup,
  clubSquads = {},
  rssArticles,
  youtubeVideos,
  onBack,
  onSelectClub,
}) => {
  const [cup, setCup] = useState<'champions-cup' | 'challenge-cup'>('champions-cup');
  const [subTab, setSubTab] = useState<EuropeSubTab>('clubs');

  const activeData = cup === 'champions-cup' ? championsCup : challengeCup;
  const cupTitle = cup === 'champions-cup' ? 'Investec Champions Cup' : 'EPCR Challenge Cup';
  const officialUrl =
    cup === 'champions-cup'
      ? 'https://www.epcrugby.com/champions-cup/'
      : 'https://www.epcrugby.com/challenge-cup/';

  const europeanClubs = useMemo(
    () =>
      CLUBS_CATALOG.filter((c) => c.participatesInEurope).sort((a, b) =>
        a.city.localeCompare(b.city, 'fr')
      ),
    []
  );

  const europeRss = useMemo(() => {
    const matched = rssArticles.filter((a) => a.tags?.includes('europe'));
    return matched.length > 0 ? matched : rssArticles.slice(0, 8);
  }, [rssArticles]);

  const europeVideos = useMemo(
    () => youtubeVideos.filter((v) => v.tag === 'europe').slice(0, 8),
    [youtubeVideos]
  );

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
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
          <EuropeCupEmblem className="h-11 w-11 shrink-0" />
          <div>
            <h1 className="text-lg font-black text-[#FFD600] sm:text-xl">Coupes d’Europe (EPCR)</h1>
            <p className="text-[11px] text-zinc-400">{cupTitle}</p>
          </div>
          <SpeakButton
            label="Lecture"
            speakLabel="Bouton Lecture Coupes d'Europe"
            text={`Coupes d'Europe EPCR, ${cupTitle}. ${europeanClubs.length} clubs français engagés : ${europeanClubs.map((c) => c.name).join(', ')}.`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-800 bg-[#141418] p-1">
            <button
              type="button"
              onClick={() => setCup('champions-cup')}
              data-speak="Champions Cup"
              className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                cup === 'champions-cup'
                  ? 'bg-[#FFD600] text-[#0E0E10]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Champions Cup
            </button>
            <button
              type="button"
              onClick={() => setCup('challenge-cup')}
              data-speak="Challenge Cup"
              className={`rounded-lg px-3 py-1 text-xs font-black transition ${
                cup === 'challenge-cup'
                  ? 'bg-[#00A8FF] text-[#0E0E10]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Challenge Cup
            </button>
          </div>

          <div className="no-scrollbar flex w-full flex-nowrap gap-1 overflow-x-auto rounded-xl border border-zinc-800 bg-[#141418] p-1 lg:w-auto lg:flex-wrap" role="tablist">
            {(
              [
                ['clubs', `Équipes (${europeanClubs.length})`, Shield],
                ['standings', 'Classements', ListOrdered],
                ['results', 'Résultats', Trophy],
                ['upcoming', 'Matchs', Calendar],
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
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-black transition lg:py-1 ${
                  subTab === id
                    ? 'bg-[#00A8FF] text-[#0E0E10]'
                    : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-0.5">
        {subTab === 'clubs' && (
          <section className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#FFD600]">
                Clubs français engagés en Coupes d’Europe — cliquez pour voir le club &amp; les joueurs
              </h2>
              <span className="text-[11px] text-zinc-400">{europeanClubs.length} clubs</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
              {europeanClubs.map((club) => {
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
                    data-speak={`Ouvrir ${club.name}`}
                    className="twitch-card twitch-card-yellow group flex flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center"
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
            standings={activeData?.standings || []}
            topTryScorers={[]}
            topPointScorers={[]}
            showTop10={false}
            sourceName={activeData?.sourceName || cupTitle}
            sourceUrl={activeData?.sourceUrl || officialUrl}
            onSelectClub={onSelectClub}
          />
        )}

        {subTab === 'results' && (
          <MatchResultsList
            matches={activeData?.results || []}
            sourceName={activeData?.sourceName || cupTitle}
            sourceUrl={activeData?.sourceUrl || officialUrl}
          />
        )}

        {subTab === 'upcoming' && (
          <UpcomingMatchesPanel
            matches={activeData?.upcoming || []}
            defaultBroadcaster="beIN SPORTS / France TV"
            sourceName={activeData?.sourceName || cupTitle}
            sourceUrl={activeData?.sourceUrl || officialUrl}
          />
        )}

        {subTab === 'videos' && (
          europeVideos.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
              Information non disponible — aucune vidéo EPCR collectée pour le moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {europeVideos.map((v) => (
                <YouTubeCard key={v.videoId} video={v} />
              ))}
            </div>
          )
        )}

        {subTab === 'news' && (
          <RssFeedList title="Annonces Coupes d’Europe" articles={europeRss} maxItems={12} />
        )}
      </div>
    </div>
  );
};
