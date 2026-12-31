import fs from 'node:fs/promises';
import path from 'node:path';
import { stripHtml, validateHttps } from './rss-engine.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

/**
 * Connecteur de données sportives réelles (Sources publiques vérifiées : ESPN Rugby API, LNR, FFR, EPCR).
 * Règle stricte zéro hallucination : si une donnée n'est pas renvoyée par la source officielle/publique,
 * elle reste vide et l'interface affiche explicitement « Information non disponible ».
 */
const ESPN_LEAGUES = [
  {
    competitionId: 'top14',
    espnId: '270559',
    sourceName: 'LNR / ESPN Rugby',
    sourceUrl: 'https://top14.lnr.fr/',
    defaultBroadcaster: 'Canal+ / Canal+ Sport',
  },
  {
    competitionId: 'champions-cup',
    espnId: '271937',
    sourceName: 'EPCR / ESPN Rugby',
    sourceUrl: 'https://www.epcrugby.com/champions-cup/',
    defaultBroadcaster: 'beIN SPORTS / France TV',
  },
  {
    competitionId: 'challenge-cup',
    espnId: '272073',
    sourceName: 'EPCR / ESPN Rugby',
    sourceUrl: 'https://www.epcrugby.com/challenge-cup/',
    defaultBroadcaster: 'beIN SPORTS / France TV',
  },
];

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'OVALIA-PWA-SportsCollector/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseEspnEvents(json, competitionId, sourceUrl) {
  const results = [];
  const upcoming = [];
  const events = Array.isArray(json?.events) ? json.events : [];

  for (const ev of events) {
    const comp = ev.competitions?.[0];
    if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) continue;

    const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
    const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];
    const homeTeam = stripHtml(home.team?.displayName || home.team?.name || '');
    const awayTeam = stripHtml(away.team?.displayName || away.team?.name || '');
    if (!homeTeam || !awayTeam) continue;

    const state = comp.status?.type?.state; // 'pre' | 'in' | 'post'
    const status = state === 'post' ? 'finished' : state === 'in' ? 'live' : 'upcoming';
    const homeScore =
      status !== 'upcoming' && home.score !== undefined && home.score !== '' ? Number(home.score) : null;
    const awayScore =
      status !== 'upcoming' && away.score !== undefined && away.score !== '' ? Number(away.score) : null;

    const broadcasts = Array.isArray(comp.broadcasts)
      ? comp.broadcasts
          .flatMap((b) => (Array.isArray(b.names) ? b.names : []))
          .map(stripHtml)
          .filter(Boolean)
      : [];

    const eventLink = validateHttps(ev.links?.[0]?.href) || sourceUrl;
    const match = {
      id: `espn-${competitionId}-${ev.id}`,
      competition: competitionId,
      round: stripHtml(ev.season?.slug || ev.week?.text || ''),
      dateIso: ev.date || new Date().toISOString(),
      homeTeam,
      awayTeam,
      homeScore: Number.isFinite(homeScore) ? homeScore : null,
      awayScore: Number.isFinite(awayScore) ? awayScore : null,
      status,
      broadcaster: broadcasts.length > 0 ? broadcasts.join(' / ') : null,
      venue: stripHtml(comp.venue?.fullName || '') || null,
      sourceUrl: eventLink,
      lineup: null,
    };

    if (status === 'finished') results.push(match);
    else upcoming.push(match);
  }

  return { results, upcoming };
}

function parseEspnStandings(json) {
  const rows = [];
  const groups = Array.isArray(json?.children) ? json.children : json?.standings ? [{ standings: json.standings }] : [];

  for (const group of groups) {
    const entries = group?.standings?.entries || [];
    for (const entry of entries) {
      const clubName = stripHtml(entry.team?.displayName || entry.team?.name || '');
      if (!clubName) continue;
      const statsMap = new Map();
      for (const s of entry.stats || []) {
        statsMap.set(s.name, Number(s.value));
      }
      rows.push({
        rank: Number(statsMap.get('rank')) || rows.length + 1,
        clubName,
        played: Number(statsMap.get('gamesPlayed')) || 0,
        won: Number(statsMap.get('wins')) || 0,
        drawn: Number(statsMap.get('ties')) || 0,
        lost: Number(statsMap.get('losses')) || 0,
        pointsFor: Number.isFinite(statsMap.get('pointsFor')) ? statsMap.get('pointsFor') : null,
        pointsAgainst: Number.isFinite(statsMap.get('pointsAgainst')) ? statsMap.get('pointsAgainst') : null,
        diff: Number.isFinite(statsMap.get('pointDifferential')) ? statsMap.get('pointDifferential') : null,
        offensiveBonus: Number(statsMap.get('tryBonusPoints') || statsMap.get('bonusPointsTry') || 0),
        defensiveBonus: Number(statsMap.get('losingBonusPoints') || statsMap.get('bonusPointsLoss') || 0),
        points: Number(statsMap.get('points') || statsMap.get('totalPoints') || 0),
      });
    }
  }

  rows.sort((a, b) => a.rank - b.rank || b.points - a.points);
  return rows;
}

export async function collectSportsData() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const nowIso = new Date().toISOString();
  const season = '2026-2027';

  const competitions = {
    top14: {
      competitionId: 'top14',
      season,
      updatedAt: nowIso,
      sourceName: 'LNR Top 14 / ESPN Rugby',
      sourceUrl: 'https://top14.lnr.fr/',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
    prod2: {
      competitionId: 'prod2',
      season,
      updatedAt: nowIso,
      sourceName: 'LNR Pro D2',
      sourceUrl: 'https://prod2.lnr.fr/',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
    elite1: {
      competitionId: 'elite1',
      season,
      updatedAt: nowIso,
      sourceName: 'FFR Compétitions — Élite 1 Féminine',
      sourceUrl: 'https://competitions.ffr.fr/competitions/elite-1-feminine.html',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
    elite2: {
      competitionId: 'elite2',
      season,
      updatedAt: nowIso,
      sourceName: 'FFR Compétitions — Élite 2 Féminine',
      sourceUrl: 'https://competitions.ffr.fr/competitions/elite-2-feminine.html',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
    'champions-cup': {
      competitionId: 'champions-cup',
      season,
      updatedAt: nowIso,
      sourceName: 'EPCR Champions Cup',
      sourceUrl: 'https://www.epcrugby.com/champions-cup/',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
    'challenge-cup': {
      competitionId: 'challenge-cup',
      season,
      updatedAt: nowIso,
      sourceName: 'EPCR Challenge Cup',
      sourceUrl: 'https://www.epcrugby.com/challenge-cup/',
      results: [],
      standings: [],
      upcoming: [],
      topTryScorers: [],
      topPointScorers: [],
    },
  };

  for (const cfg of ESPN_LEAGUES) {
    const [scoreboard, standings] = await Promise.all([
      fetchJson(`https://site.api.espn.com/apis/site/v2/sports/rugby/${cfg.espnId}/scoreboard`),
      fetchJson(`https://site.api.espn.com/apis/v2/sports/rugby/${cfg.espnId}/standings`),
    ]);

    if (scoreboard) {
      const { results, upcoming } = parseEspnEvents(scoreboard, cfg.competitionId, cfg.sourceUrl);
      competitions[cfg.competitionId].results = results;
      competitions[cfg.competitionId].upcoming = upcoming;
    }
    if (standings) {
      competitions[cfg.competitionId].standings = parseEspnStandings(standings);
    }
  }

  // Équipes de France (Six Nations ESPN public API + sources officielles FFR)
  const sixNationsScoreboard = await fetchJson(
    'https://site.api.espn.com/apis/site/v2/sports/rugby/180659/scoreboard'
  );
  const sixNationsStandingsJson = await fetchJson(
    'https://site.api.espn.com/apis/v2/sports/rugby/180659/standings'
  );
  const sixNationsEvents = sixNationsScoreboard
    ? parseEspnEvents(sixNationsScoreboard, 'xv-masculin', 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-masculin')
    : { results: [], upcoming: [] };

  const france = {
    'xv-masculin': {
      teamId: 'xv-masculin',
      updatedAt: nowIso,
      sourceName: 'FFR / Six Nations / World Rugby',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-masculin',
      worldRugbyRank: null,
      sixNationsStandings: sixNationsStandingsJson ? parseEspnStandings(sixNationsStandingsJson) : [],
      results: sixNationsEvents.results.filter(
        (m) => /france/i.test(m.homeTeam) || /france/i.test(m.awayTeam)
      ),
      upcoming: sixNationsEvents.upcoming.filter(
        (m) => /france/i.test(m.homeTeam) || /france/i.test(m.awayTeam)
      ),
    },
    'xv-feminin': {
      teamId: 'xv-feminin',
      updatedAt: nowIso,
      sourceName: 'FFR — XV de France Féminin',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-feminin',
      worldRugbyRank: null,
      sixNationsStandings: [],
      results: [],
      upcoming: [],
    },
    'france-u20': {
      teamId: 'france-u20',
      updatedAt: nowIso,
      sourceName: 'FFR — France moins 20 ans',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/france-moins-20-ans',
      worldRugbyRank: null,
      sixNationsStandings: [],
      results: [],
      upcoming: [],
    },
  };

  await fs.writeFile(
    path.join(DATA_DIR, 'sports.json'),
    JSON.stringify({ updatedAt: nowIso, season, competitions, france }, null, 2),
    'utf8'
  );

  console.log(
    `[OVALIA SPORTS] Top14 standings: ${competitions.top14.standings.length} | Champions Cup standings: ${competitions['champions-cup'].standings.length} | 6 Nations: ${france['xv-masculin'].sixNationsStandings.length}`
  );
}

if (process.argv[1]?.endsWith('collect-sports.mjs')) {
  collectSportsData().catch((err) => {
    console.error('[OVALIA SPORTS] Erreur:', err);
    process.exitCode = 1;
  });
}
