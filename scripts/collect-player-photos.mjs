import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { downloadAllPlayerPhotosLocally } from './download-player-photos.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SQUADS_TS_FILE = path.join(ROOT_DIR, 'src', 'data', 'squadsCatalog.ts');
const CLUBS_TS_FILE = path.join(ROOT_DIR, 'src', 'data', 'clubsCatalog.ts');
const CLUB_SQUADS_JSON = path.join(ROOT_DIR, 'public', 'data', 'club-squads.json');
const PHOTOS_JSON = path.join(ROOT_DIR, 'public', 'data', 'player-photos.json');

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.5',
};

const WIKI_HEADERS = {
  'User-Agent': 'OvaliaRugbyPWA/1.0 (https://github.com/ovalia-pwa; rugby-open-data@ovalia.local)',
  Accept: 'application/json',
};

const RUGBY_RE =
  /rugby|top\s*14|pro\s*d2|xv\s*de\s*france|stade|rochelais|bordeaux|toulon|clermont|bayonn|paloise|castres|perpignan|montois|vannes|biarritz|brive|grenoble|agen|dax|blagnac|romagnat|élite\s*1|élite\s*2|ffr|lnr|joueur|joueuse|sportif|sportive|international|union/i;

const BAD_IMAGE_RE =
  /(?:default|placeholder|silhouette|no[-_]?photo|no[-_]?img|avatar|blank|missing|unknown|empty|logo|icon|badge|blason|sponsor|partenaire|partner|banner|banniere|header|footer|flag|drapeau|favicon|sprite|pixel|1x1|arrow|chevron|button|btn|bg[-_]|background|map|card[-_]bg|social|facebook|twitter|instagram|youtube|tiktok|\.svg(?:\?|$)|\.gif(?:\?|$)|data:image)/i;

const POSITION_RE =
  /pilier|talonneur|talonneuse|deuxi[èe]me|troisi[èe]me|flanker|demi|ouverture|m[êe]l[ée]e|centre|ailier|aili[èe]re|arri[èe]re|3\/4|avants|joueur|joueuse|polyvalent|buteur|capitaine/i;

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-'’]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function originalLookupKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sortedTokensKey(name) {
  return normalizeKey(name).split(' ').filter(Boolean).sort().join(' ');
}

function decodeHtmlAttr(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();
}

function isGoodHttpsImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return false;
  if (BAD_IMAGE_RE.test(trimmed)) return false;
  return true;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, timeoutMs = 11000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: BROWSER_HEADERS,
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (ct && !/html|xml|text|json/i.test(ct)) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, timeoutMs = 15000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: WIKI_HEADERS });
      if (res.status === 429) {
        await sleep(1500);
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(400);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/**
 * Charge la liste exhaustive des joueurs cibles depuis club-squads.json ET squadsCatalog.ts (corrigé + FRANCE_SQUADS).
 */
async function loadTargetPlayers() {
  const playerMap = new Map(); // lookupKey -> { key, norm, sorted, name, clubs: Set<string> }

  const registerPlayer = (name, clubSlug = '') => {
    const clean = String(name || '').trim();
    if (!clean || clean.length < 4 || !clean.includes(' ')) return;
    if (/groupe\s+senior|école\s+de\s+rugby|champion\s+de|coupe\s+d|grand\s+chelem|vainqueur|finaliste|meilleur|recrue|capitaine|révélation/i.test(clean)) {
      return;
    }
    const key = originalLookupKey(clean);
    if (!playerMap.has(key)) {
      playerMap.set(key, {
        key,
        norm: normalizeKey(clean),
        sorted: sortedTokensKey(clean),
        name: clean,
        clubs: new Set(),
      });
    }
    if (clubSlug) playerMap.get(key).clubs.add(clubSlug);
  };

  // 1) public/data/club-squads.json
  try {
    const sq = JSON.parse(await fs.readFile(CLUB_SQUADS_JSON, 'utf8'));
    for (const [slug, players] of Object.entries(sq.clubs || {})) {
      if (!Array.isArray(players)) continue;
      for (const p of players) {
        registerPlayer(p.name, slug);
      }
    }
  } catch {
    // ignore
  }

  // 2) src/data/squadsCatalog.ts (regex stricte sur les entrées joueurs ['Nom', 'Poste', ...])
  try {
    const src = await fs.readFile(SQUADS_TS_FILE, 'utf8');
    let currentClubSlug = '';
    for (const line of src.split(/\r?\n/)) {
      const slugLine = line.match(/^\s*'([a-z0-9-]+)':\s*buildPlayers\(/);
      if (slugLine) {
        currentClubSlug = slugLine[1];
        continue;
      }
      if (/^\s*['"]xv-masculin['"]|['"]xv-feminin['"]|['"]france-u20['"]/.test(line)) {
        currentClubSlug = '';
      }
      const playerLine = line.match(/^\s*\[\s*'([^']+)'\s*,\s*'([^']+)'/);
      if (playerLine && POSITION_RE.test(playerLine[2])) {
        registerPlayer(playerLine[1], currentClubSlug);
      }
    }
  } catch {
    // ignore
  }

  return Array.from(playerMap.values());
}

/**
 * Charge les URLs officielles de clubs depuis src/data/clubsCatalog.ts.
 */
async function loadClubsCatalogSites() {
  const txt = await fs.readFile(CLUBS_TS_FILE, 'utf8');
  const clubs = [];
  const blockRe = /slug:\s*'([^']+)'[\s\S]*?name:\s*'([^']+)'[\s\S]*?division:\s*'([^']+)'[\s\S]*?gender:\s*'([^']+)'[\s\S]*?officialSiteUrl:\s*(?:'([^']+)'|null)/g;
  let m;
  while ((m = blockRe.exec(txt)) !== null) {
    clubs.push({
      slug: m[1],
      name: m[2],
      division: m[3],
      gender: m[4],
      officialSiteUrl: m[5] || null,
    });
  }
  return clubs;
}

/**
 * Extrait (nom, URL) depuis une page LNR officielle /club/<slug>/effectif-staff.
 */
function parseLnrSquadPhotos(html) {
  const found = [];
  if (!html) return found;

  // Format LNR : <img alt="Hugo PARROU" src="https://cdn.lnr.fr/joueur/..." class="player-block__player-img" />
  const imgRe = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/player-block__player-img|cdn\.lnr\.fr\/joueur\//i.test(tag)) continue;

    const srcM =
      tag.match(/\bsrc=["']([^"']+)["']/i) ||
      tag.match(/\bdata-src=["']([^"']+)["']/i);
    const altM = tag.match(/\balt=["']([^"']+)["']/i);
    if (!srcM || !altM) continue;

    const url = decodeHtmlAttr(srcM[1]);
    const name = decodeHtmlAttr(altM[1]);
    if (!name || name.length < 4 || !name.includes(' ')) continue;
    if (!isGoodHttpsImageUrl(url)) continue;

    found.push({ name, url });
  }

  return found;
}

/**
 * Source 1 : LNR officielle (Top 14 + Pro D2).
 */
async function collectFromLnr(missingTargets) {
  const hits = new Map(); // lookupKey -> url
  if (missingTargets.length === 0) return hits;

  const byNorm = new Map();
  const bySorted = new Map();
  for (const t of missingTargets) {
    byNorm.set(t.norm, t);
    if (!bySorted.has(t.sorted)) bySorted.set(t.sorted, []);
    bySorted.get(t.sorted).push(t);
  }

  const bases = ['https://top14.lnr.fr', 'https://prod2.lnr.fr'];
  const clubEffUrls = new Set();

  for (const base of bases) {
    const clubsHtml = await fetchText(`${base}/clubs`, 15000);
    if (!clubsHtml) continue;
    const re = new RegExp(`href="(${base.replace(/\./g, '\\.')}/club/[a-z0-9-]+)"`, 'gi');
    let m;
    while ((m = re.exec(clubsHtml)) !== null) {
      clubEffUrls.add(`${m[1].replace(/\/$/, '')}/effectif-staff`);
    }
    const reEff = new RegExp(`href="(${base.replace(/\./g, '\\.')}/club/[a-z0-9-]+/effectif-staff)"`, 'gi');
    while ((m = reEff.exec(clubsHtml)) !== null) {
      clubEffUrls.add(m[1]);
    }
  }

  const urls = Array.from(clubEffUrls);
  console.log(`[OVALIA PHOTOS] Source LNR : ${urls.length} pages d'effectifs trouvées.`);

  let idx = 0;
  const CONCURRENCY = 5;
  async function worker() {
    while (idx < urls.length) {
      const url = urls[idx++];
      const html = await fetchText(url, 15000);
      const pairs = parseLnrSquadPhotos(html);
      for (const p of pairs) {
        const norm = normalizeKey(p.name);
        let target = byNorm.get(norm);
        if (!target) {
          const sorted = sortedTokensKey(p.name);
          const candidates = bySorted.get(sorted);
          if (candidates && candidates.length === 1) target = candidates[0];
        }
        if (target && !hits.has(target.key)) {
          hits.set(target.key, p.url);
        }
      }
      await sleep(80);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`[OVALIA PHOTOS] Source LNR : ${hits.size} nouveaux portraits extraits.`);
  return hits;
}

function getBestImgSrc(tag, pageUrl) {
  const candidates = [];
  for (const attr of ['data-src', 'data-lazy-src', 'data-original', 'src']) {
    const m = tag.match(new RegExp(`\\b${attr}=["']([^"']+)["']`, 'i'));
    if (m) candidates.push(decodeHtmlAttr(m[1]));
  }
  const srcsetM = tag.match(/\bsrcset=["']([^"']+)["']/i);
  if (srcsetM) {
    const first = decodeHtmlAttr(srcsetM[1]).split(',')[0]?.trim().split(/\s+/)[0];
    if (first) candidates.push(first);
  }
  for (const raw of candidates) {
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const abs = new URL(raw, pageUrl).toString();
      if (isGoodHttpsImageUrl(abs)) return abs;
    } catch {
      // ignore invalid URL
    }
  }
  return null;
}

function extractClubSiteMatches(html, pageUrl, missingForClub) {
  const hits = new Map();
  if (!html || missingForClub.length === 0) return hits;

  const imgRe = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    const src = getBestImgSrc(tag, pageUrl);
    if (!src) continue;

    // Exclure micro-images déclarées explicitement (ex. width="20")
    const wM = tag.match(/\bwidth=["']?(\d{1,3})["']?/i);
    const hM = tag.match(/\bheight=["']?(\d{1,3})["']?/i);
    if ((wM && Number(wM[1]) < 60) || (hM && Number(hM[1]) < 60)) continue;

    const altM = tag.match(/\balt=["']([^"']+)["']/i);
    const titleM = tag.match(/\btitle=["']([^"']+)["']/i);
    const contextRaw = html
      .slice(Math.max(0, m.index - 220), Math.min(html.length, m.index + tag.length + 220))
      .replace(/<[^>]+>/g, ' ');
    const srcFileName = src.split('/').pop()?.split('?')[0] || '';

    const haystackAlt = normalizeKey(`${altM?.[1] || ''} ${titleM?.[1] || ''} ${srcFileName.replace(/[-_]/g, ' ')}`);
    const haystackCtx = normalizeKey(contextRaw);

    for (const target of missingForClub) {
      if (hits.has(target.key)) continue;
      if (target.norm.length < 6) continue;
      const inAlt =
        haystackAlt.includes(target.norm) ||
        (target.sorted.length >= 6 && sortedTokensKey(`${altM?.[1] || ''}`) === target.sorted);
      const inCtx = haystackCtx.includes(target.norm);
      if (inAlt || (inCtx && /player|joueur|joueuse|effectif|equipe|portrait|photo|wp-content\/uploads/i.test(src))) {
        // S'assurer que le contexte proche ne contient pas 6 noms différents (ex: grande photo de groupe)
        const nameRegex = new RegExp(`\\b${target.norm}\\b`);
        if (inAlt || nameRegex.test(haystackCtx)) {
          hits.set(target.key, src);
          break;
        }
      }
    }
  }
  return hits;
}

/**
 * Source 2 : Sites officiels des clubs (clubsCatalog.ts) pour les joueurs encore manquants.
 */
async function collectFromClubOfficialSites(missingTargets) {
  const hits = new Map();
  if (missingTargets.length === 0) return hits;

  const clubs = await loadClubsCatalogSites();
  const missingByClub = new Map();
  for (const t of missingTargets) {
    for (const slug of t.clubs) {
      if (!missingByClub.has(slug)) missingByClub.set(slug, []);
      missingByClub.get(slug).push(t);
    }
  }

  // Cibler les clubs ayant des joueurs manquants et une URL officielle
  const targetClubs = clubs.filter(
    (c) => c.officialSiteUrl && (missingByClub.get(c.slug)?.length || 0) > 0
  );

  // Prioriser Nationale & Élite 1/2 féminine & Pro D2 incomplets
  targetClubs.sort((a, b) => {
    const score = (c) => (c.division === 'nationale' ? 0 : c.gender === 'feminin' ? 1 : c.division === 'prod2' ? 2 : 3);
    return score(a) - score(b);
  });

  const TARGET_PATHS_HINT = /effectif|equipe|joueur|joueuse|feminin|elite|pro|senior|groupe/i;
  const BAD_LINK_HINT = /actualite|news|article|billet|boutique|shop|partenaire|sponsor|contact|calendrier|resultat|classement|video|photo|galerie|facebook|twitter|instagram|youtube|linkedin|pdf|mailto/i;

  console.log(`[OVALIA PHOTOS] Source Sites Officiels Clubs : exploration intelligente de ${targetClubs.length} clubs...`);

  let idx = 0;
  const CONCURRENCY = 5;
  async function worker() {
    while (idx < targetClubs.length) {
      const club = targetClubs[idx++];
      const clubMissing = (missingByClub.get(club.slug) || []).filter((t) => !hits.has(t.key));
      if (clubMissing.length === 0) continue;

      const baseOrigin = (() => {
        try {
          return new URL(club.officialSiteUrl).origin;
        } catch {
          return '';
        }
      })();
      if (!baseOrigin) continue;

      const discoveredUrls = new Set();
      const homeHtml = await fetchText(club.officialSiteUrl, 6000);
      if (homeHtml) {
        const homeFound = extractClubSiteMatches(homeHtml, club.officialSiteUrl, clubMissing);
        for (const [k, v] of homeFound) {
          if (!hits.has(k)) hits.set(k, v);
        }
        const aRe = /<a[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
        let am;
        while ((am = aRe.exec(homeHtml)) !== null) {
          const rawHref = am[1].trim();
          const label = am[2].replace(/<[^>]+>/g, ' ').trim();
          if (!TARGET_PATHS_HINT.test(`${rawHref} ${label}`)) continue;
          if (BAD_LINK_HINT.test(rawHref)) continue;
          try {
            const abs = new URL(rawHref, club.officialSiteUrl);
            if (abs.origin === baseOrigin && abs.protocol === 'https:') {
              discoveredUrls.add(abs.toString());
            }
          } catch {
            // ignore
          }
        }
      }

      // Ajouter un petit repli ciblé si la page d'accueil n'exposait pas de liens
      const base = club.officialSiteUrl.replace(/\/+$/, '') + '/';
      if (discoveredUrls.size === 0) {
        discoveredUrls.add(`${base}effectif/`);
        discoveredUrls.add(`${base}equipe-pro/effectif/joueurs.html`);
      }

      let clubAdded = 0;
      const toVisit = Array.from(discoveredUrls).slice(0, 4);
      for (const url of toVisit) {
        const remaining = clubMissing.filter((t) => !hits.has(t.key));
        if (remaining.length === 0) break;

        const html = await fetchText(url, 6000);
        if (!html) continue;

        const found = extractClubSiteMatches(html, url, remaining);
        for (const [k, v] of found) {
          if (!hits.has(k)) {
            hits.set(k, v);
            clubAdded++;
          }
        }
        if (clubAdded >= 12) break;
      }

      if (clubAdded > 0) {
        console.log(`  [CLUB] ${club.name}: +${clubAdded} portrait(s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`[OVALIA PHOTOS] Source Sites Officiels Clubs : ${hits.size} nouveaux portraits extraits.`);
  return hits;
}

/**
 * Source 3 : Wikipedia FR / EN (lots de 40) + Wikidata SPARQL P18 (rugby masculin & féminin).
 */
async function batchQueryWikipedia(lang, requests) {
  const results = new Map();
  const BATCH_SIZE = 40;

  for (let i = 0; i < requests.length; i += BATCH_SIZE) {
    const batch = requests.slice(i, i + BATCH_SIZE);
    const titlesParam = batch.map((r) => r.queryTitle).join('|');
    const url =
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2` +
      `&redirects=1&prop=pageimages|description&piprop=thumbnail&pithumbsize=320` +
      `&titles=${encodeURIComponent(titlesParam)}`;

    const data = await fetchJson(url);
    if (!data?.query) continue;

    const normMap = new Map();
    for (const n of data.query.normalized || []) normMap.set(n.from, n.to);
    const redirMap = new Map();
    for (const r of data.query.redirects || []) redirMap.set(r.from, r.to);

    const pageByTitle = new Map();
    for (const p of data.query.pages || []) {
      if (p.missing) continue;
      pageByTitle.set(p.title, p);
    }

    for (const req of batch) {
      let resolved = req.queryTitle;
      if (normMap.has(resolved)) resolved = normMap.get(resolved);
      if (redirMap.has(resolved)) resolved = redirMap.get(resolved);
      const page = pageByTitle.get(resolved);
      if (!page) continue;

      const thumb = page.thumbnail?.source;
      if (!thumb || !thumb.startsWith('https://upload.wikimedia.org/')) continue;

      const desc = String(page.description || '');
      if (
        desc &&
        /commune|village|film|album|chanson|peintre|écrivain|homme politique|actrice|acteur|football|cyclis|tennis|basket/i.test(
          desc
        )
      ) {
        continue;
      }
      if (!desc || RUGBY_RE.test(`${page.title} ${desc}`)) {
        results.set(req.playerKey, thumb);
      }
    }
    await sleep(180);
  }

  return results;
}

async function queryWikidataBatch(remainingTargets) {
  const results = new Map();
  const BATCH_SIZE = 45;
  const byNorm = new Map(remainingTargets.map((t) => [t.norm, t.key]));

  for (let i = 0; i < remainingTargets.length; i += BATCH_SIZE) {
    const batch = remainingTargets.slice(i, i + BATCH_SIZE);
    const values = batch
      .map((t) => `"${t.name.replace(/"/g, '\\"')}"@fr "${t.name.replace(/"/g, '\\"')}"@en`)
      .join(' ');

    // P106 = Q14089670 (joueur/joueuse de rugby) OU P641 = Q5849 (sport : rugby à XV)
    const sparql = `
      SELECT ?label ?image WHERE {
        VALUES ?label { ${values} }
        ?item rdfs:label ?label .
        { ?item wdt:P106 wd:Q14089670 . } UNION { ?item wdt:P641 wd:Q5849 . }
        ?item wdt:P18 ?image .
      }
    `;

    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const data = await fetchJson(url, 18000);
    for (const b of data?.results?.bindings || []) {
      const label = b.label?.value;
      const imgUrl = b.image?.value;
      if (!label || !imgUrl) continue;
      const fileName = decodeURIComponent(imgUrl.split('/').pop() || '');
      if (!fileName || /\.(svg|tif|tiff)$/i.test(fileName)) continue;
      const key = byNorm.get(normalizeKey(label)) || originalLookupKey(label);
      if (!results.has(key)) {
        results.set(
          key,
          `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=320`
        );
      }
    }
    await sleep(250);
  }

  return results;
}

async function collectFromWikimedia(missingTargets) {
  const hits = new Map();
  if (missingTargets.length === 0) return hits;

  const passes = [
    { lang: 'fr', fn: (n) => n },
    { lang: 'fr', fn: (n) => `${n} (rugby à XV)` },
    { lang: 'fr', fn: (n) => `${n} (rugby)` },
    { lang: 'en', fn: (n) => n },
    { lang: 'en', fn: (n) => `${n} (rugby union)` },
  ];

  for (const pass of passes) {
    const remaining = missingTargets.filter((t) => !hits.has(t.key));
    if (remaining.length === 0) break;
    const found = await batchQueryWikipedia(
      pass.lang,
      remaining.map((t) => ({ playerKey: t.key, queryTitle: pass.fn(t.name) }))
    );
    for (const [k, v] of found) {
      if (!hits.has(k)) hits.set(k, v);
    }
  }

  const stillMissing = missingTargets.filter((t) => !hits.has(t.key));
  if (stillMissing.length > 0) {
    const wd = await queryWikidataBatch(stillMissing);
    for (const [k, v] of wd) {
      if (!hits.has(k)) hits.set(k, v);
    }
  }

  console.log(`[OVALIA PHOTOS] Source Wikipedia/Wikidata : ${hits.size} nouveaux portraits trouvés.`);
  return hits;
}

export async function collectPlayerPhotos() {
  const targets = await loadTargetPlayers();

  // Conserver les portraits locaux déjà présents
  let photos = {};
  try {
    const existing = JSON.parse(await fs.readFile(PHOTOS_JSON, 'utf8'));
    if (existing?.photos && typeof existing.photos === 'object') {
      photos = { ...existing.photos };
    }
  } catch {
    photos = {};
  }

  const initialCount = Object.keys(photos).length;
  console.log(
    `[OVALIA PHOTOS] Joueurs cibles : ${targets.length} | Déjà couverts localement : ${initialCount}`
  );

  // 1) LNR officielle (Top 14 & Pro D2)
  const missAfterInit = targets.filter((t) => !photos[t.key]);
  const lnrHits = await collectFromLnr(missAfterInit);
  for (const [k, v] of lnrHits) {
    if (!photos[k]) photos[k] = v;
  }

  // 2) Sites officiels des clubs (priorité Nationale, Élite 1/2 féminine & Pro D2/Top 14 incomplets)
  const missAfterLnr = targets.filter((t) => !photos[t.key]);
  const clubHits = await collectFromClubOfficialSites(missAfterLnr);
  for (const [k, v] of clubHits) {
    if (!photos[k]) photos[k] = v;
  }

  // 3) Wikipedia FR/EN + Wikidata SPARQL (masculin & féminin)
  const missAfterClubs = targets.filter((t) => !photos[t.key]);
  const wikiHits = await collectFromWikimedia(missAfterClubs);
  for (const [k, v] of wikiHits) {
    if (!photos[k]) photos[k] = v;
  }

  const sourceLabel =
    'Portraits locaux vérifiés (LNR officielle Top 14/Pro D2, sites officiels des clubs & Wikimedia Commons/Wikipedia CC)';

  await fs.mkdir(path.dirname(PHOTOS_JSON), { recursive: true });
  await fs.writeFile(
    PHOTOS_JSON,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        source: sourceLabel,
        totalPlayers: targets.length,
        matchedCount: Object.keys(photos).length,
        photos,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(
    `[OVALIA PHOTOS] Candidats fusionnés : ${Object.keys(photos).length}/${targets.length} ` +
      `(initial: ${initialCount}, +LNR: ${lnrHits.size}, +Clubs: ${clubHits.size}, +Wiki: ${wikiHits.size})`
  );

  // Télécharger localement et filtrer les silhouettes génériques
  await downloadAllPlayerPhotosLocally({ sourceLabel });
}

if (process.argv[1]?.endsWith('collect-player-photos.mjs')) {
  collectPlayerPhotos().catch((err) => {
    console.error('[OVALIA PHOTOS] Erreur :', err);
    process.exitCode = 1;
  });
}
