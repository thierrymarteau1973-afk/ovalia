import { BreakingNewsItem } from '../components/BreakingNewsTicker';
import {
  CompetitionId,
  FeedHealthEntry,
  FranceTeamId,
  LeaderboardEntry,
  MatchItem,
  PlayerRecord,
  PodcastAudioItem,
  RssArticle,
  RugbyBookItem,
  StandingRow,
  YouTubeVideoItem,
} from '../types/ovalia';

export interface CompetitionSportsData {
  competitionId: CompetitionId;
  season: string;
  updatedAt: string | null;
  sourceName: string;
  sourceUrl: string;
  results: MatchItem[];
  standings: StandingRow[];
  upcoming: MatchItem[];
  topTryScorers: LeaderboardEntry[];
  topPointScorers: LeaderboardEntry[];
}

export interface FranceSportsData {
  teamId: FranceTeamId;
  updatedAt: string | null;
  sourceName: string;
  sourceUrl: string;
  worldRugbyRank: string | null;
  sixNationsStandings: StandingRow[];
  results: MatchItem[];
  upcoming: MatchItem[];
}

export interface RugbyHistoryBundle {
  generatedAt: string | null;
  model: string;
  pages: {
    pageNumber: number;
    title: string;
    paragraphs: string[];
  }[];
}

export interface OvaliaLiveBundle {
  breaking: { updatedAt: string | null; items: BreakingNewsItem[] };
  rss: { updatedAt: string | null; articles: (RssArticle & { tags?: string[] })[] };
  youtube: { updatedAt: string | null; videos: YouTubeVideoItem[] };
  podcasts: { updatedAt: string | null; audio: PodcastAudioItem[] };
  books: { updatedAt: string | null; books: RugbyBookItem[] };
  history: RugbyHistoryBundle;
  sports: {
    updatedAt: string | null;
    season: string;
    competitions: Partial<Record<CompetitionId, CompetitionSportsData>>;
    france: Partial<Record<FranceTeamId, FranceSportsData>>;
  };
  clubSquads: Record<string, PlayerRecord[]>;
  playerHonours: Record<string, string[]>;
  health: Record<string, FeedHealthEntry>;
}

async function fetchJsonSafe<T>(relativePath: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${relativePath}?t=${Math.floor(Date.now() / 60_000)}`, {
      cache: 'no-cache',
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export async function loadOvaliaLiveBundle(): Promise<OvaliaLiveBundle> {
  const [breaking, rss, youtube, podcasts, books, history, sports, squadsJson, honoursJson, health] = await Promise.all([
    fetchJsonSafe<{ updatedAt: string | null; items: BreakingNewsItem[] }>('./data/breaking.json', {
      updatedAt: null,
      items: [],
    }),
    fetchJsonSafe<{ updatedAt: string | null; articles: (RssArticle & { tags?: string[] })[] }>(
      './data/rss-feeds.json',
      { updatedAt: null, articles: [] }
    ),
    fetchJsonSafe<{ updatedAt: string | null; videos: YouTubeVideoItem[] }>('./data/youtube.json', {
      updatedAt: null,
      videos: [],
    }),
    fetchJsonSafe<{ updatedAt: string | null; audio: PodcastAudioItem[] }>('./data/podcasts.json', {
      updatedAt: null,
      audio: [],
    }),
    fetchJsonSafe<{ updatedAt: string | null; books: RugbyBookItem[] }>('./data/books.json', {
      updatedAt: null,
      books: [],
    }),
    fetchJsonSafe<RugbyHistoryBundle>('./data/histoire-rugby.json', {
      generatedAt: null,
      model: 'Ollama llama3:latest',
      pages: [],
    }),
    fetchJsonSafe<OvaliaLiveBundle['sports']>('./data/sports.json', {
      updatedAt: null,
      season: '2026-2027',
      competitions: {},
      france: {},
    }),
    fetchJsonSafe<{ clubs?: Record<string, PlayerRecord[]> }>('./data/club-squads.json', {
      clubs: {},
    }),
    fetchJsonSafe<{ honours?: Record<string, string[]> }>('./data/player-honours.json', {
      honours: {},
    }),
    fetchJsonSafe<Record<string, FeedHealthEntry>>('./data/feed-health.json', {}),
  ]);

  return {
    breaking,
    rss,
    youtube,
    podcasts,
    books,
    history,
    sports,
    clubSquads: squadsJson.clubs || {},
    playerHonours: honoursJson.honours || {},
    health,
  };
}

export async function loadBreakingOnly(): Promise<{ updatedAt: string | null; items: BreakingNewsItem[] }> {
  return fetchJsonSafe('./data/breaking.json', { updatedAt: null, items: [] });
}
