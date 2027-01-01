import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ListOrdered,
  Newspaper,
  PlaySquare,
  Trophy,
  Users,
} from 'lucide-react';
import { FRANCE_SQUADS } from '../data/squadsCatalog';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { FranceSportsData } from '../services/dataService';
import { FranceTeamId, RssArticle, YouTubeVideoItem } from '../types/ovalia';
import { FranceRugbyCoqEmblem } from './CompetitionEmblems';
import {
  MatchResultsList,
  StandingsAndLeadersPanel,
  UpcomingMatchesPanel,
} from './MatchAndStandingsKit';
import { PlayerCard } from './PlayerCard';
import { RssFeedList } from './RssFeedList';
import { SpeakButton } from './SpeakButton';
import { YouTubeCard } from './YouTubeCard';

interface FranceTeamsViewProps {
  franceData: Partial<Record<FranceTeamId, FranceSportsData>>;
  playerHonours?: Record<string, string[]>;
  rssArticles: (RssArticle & { tags?: string[] })[];
  youtubeVideos: YouTubeVideoItem[];
  voice: VoiceAccessibilityAPI;
  onBack: () => void;
}

const TEAM_CONFIG: Record<
  FranceTeamId,
  {
    label: string;
    shortBadge: string;
    subtitle: string;
    broadcaster: string;
    feminine: boolean;
    officialUrl: string;
  }
> = {
  'xv-masculin': {
    label: 'XV de France Masculin',
    shortBadge: 'XV M',
    subtitle: 'Tournoi des 6 Nations, Tournées & Coupe du Monde',
    broadcaster: 'France 2 / TF1',
    feminine: false,
    officialUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-masculin',
  },
  'xv-feminin': {
    label: 'XV de France Féminin',
    shortBadge: 'XV F',
    subtitle: 'Tournoi des 6 Nations Féminin, WXV & Coupe du Monde',
    broadcaster: 'France 2 / France 4 / TF1',
    feminine: true,
    officialUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-feminin',
  },
  'france-u20': {
    label: 'France U20',
    shortBadge: 'U20',
    subtitle: 'Tournoi des 6 Nations U20 & Mondial U20',
    broadcaster: 'La Chaîne L’Équipe / FFR TV',
    feminine: false,
    officialUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/france-moins-20-ans',
  },
};

export const FranceTeamsView: React.FC<FranceTeamsViewProps> = ({
  franceData,
  playerHonours = {},
  rssArticles,
  youtubeVideos,
  voice,
  onBack,
}) => {
  const [teamTab, setTeamTab] = useState<FranceTeamId>('xv-masculin');
  // Ouverture directe sur les équipes et les fiches joueurs/joueuses !
  const [sportTab, setSportTab] = useState<'squad' | 'standings' | 'results' | 'upcoming' | 'videos' | 'news'>('squad');

  const meta = TEAM_CONFIG[teamTab];
  const live = franceData[teamTab];
  const squad = useMemo(() => {
    const raw = FRANCE_SQUADS[teamTab] || [];
    return raw.map((p) => {
      const key = p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
      const verified = playerHonours[key];
      return verified && verified.length > 0 ? { ...p, honours: verified } : p;
    });
  }, [teamTab, playerHonours]);

  const franceRss = useMemo(() => {
    const matched = rssArticles.filter((a) => a.tags?.includes('france'));
    return matched.length > 0 ? matched : rssArticles.slice(0, 10);
  }, [rssArticles]);

  const franceVideos = useMemo(
    () => youtubeVideos.filter((v) => v.tag === 'france').slice(0, 8),
    [youtubeVideos]
  );

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
      {/* En-tête + Sélecteur des 3 équipes de France en icônes */}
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
          <FranceRugbyCoqEmblem className="h-11 w-11 shrink-0" />
          <div>
            <h1 className="text-lg font-black text-[#FFD600] sm:text-xl">Équipes de France</h1>
            <p className="text-[11px] text-zinc-400">{meta.subtitle}</p>
          </div>
          <SpeakButton
            label="Lecture"
            speakLabel={`Bouton Lecture ${meta.label}`}
            text={`${meta.label}. ${meta.subtitle}. ${squad.length} fiches disponibles : ${squad.map((p) => p.name).join(', ')}.`}
          />
        </div>

        {/* 3 Icônes d'équipes de France */}
        <div className="flex flex-wrap gap-1.5">
          {(['xv-masculin', 'xv-feminin', 'france-u20'] as const).map((id) => {
            const cfg = TEAM_CONFIG[id];
            const active = teamTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTeamTab(id)}
                data-speak={cfg.label}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                  active
                    ? 'border-[#FFD600] bg-[#FFD600] text-[#0E0E10] shadow-yellow'
                    : 'border-zinc-700 bg-[#18181B] text-zinc-200 hover:border-[#00A8FF]'
                }`}
              >
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                    active ? 'bg-[#0E0E10] text-[#FFD600]' : 'bg-[#0055A4] text-white'
                  }`}
                >
                  {cfg.shortBadge}
                </span>
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sous-onglets rapides */}
      <div className="no-scrollbar flex w-full shrink-0 flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-zinc-800 bg-[#141418] p-1 lg:flex-wrap" role="tablist">
        {(
          [
            ['squad', `Effectif & Fiches (${squad.length})`, Users],
            ['standings', 'Classements', ListOrdered],
            ['results', 'Résultats', Trophy],
            ['upcoming', 'Matchs & Compos', Calendar],
            ['videos', 'Vidéos', PlaySquare],
            ['news', 'Annonces', Newspaper],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSportTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              sportTab === id
                ? 'bg-[#00A8FF] text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {sportTab === 'squad' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {squad.map((p) => {
              const normName = p.name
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
              return (
                <PlayerCard
                  key={p.id}
                  player={p}
                  voice={voice}
                  matchedYoutubeVideos={directMatches.length > 0 ? directMatches : franceVideos.slice(0, 4)}
                />
              );
            })}
          </div>
        )}

        {sportTab === 'standings' && (
          <StandingsAndLeadersPanel
            standings={live?.sixNationsStandings || []}
            topTryScorers={[]}
            topPointScorers={[]}
            showTop10={false}
            feminineLabels={meta.feminine}
            sourceName={live?.sourceName || meta.label}
            sourceUrl={live?.sourceUrl || meta.officialUrl}
          />
        )}

        {sportTab === 'results' && (
          <MatchResultsList
            matches={live?.results || []}
            sourceName={live?.sourceName || meta.label}
            sourceUrl={live?.sourceUrl || meta.officialUrl}
          />
        )}

        {sportTab === 'upcoming' && (
          <UpcomingMatchesPanel
            matches={live?.upcoming || []}
            defaultBroadcaster={meta.broadcaster}
            feminineLabels={meta.feminine}
            sourceName={live?.sourceName || meta.label}
            sourceUrl={live?.sourceUrl || meta.officialUrl}
          />
        )}

        {sportTab === 'videos' && (
          franceVideos.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
              Information non disponible — aucune vidéo France Rugby collectée pour le moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {franceVideos.map((v) => (
                <YouTubeCard key={v.videoId} video={v} />
              ))}
            </div>
          )
        )}

        {sportTab === 'news' && (
          <RssFeedList title="Annonces Équipes de France" articles={franceRss} maxItems={12} />
        )}
      </div>
    </div>
  );
};
