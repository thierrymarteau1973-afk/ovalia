const RATINGS_KEY = 'ovalia_app_ratings_v1';

export interface AppRatingEntry {
  userId: string;
  stars: 1 | 2 | 3 | 4 | 5;
  updatedAt: string;
}

export interface AppRatingSummary {
  totalVotes: number;
  average: number | null;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

function loadRatingsMap(): Record<string, AppRatingEntry> {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AppRatingEntry>) : {};
  } catch {
    return {};
  }
}

export function getUserAppRating(userId: string | null): number | null {
  if (!userId) return null;
  const entry = loadRatingsMap()[userId];
  return entry ? entry.stars : null;
}

export function saveUserAppRating(userId: string, stars: 1 | 2 | 3 | 4 | 5): AppRatingSummary {
  const map = loadRatingsMap();
  map[userId] = {
    userId,
    stars,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(RATINGS_KEY, JSON.stringify(map));
  window.dispatchEvent(new CustomEvent('ovalia:realtime', { detail: { type: 'ratings_updated' } }));
  return computeAppRatingSummary();
}

export function computeAppRatingSummary(): AppRatingSummary {
  const entries = Object.values(loadRatingsMap());
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  for (const e of entries) {
    if (e.stars >= 1 && e.stars <= 5) {
      distribution[e.stars]++;
      sum += e.stars;
    }
  }

  return {
    totalVotes: entries.length,
    average: entries.length > 0 ? Math.round((sum / entries.length) * 10) / 10 : null,
    distribution,
  };
}
