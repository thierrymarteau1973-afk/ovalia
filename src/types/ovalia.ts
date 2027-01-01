export type CompetitionId =
  | 'top14'
  | 'prod2'
  | 'elite1'
  | 'elite2'
  | 'champions-cup'
  | 'challenge-cup';

export type FranceTeamId = 'xv-masculin' | 'xv-feminin' | 'france-u20';

export type GenderCategory = 'masculin' | 'feminin';

export interface RssArticle {
  id: string;
  title: string;
  summary?: string;
  source: string;
  url: string;
  publishedAt: string;
  category: string;
  clubSlug?: string;
  competition?: CompetitionId | 'france' | 'transferts' | 'breaking' | 'general';
}

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  watchUrl: string;
  category: string;
  tag?: string;
}

export interface PodcastAudioItem {
  id: string;
  title: string;
  showName: string;
  description?: string;
  publishedAt: string;
  audioUrl?: string;
  episodeUrl: string;
  imageUrl?: string;
  duration?: string;
}

export interface RugbyQuoteItem {
  id: string;
  quote: string;
  author: string;
  context: string;
  scope: 'pro' | 'amateur';
  sourceLabel: string;
  sourceUrl: string;
  youtubeVideoId?: string;
  youtubeTitle?: string;
}

export interface RugbyBookItem {
  id: string;
  title: string;
  author: string;
  publisher: string;
  publishedDate: string;
  summary: string;
  coverUrl?: string;
  infoUrl: string;
  sourceLabel: string;
  category?: string;
}

export interface MatchLineup {
  homeStarters: string[];
  homeFinishers: string[];
  awayStarters: string[];
  awayFinishers: string[];
  sourceUrl?: string;
}

export interface MatchItem {
  id: string;
  competition: CompetitionId | FranceTeamId;
  round?: string;
  dateIso: string;
  homeTeam: string;
  awayTeam: string;
  homeScore?: number | null;
  awayScore?: number | null;
  status: 'finished' | 'upcoming' | 'live';
  broadcaster?: string | null;
  venue?: string | null;
  sourceUrl?: string;
  lineup?: MatchLineup | null;
}

export interface StandingRow {
  rank: number;
  pool?: string;
  clubName: string;
  clubSlug?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  pointsFor?: number | null;
  pointsAgainst?: number | null;
  diff?: number | null;
  offensiveBonus: number;
  defensiveBonus: number;
  points: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  clubName: string;
  value: number;
}

export interface PlayerRecord {
  id: string;
  name: string;
  photoUrl?: string | null;
  clubName: string;
  position: string;
  heightCm?: number | null;
  weightKg?: number | null;
  birthDate?: string | null;
  age?: number | null;
  caps?: number | null;
  clubTries?: number | null;
  internationalTries?: number | null;
  points?: number | null;
  honours?: string[];
  youtubeVideos?: YouTubeVideoItem[];
  sourceUrl?: string;
}

export interface ClubTitleYear {
  year: string;
  competition: string;
  note?: string;
}

export interface ClubInfirmaryItem {
  playerName: string;
  type: 'blessure' | 'suspension';
  detail: string;
  returnEstimate?: string;
  sourceLabel: string;
  sourceUrl: string;
  date?: string;
}

export interface ClubRecord {
  slug: string;
  name: string;
  city: string;
  postalCode?: string;
  division: CompetitionId | 'federale-2' | 'nationale' | 'autre';
  divisionLabel: string;
  gender: GenderCategory;
  officialSiteUrl?: string | null;
  shopUrl?: string | null;
  youtubeChannelId?: string | null;
  youtubeChannelUrl?: string | null;
  rssUrls?: string[];
  localPressRssUrls?: string[];
  badgeColorPrimary: string;
  badgeColorSecondary: string;
  shortCode: string;
  frenchChampionshipTitles: ClubTitleYear[];
  europeanCupTitles: ClubTitleYear[];
  participatesInEurope: boolean;
  proSquad: PlayerRecord[];
  espoirSquad: PlayerRecord[];
  infirmaryAndDiscipline: ClubInfirmaryItem[];
}

export interface PushTargetConfig {
  kickoff: boolean;
  finalScore: boolean;
  lineups: boolean;
  transfers: boolean;
}

export interface UserNotificationPrefs {
  globalEnabled: boolean;
  franceTeams: PushTargetConfig;
  clubs: Record<string, PushTargetConfig>;
}

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
  passwordHash: string;
  secretQuestion: string;
  secretAnswerHash: string;
  emailVerified: boolean;
  pendingVerificationCodeHash?: string | null;
  favoriteClubIds: string[];
  notificationPrefs: UserNotificationPrefs;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface FeedHealthEntry {
  feedId: string;
  name: string;
  url: string;
  status: 'ok' | 'retrying' | 'paused_until_tomorrow';
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  retryCountToday: number;
  nextRetryAt: string | null;
  lastError: string | null;
}

export type AppView =
  | { type: 'home' }
  | { type: 'competition'; competitionId: CompetitionId }
  | { type: 'europe' }
  | { type: 'france' }
  | { type: 'club'; clubSlug: string; fromFavorites?: boolean }
  | { type: 'vestiaire' }
  | { type: 'community' };
