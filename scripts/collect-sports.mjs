import fs from 'node:fs/promises';
import path from 'node:path';
import { stripHtml, validateHttps } from './rss-engine.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const FR_MONTHS = {
  janvier: 1,
  jan: 1,
  'jan.': 1,
  fevrier: 2,
  février: 2,
  fev: 2,
  fév: 2,
  'fév.': 2,
  mars: 3,
  mar: 3,
  avril: 4,
  avr: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  juil: 7,
  aout: 8,
  août: 8,
  septembre: 9,
  sept: 9,
  sep: 9,
  octobre: 10,
  oct: 10,
  novembre: 11,
  nov: 11,
  decembre: 12,
  décembre: 12,
  dec: 12,
  déc: 12,
};

function getCurrentSeason() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const startYear = m >= 7 ? y : y - 1;
  return {
    season: `${startYear}-${startYear + 1}`,
    startYear,
    endYear: startYear + 1,
  };
}

function normClub(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function clubMatches(a, b) {
  const na = normClub(a);
  const nb = normClub(b);
  if (!na || !nb) return false;
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  const aliases = [
    ['pau', 'section paloise'],
    ['toulouse', 'stade toulousain'],
    ['montpellier', 'mhr'],
    ['bordeaux', 'ubb', 'union bordeaux begles'],
    ['lyon', 'lou'],
    ['toulon', 'rct'],
    ['bayonne', 'aviron bayonnais'],
    ['clermont', 'asm'],
    ['stade francais', 'paris'],
    ['la rochelle', 'stade rochelais'],
    ['racing 92', 'racing'],
    ['perpignan', 'usap'],
    ['vannes', 'rc vannes'],
    ['castres', 'castres olympique'],
    ['oyonnax', 'oyonnax rugby'],
    ['provence', 'aix'],
    ['valence romans', 'vrdr'],
    ['brive', 'ca brive'],
    ['aurillac', 'stade aurillacois'],
    ['soyaux angouleme', 'angouleme', 'saxv'],
    ['agen', 'su agen'],
    ['grenoble', 'fc grenoble'],
    ['biarritz', 'biarritz olympique'],
    ['montauban', 'us montauban'],
    ['colomiers', 'colomiers rugby'],
    ['dax', 'us dax'],
    ['nissa', 'nice', 'stade nicois'],
    ['narbonne', 'rc narbonnais'],
    ['nevers', 'uson nevers'],
    ['beziers', 'as beziers'],
  ];
  for (const group of aliases) {
    const inA = group.some((g) => na.includes(g));
    const inB = group.some((g) => nb.includes(g));
    if (inA && inB) return true;
  }
  return false;
}

async function fetchText(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.5',
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function frenchDateToIso(dateText, timeText, startYear, endYear) {
  const cleanDate = String(dateText || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const m = cleanDate.match(/(\d{1,2})\s+([a-z]+)/);
  if (!m) return null;
  const day = Number(m[1]);
  const monthKey = m[2].replace(/\.$/, '');
  const month = FR_MONTHS[monthKey] || FR_MONTHS[monthKey.slice(0, 4)] || FR_MONTHS[monthKey.slice(0, 3)];
  if (!month || day < 1 || day > 31) return null;

  const year = month >= 7 ? startYear : endYear;
  let hour = 15;
  let minute = 0;
  const tm = String(timeText || '').match(/(\d{1,2})\s*[h:]\s*(\d{2})/);
  if (tm) {
    hour = Number(tm[1]);
    minute = Number(tm[2]);
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+01:00`;
}

/**
 * Parse le classement officiel LNR (top14.lnr.fr/classement ou prod2.lnr.fr/classement).
 * Inclut automatiquement les retraits de points officiels (commission de discipline/DNACG).
 */
function parseLnrStandings(html) {
  if (!html) return { rows: [], roundNumber: null };

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleTxt = titleMatch ? stripHtml(titleMatch[1]) : '';
  const jMatch = titleTxt.match(/\bJ(\d{1,2})\b/i);
  const roundNumber = jMatch ? Number(jMatch[1]) : null;

  const scrollStart = html.indexOf('ranking__scroll-block');
  if (scrollStart === -1) return { rows: [], roundNumber };
  const scrollHtml = html.slice(scrollStart);

  const lineParts = scrollHtml.split('<div class="table-line table-line--ranking-full');
  const rows = [];

  for (let i = 1; i < lineParts.length; i++) {
    const chunk = lineParts[i].slice(0, 9000);
    const clubMatch =
      chunk.match(/<a[^>]*class="[^"]*club-line__name[^"]*"[^>]*>([\s\S]*?)<\/a>/i) ||
      chunk.match(/<a[^>]*href="https?:\/\/[^"]+\/club\/[^"]+"[^>]*>([\s\S]*?)<\/a>/i);
    if (!clubMatch) continue;
    const clubName = stripHtml(clubMatch[1]);
    if (!clubName) continue;

    const cellBlocks = chunk.split('<div class="table-line__cell-wrapper');
    const nums = [];
    for (let c = 2; c < Math.min(cellBlocks.length, 13); c++) {
      const inner = cellBlocks[c].replace(/^[^"]*">/, '');
      const val = stripHtml(inner);
      if (/^[+-]?\d+$/.test(val)) {
        nums.push(Number(val));
      } else if (nums.length >= 9) {
        break;
      }
    }

    if (nums.length >= 9) {
      rows.push({
        rank: rows.length + 1,
        clubName,
        played: nums[1],
        won: nums[2],
        drawn: nums[3],
        lost: nums[4],
        pointsFor: nums[6],
        pointsAgainst: nums[7],
        diff: nums[8],
        offensiveBonus: nums[5], // sera affiné en BO/BD par cross-check ItsRugby
        defensiveBonus: 0,
        _totalBonus: nums[5],
        points: nums[0],
      });
    }
  }

  return { rows, roundNumber };
}

/**
 * Parse une journée officielle LNR (/calendrier-et-resultats/2026-2027/jXX).
 */
function parseLnrRoundMatches(html, competitionId, roundLabel, defaultBroadcaster, startYear, endYear) {
  if (!html) return { results: [], upcoming: [] };
  const results = [];
  const upcoming = [];

  const calStart = html.indexOf('calendar-results__inner');
  const scope = calStart !== -1 ? html.slice(calStart) : html;
  const dateSections = scope.split('calendar-results__fixture-date');

  for (let s = 1; s < dateSections.length; s++) {
    const sec = dateSections[s];
    const closeTag = sec.indexOf('>');
    const endDiv = sec.indexOf('</div>', closeTag);
    const dateLabel = closeTag !== -1 && endDiv !== -1 ? stripHtml(sec.slice(closeTag + 1, endDiv)) : '';

    const matchBlocks = sec.split('<div class="match-calendar-line');
    for (let i = 1; i < matchBlocks.length; i++) {
      const b = matchBlocks[i].slice(0, 6000);
      const clubs = [...b.matchAll(/<a[^>]*class="[^"]*club-line__name[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) =>
        stripHtml(m[1])
      );
      if (clubs.length < 2) continue;

      const homeTeam = clubs[0];
      const awayTeam = clubs[1];
      const scoreM =
        b.match(/class="match-line__score"[^>]*>([\s\S]*?)<\/a>/i) ||
        b.match(/class="match-line__score"[^>]*>([\s\S]*?)<\/div>/i);
      const scoreTxt = scoreM ? stripHtml(scoreM[1]) : '';
      const scoreNums = scoreTxt.match(/^(\d+)\s*[-–]\s*(\d+)$/);

      const timeM = b.match(/(\d{1,2}\s*h\s*\d{2})/i);
      const timeTxt = timeM ? timeM[1] : '';

      const linkM = b.match(/href="(https?:\/\/[^"]+\/feuille-de-match\/[^"]+)"/i);
      const sourceUrl = validateHttps(linkM?.[1]) || (competitionId === 'top14' ? 'https://top14.lnr.fr/' : 'https://prod2.lnr.fr/');
      const slugifyPart = (s) => normClub(s).replace(/\s+/g, '-');
      const matchId = `lnr-${competitionId}-${slugifyPart(roundLabel)}-${slugifyPart(homeTeam)}-vs-${slugifyPart(awayTeam)}`;

      const dateIso = frenchDateToIso(dateLabel, timeTxt, startYear, endYear) || new Date().toISOString();

      const item = {
        id: matchId,
        competition: competitionId,
        round: roundLabel,
        dateIso,
        homeTeam,
        awayTeam,
        homeScore: scoreNums ? Number(scoreNums[1]) : null,
        awayScore: scoreNums ? Number(scoreNums[2]) : null,
        status: scoreNums ? 'finished' : 'upcoming',
        broadcaster: defaultBroadcaster,
        venue: null,
        sourceUrl,
        lineup: null,
      };

      if (scoreNums) results.push(item);
      else upcoming.push(item);
    }
  }

  return { results, upcoming };
}

/**
 * Parse un tableau de classement ItsRugby (Top 14, Pro D2, Élite 1, Élite 2, 6 Nations).
 * Colonnes attendues : #, Équipe, J, G, N, P, BO, BD, BP, BC, Diff, Pts (ou variantes sans BO/BD).
 */
function parseItsRugbyStandingsTable(html) {
  if (!html) return [];
  const tableMatch = html.match(/<table[^>]*class="[^"]*cls-table[^"]*"[\s\S]*?<\/table>/i);
  if (!tableMatch) return [];
  const tableHtml = tableMatch[0];

  const headers = [...tableHtml.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map((m) =>
    stripHtml(m[1]).toLowerCase()
  );
  const tbodyMatch = tableHtml.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) return [];

  const idxOf = (candidates) => headers.findIndex((h) => candidates.includes(h));
  const iRank = idxOf(['#', 'pos', 'rang']);
  const iTeam = idxOf(['équipe', 'equipe', 'club']);
  const iJ = idxOf(['j', 'm']);
  const iG = idxOf(['g', 'v']);
  const iN = idxOf(['n']);
  const iP = idxOf(['p', 'd']);
  const iBO = idxOf(['bo']);
  const iBD = idxOf(['bd']);
  const iBP = idxOf(['bp', 'pm', 'pour']);
  const iBC = idxOf(['bc', 'pe', 'contre']);
  const iDiff = idxOf(['diff', '+/-']);
  const iPts = idxOf(['pts', 'points']);

  const rows = [];
  const trs = [...tbodyMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];

  for (const tr of trs) {
    const rawTds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    if (rawTds.length < 6) continue;

    // Nettoyer l'abréviation de club éventuelle (ex: <span class="...abbr...">SP</span>)
    const teamRaw = rawTds[iTeam >= 0 ? iTeam : 1] || '';
    const teamCleanHtml = teamRaw
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
      .replace(/<span[^>]*class="[^"]*(?:abbr|short|sigle|code)[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '');
    let clubName = stripHtml(teamCleanHtml);
    // Si un sigle court tout en majuscules traîne en fin de nom (ex: "Pau SP", "Montpellier MHR"), le retirer proprement
    clubName = clubName.replace(/\s+(?:SP|ST|MHR|UBB|LOU|RCT|AB|ASM|SFP|SR|R92|USAP|RCV|CO|PR|VRDR|CAB|SA|SAXV|SUA|FCG|BO|USM|COL|USD|NR|RCN|USON|ASBH)$/, '').trim();
    if (!clubName) continue;

    const numAt = (idx, fallback = 0) => {
      if (idx < 0 || idx >= rawTds.length) return fallback;
      const t = stripHtml(rawTds[idx]).replace(/\s+/g, '');
      const n = Number(t);
      return Number.isFinite(n) ? n : fallback;
    };

    const played = numAt(iJ, 0);
    const won = numAt(iG, 0);
    const drawn = iN >= 0 ? numAt(iN, 0) : Math.max(0, played - won - numAt(iP, 0));
    const lost = numAt(iP, 0);
    const pointsFor = iBP >= 0 ? numAt(iBP, null) : null;
    const pointsAgainst = iBC >= 0 ? numAt(iBC, null) : null;
    const diff = iDiff >= 0 ? numAt(iDiff, null) : pointsFor !== null && pointsAgainst !== null ? pointsFor - pointsAgainst : null;

    rows.push({
      rank: numAt(iRank, rows.length + 1) || rows.length + 1,
      clubName,
      played,
      won,
      drawn,
      lost,
      pointsFor,
      pointsAgainst,
      diff,
      offensiveBonus: iBO >= 0 ? numAt(iBO, 0) : 0,
      defensiveBonus: iBD >= 0 ? numAt(iBD, 0) : 0,
      points: numAt(iPts, 0),
    });
  }

  return rows;
}

/**
 * Parse les résultats récents et prochains matchs présents sur une page compétition ItsRugby.
 */
function parseItsRugbyMatches(html, competitionId, defaultBroadcaster, startYear, endYear) {
  if (!html) return { results: [], upcoming: [] };
  const mainStart = html.indexOf('<main');
  const body = mainStart !== -1 ? html.slice(mainStart) : html;

  const results = [];
  const upcoming = [];
  const seen = new Set();

  const linkRegex = /<a[^>]*href="(https:\/\/itsrugby\.fr\/matchs\/(\d+)\/)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = linkRegex.exec(body)) !== null) {
    const url = m[1];
    const matchNum = m[2];
    if (seen.has(matchNum)) continue;
    const text = stripHtml(m[3]);
    if (!text || text.length < 6) continue;

    // Cas 1 : Match à venir "dim 17 Jan · 15h00 Stade Toulousain – Stade Bordelais" ou "sam 6 Fév France – Pays de Galles"
    const upMatch = text.match(
      /^(?:lun|mar|mer|jeu|ven|sam|dim)\s+(\d{1,2}\s+[A-Za-zéûÉÛ.]+)\s*(?:[·•-]\s*(\d{1,2}h\d{2}))?\s+(.+?)\s+[–-]\s+(.+)$/i
    );
    if (upMatch) {
      seen.add(matchNum);
      const dateIso = frenchDateToIso(upMatch[1], upMatch[2] || '15h00', startYear, endYear) || new Date().toISOString();
      upcoming.push({
        id: `its-${competitionId}-${matchNum}`,
        competition: competitionId,
        round: '',
        dateIso,
        homeTeam: upMatch[3].trim(),
        awayTeam: upMatch[4].trim(),
        homeScore: null,
        awayScore: null,
        status: 'upcoming',
        broadcaster: defaultBroadcaster,
        venue: null,
        sourceUrl: url,
        lineup: null,
      });
      continue;
    }

    // Cas 2 : Match terminé "Stade Bordelais Féminin - Blagnac Féminin 3 - 3" ou "USAP - Zebre 54 - 19"
    const resMatch = text.match(/^(.+?)\s+[-–]\s+(.+?)\s+(\d{1,3})\s*[-–]\s*(\d{1,3})$/);
    if (resMatch) {
      seen.add(matchNum);
      // Chercher une date éventuelle juste avant le lien
      const before = stripHtml(body.slice(Math.max(0, m.index - 220), m.index));
      const dateM = before.match(/(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?/) || before.match(/(\d{1,2}\s+[A-Za-zéûÉÛ]+)/);
      let dateIso = new Date().toISOString();
      if (dateM) {
        if (dateM[2] && /^\d+$/.test(dateM[2])) {
          const dd = String(Number(dateM[1])).padStart(2, '0');
          const mm = String(Number(dateM[2])).padStart(2, '0');
          const yy = dateM[3] ? (dateM[3].length === 2 ? `20${dateM[3]}` : dateM[3]) : Number(mm) >= 7 ? String(startYear) : String(endYear);
          dateIso = `${yy}-${mm}-${dd}T15:00:00+01:00`;
        } else {
          dateIso = frenchDateToIso(dateM[1], '15h00', startYear, endYear) || dateIso;
        }
      }
      results.push({
        id: `its-${competitionId}-${matchNum}`,
        competition: competitionId,
        round: '',
        dateIso,
        homeTeam: resMatch[1].trim(),
        awayTeam: resMatch[2].trim(),
        homeScore: Number(resMatch[3]),
        awayScore: Number(resMatch[4]),
        status: 'finished',
        broadcaster: defaultBroadcaster,
        venue: null,
        sourceUrl: url,
        lineup: null,
      });
    }
  }

  return { results: results.slice(0, 20), upcoming: upcoming.slice(0, 20) };
}

/**
 * Parse les tableaux de poules officiels EPCR (epcrugby.com/champions-cup/matches/pool-tables et challenge-cup).
 */
function parseEpcrPoolTables(html) {
  if (!html) return [];
  const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)];
  const rows = [];

  tables.forEach((tbl, poolIdx) => {
    const tbodyM = tbl[0].match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyM) return;
    const trs = [...tbodyM[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    const poolName = `Poule ${poolIdx + 1}`;

    for (const tr of trs) {
      const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripHtml(m[1]));
      // Format EPCR : [#, '', Club, PTS_mobile, P, W, D, L, PD, Tries, TB, LB, PTS]
      if (tds.length < 13) continue;
      const rank = Number(tds[0]);
      const clubName = tds[2];
      if (!clubName || !Number.isFinite(rank)) continue;

      rows.push({
        rank,
        pool: poolName,
        clubName,
        played: Number(tds[4]) || 0,
        won: Number(tds[5]) || 0,
        drawn: Number(tds[6]) || 0,
        lost: Number(tds[7]) || 0,
        pointsFor: null,
        pointsAgainst: null,
        diff: Number.isFinite(Number(tds[8])) ? Number(tds[8]) : null,
        offensiveBonus: Number(tds[10]) || 0,
        defensiveBonus: Number(tds[11]) || 0,
        points: Number(tds[12]) || 0,
      });
    }
  });

  return rows;
}

/**
 * Enrichit les lignes LNR officielles avec la décomposition BO / BD issue d'ItsRugby,
 * en conservant STRICTEMENT les totaux officiels LNR (points, diff, victoires, retraits de points).
 */
function enrichLnrBonusSplit(lnrRows, itsRows) {
  return lnrRows.map((row) => {
    const match = itsRows.find((r) => clubMatches(r.clubName, row.clubName));
    let offensiveBonus = row.offensiveBonus;
    let defensiveBonus = row.defensiveBonus;
    if (
      match &&
      (match.offensiveBonus + match.defensiveBonus === row._totalBonus ||
        (match.played === row.played && match.offensiveBonus + match.defensiveBonus === row._totalBonus))
    ) {
      offensiveBonus = match.offensiveBonus;
      defensiveBonus = match.defensiveBonus;
    }
    const { _totalBonus, ...cleanRow } = row;
    return {
      ...cleanRow,
      offensiveBonus,
      defensiveBonus,
    };
  });
}

async function collectLnrCompetition(competitionId, baseUrl, itsUrl, sourceName, defaultBroadcaster, startYear, endYear, season) {
  const [clsHtml, calHtml, itsHtml] = await Promise.all([
    fetchText(`${baseUrl}/classement`),
    fetchText(`${baseUrl}/calendrier-et-resultats`),
    fetchText(itsUrl),
  ]);

  const { rows: rawLnrStandings, roundNumber } = parseLnrStandings(clsHtml);
  const itsStandings = parseItsRugbyStandingsTable(itsHtml);

  // Source primaire = LNR officielle ; repli = ItsRugby si LNR indisponible
  const standings =
    rawLnrStandings.length > 0 ? enrichLnrBonusSplit(rawLnrStandings, itsStandings) : itsStandings;

  // Déterminer journée courante / dernière journée jouée / prochaine journée
  const calTitleM = calHtml?.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const calRoundM = calTitleM ? stripHtml(calTitleM[1]).match(/journ[ée]e\s*(\d{1,2})/i) : null;
  const upcomingRound = calRoundM ? Number(calRoundM[1]) : roundNumber ? roundNumber + 1 : null;
  const lastPlayedRound = roundNumber || (upcomingRound && upcomingRound > 1 ? upcomingRound - 1 : null);

  let results = [];
  let upcoming = [];

  if (lastPlayedRound) {
    const prevRounds = [lastPlayedRound];
    if (lastPlayedRound > 1) prevRounds.push(lastPlayedRound - 1);
    const roundHtmls = await Promise.all(
      prevRounds.map((j) => fetchText(`${baseUrl}/calendrier-et-resultats/${season}/j${j}`))
    );
    roundHtmls.forEach((rHtml, idx) => {
      const j = prevRounds[idx];
      const parsed = parseLnrRoundMatches(rHtml, competitionId, `J${j}`, defaultBroadcaster, startYear, endYear);
      results.push(...parsed.results);
      // Si la journée courante comporte aussi des matchs non joués, les inclure dans upcoming
      if (idx === 0) upcoming.push(...parsed.upcoming);
    });
  }

  if (upcomingRound && upcomingRound !== lastPlayedRound) {
    const upHtml = await fetchText(`${baseUrl}/calendrier-et-resultats/${season}/j${upcomingRound}`);
    const parsedUp = parseLnrRoundMatches(upHtml, competitionId, `J${upcomingRound}`, defaultBroadcaster, startYear, endYear);
    upcoming.push(...parsedUp.upcoming);
    if (parsedUp.results.length > 0) {
      results = [...parsedUp.results, ...results];
    }
  } else if (calHtml && upcoming.length === 0) {
    const parsedCal = parseLnrRoundMatches(
      calHtml,
      competitionId,
      upcomingRound ? `J${upcomingRound}` : 'Prochaine journée',
      defaultBroadcaster,
      startYear,
      endYear
    );
    upcoming.push(...parsedCal.upcoming);
  }

  return {
    competitionId,
    season,
    updatedAt: new Date().toISOString(),
    sourceName,
    sourceUrl: `${baseUrl}/`,
    results,
    standings,
    upcoming,
    topTryScorers: [],
    topPointScorers: [],
  };
}

export async function collectSportsData() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const nowIso = new Date().toISOString();
  const { season, startYear, endYear } = getCurrentSeason();

  // Charger l'existant pour le garde-fou anti-régression (même saison uniquement)
  let prevSports = null;
  try {
    const rawPrev = await fs.readFile(path.join(DATA_DIR, 'sports.json'), 'utf8');
    const parsedPrev = JSON.parse(rawPrev);
    if (parsedPrev && parsedPrev.season === season) prevSports = parsedPrev;
  } catch {
    prevSports = null;
  }

  const preserveIfEmpty = (freshRows, prevRows) => {
    if (Array.isArray(freshRows) && freshRows.length > 0) return freshRows;
    if (
      Array.isArray(prevRows) &&
      prevRows.length > 0 &&
      prevRows.some((r) => (r.won || 0) + (r.drawn || 0) + (r.lost || 0) > 0)
    ) {
      return prevRows;
    }
    return freshRows || [];
  };

  // 1) Top 14 & Pro D2 (LNR officielle + BO/BD ItsRugby)
  const [top14, prod2] = await Promise.all([
    collectLnrCompetition(
      'top14',
      'https://top14.lnr.fr',
      'https://itsrugby.fr/competitions/top-14/',
      'LNR Top 14 (Officiel)',
      'Canal+ / Canal+ Sport',
      startYear,
      endYear,
      season
    ),
    collectLnrCompetition(
      'prod2',
      'https://prod2.lnr.fr',
      'https://itsrugby.fr/competitions/pro-d2/',
      'LNR Pro D2 (Officiel)',
      'Canal+ Sport / Canal+ Live',
      startYear,
      endYear,
      season
    ),
  ]);

  // 2) Élite 1 & Élite 2 Féminine (ItsRugby / FFR)
  const [e1Html, e2Html] = await Promise.all([
    fetchText('https://itsrugby.fr/competitions/elite-1-feminin/'),
    fetchText('https://itsrugby.fr/competitions/elite-2-feminine/'),
  ]);
  const e1Matches = parseItsRugbyMatches(e1Html, 'elite1', 'Canal+ / France TV / FFR TV', startYear, endYear);
  const e2Matches = parseItsRugbyMatches(e2Html, 'elite2', 'FFR TV', startYear, endYear);

  const elite1 = {
    competitionId: 'elite1',
    season,
    updatedAt: nowIso,
    sourceName: 'FFR Compétitions / ItsRugby — Élite 1 Féminine',
    sourceUrl: 'https://competitions.ffr.fr/competitions/elite-1-feminine.html',
    results: e1Matches.results,
    standings: parseItsRugbyStandingsTable(e1Html),
    upcoming: e1Matches.upcoming,
    topTryScorers: [],
    topPointScorers: [],
  };

  const elite2 = {
    competitionId: 'elite2',
    season,
    updatedAt: nowIso,
    sourceName: 'FFR Compétitions / ItsRugby — Élite 2 Féminine',
    sourceUrl: 'https://competitions.ffr.fr/competitions/elite-2-feminine.html',
    results: e2Matches.results,
    standings: parseItsRugbyStandingsTable(e2Html),
    upcoming: e2Matches.upcoming,
    topTryScorers: [],
    topPointScorers: [],
  };

  // 3) Coupes d'Europe EPCR 2026-2027 (Officiel EPCR pool tables + matchs ItsRugby)
  const [epcrCcHtml, epcrChHtml, itsCcHtml, itsChHtml] = await Promise.all([
    fetchText('https://www.epcrugby.com/champions-cup/matches/pool-tables'),
    fetchText('https://www.epcrugby.com/challenge-cup/matches/pool-tables'),
    fetchText('https://itsrugby.fr/competitions/european-rugby-champions-cup/'),
    fetchText('https://itsrugby.fr/competitions/european-rugby-challenge-cup/'),
  ]);

  const ccMatches = parseItsRugbyMatches(itsCcHtml, 'champions-cup', 'beIN SPORTS / France TV', startYear, endYear);
  const chMatches = parseItsRugbyMatches(itsChHtml, 'challenge-cup', 'beIN SPORTS / France TV', startYear, endYear);

  const championsCup = {
    competitionId: 'champions-cup',
    season,
    updatedAt: nowIso,
    sourceName: 'EPCR Champions Cup (Officiel)',
    sourceUrl: 'https://www.epcrugby.com/champions-cup/matches/pool-tables',
    results: ccMatches.results,
    standings: parseEpcrPoolTables(epcrCcHtml),
    upcoming: ccMatches.upcoming,
    topTryScorers: [],
    topPointScorers: [],
  };

  const challengeCup = {
    competitionId: 'challenge-cup',
    season,
    updatedAt: nowIso,
    sourceName: 'EPCR Challenge Cup (Officiel)',
    sourceUrl: 'https://www.epcrugby.com/challenge-cup/matches/pool-tables',
    results: chMatches.results,
    standings: parseEpcrPoolTables(epcrChHtml),
    upcoming: chMatches.upcoming,
    topTryScorers: [],
    topPointScorers: [],
  };

  // 4) Équipes de France (Tournoi des 6 Nations Masculin, U20, Féminin)
  const [snMHtml, snU20Html, snFDirectHtml, compsIndexHtml] = await Promise.all([
    fetchText('https://itsrugby.fr/competitions/tournoi-des-6-nations/'),
    fetchText('https://itsrugby.fr/competitions/tournoi-des-6-nations-20-ans/'),
    fetchText('https://itsrugby.fr/competitions/tournoi-des-6-nations-fem/'),
    fetchText('https://itsrugby.fr/competitions/'),
  ]);

  // Repli dynamique si l'URL directe 6 Nations Féminin change sur ItsRugby
  let snFHtml = snFDirectHtml;
  if ((!snFHtml || !/cls-table/i.test(snFHtml)) && compsIndexHtml) {
    const fMatch = compsIndexHtml.match(
      /href="((?:https:\/\/itsrugby\.fr)?\/competitions\/[^"]*(?:6-nations|six-nations)[^"]*fem[^"]*)"/i
    );
    if (fMatch) {
      const targetUrl = fMatch[1].startsWith('http') ? fMatch[1] : `https://itsrugby.fr${fMatch[1]}`;
      snFHtml = await fetchText(targetUrl);
    }
  }

  const snMMatches = parseItsRugbyMatches(snMHtml, 'xv-masculin', 'France 2 / TF1', startYear, endYear);
  const snU20Matches = parseItsRugbyMatches(snU20Html, 'france-u20', "La Chaîne L'Équipe / FFR TV", startYear, endYear);
  const snFMatches = parseItsRugbyMatches(snFHtml, 'xv-feminin', 'France 2 / France 4', startYear, endYear);

  const filterFrance = (arr) => arr.filter((m) => /france/i.test(m.homeTeam) || /france/i.test(m.awayTeam));

  const france = {
    'xv-masculin': {
      teamId: 'xv-masculin',
      updatedAt: nowIso,
      sourceName: 'FFR / Tournoi des 6 Nations',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-masculin',
      worldRugbyRank: null,
      sixNationsStandings: preserveIfEmpty(
        parseItsRugbyStandingsTable(snMHtml),
        prevSports?.france?.['xv-masculin']?.sixNationsStandings
      ),
      results: filterFrance(snMMatches.results),
      upcoming: filterFrance(snMMatches.upcoming),
    },
    'xv-feminin': {
      teamId: 'xv-feminin',
      updatedAt: nowIso,
      sourceName: 'FFR / Tournoi des 6 Nations Féminin',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/xv-de-france-feminin',
      worldRugbyRank: null,
      sixNationsStandings: preserveIfEmpty(
        parseItsRugbyStandingsTable(snFHtml),
        prevSports?.france?.['xv-feminin']?.sixNationsStandings
      ),
      results: filterFrance(snFMatches.results),
      upcoming: filterFrance(snFMatches.upcoming),
    },
    'france-u20': {
      teamId: 'france-u20',
      updatedAt: nowIso,
      sourceName: 'FFR / Tournoi des 6 Nations U20',
      sourceUrl: 'https://www.ffr.fr/equipe-de-france/rugby-a-xv/france-moins-20-ans',
      worldRugbyRank: null,
      sixNationsStandings: preserveIfEmpty(
        parseItsRugbyStandingsTable(snU20Html),
        prevSports?.france?.['france-u20']?.sixNationsStandings
      ),
      results: filterFrance(snU20Matches.results),
      upcoming: filterFrance(snU20Matches.upcoming),
    },
  };

  top14.standings = preserveIfEmpty(top14.standings, prevSports?.competitions?.top14?.standings);
  prod2.standings = preserveIfEmpty(prod2.standings, prevSports?.competitions?.prod2?.standings);
  elite1.standings = preserveIfEmpty(elite1.standings, prevSports?.competitions?.elite1?.standings);
  elite2.standings = preserveIfEmpty(elite2.standings, prevSports?.competitions?.elite2?.standings);
  championsCup.standings = preserveIfEmpty(
    championsCup.standings,
    prevSports?.competitions?.['champions-cup']?.standings
  );
  challengeCup.standings = preserveIfEmpty(
    challengeCup.standings,
    prevSports?.competitions?.['challenge-cup']?.standings
  );

  const competitions = {
    top14,
    prod2,
    elite1,
    elite2,
    'champions-cup': championsCup,
    'challenge-cup': challengeCup,
  };

  await fs.writeFile(
    path.join(DATA_DIR, 'sports.json'),
    JSON.stringify({ updatedAt: nowIso, season, competitions, france }, null, 2),
    'utf8'
  );

  console.log(
    `[OVALIA SPORTS ${season}] Top14: ${top14.standings.length} cls / ${top14.results.length} res / ${top14.upcoming.length} up | ` +
      `ProD2: ${prod2.standings.length} cls / ${prod2.results.length} res / ${prod2.upcoming.length} up | ` +
      `E1: ${elite1.standings.length} cls / ${elite1.results.length} res | ` +
      `E2: ${elite2.standings.length} cls / ${elite2.results.length} res | ` +
      `CC: ${championsCup.standings.length} cls / ${championsCup.results.length} res | ` +
      `CH: ${challengeCup.standings.length} cls / ${challengeCup.results.length} res | ` +
      `6N: M=${france['xv-masculin'].sixNationsStandings.length}, F=${france['xv-feminin'].sixNationsStandings.length}, U20=${france['france-u20'].sixNationsStandings.length}`
  );
}

if (process.argv[1]?.endsWith('collect-sports.mjs')) {
  collectSportsData().catch((err) => {
    console.error('[OVALIA SPORTS] Erreur:', err);
    process.exitCode = 1;
  });
}
