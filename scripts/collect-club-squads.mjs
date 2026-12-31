import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { downloadAllPlayerPhotosLocally } from './download-player-photos.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SQUADS_OUT = path.join(ROOT_DIR, 'public', 'data', 'club-squads.json');
const PHOTOS_JSON = path.join(ROOT_DIR, 'public', 'data', 'player-photos.json');

const HEADERS = {
  'User-Agent': 'OvaliaRugbyPWA/1.0 (https://github.com/ovalia-pwa; club-squads-collector)',
  Accept: 'application/json',
};

const CLUB_WIKI_PAGES = {
  // Top 14
  'aviron-bayonnais': { clubName: 'Aviron Bayonnais', pages: ['Aviron bayonnais rugby pro'] },
  'ubb': { clubName: 'Union Bordeaux-Bègles', pages: ['Union Bordeaux Bègles'] },
  'castres-olympique': { clubName: 'Castres Olympique', pages: ['Castres olympique'] },
  'asm-clermont': { clubName: 'ASM Clermont Auvergne', pages: ['ASM Clermont Auvergne'] },
  'stade-rochelais': { clubName: 'Stade Rochelais', pages: ['Stade rochelais'] },
  'lou-rugby': { clubName: 'LOU Rugby', pages: ['Lyon olympique universitaire rugby'] },
  'us-montauban': { clubName: 'US Montauban', pages: ['Union sportive montalbanaise'] },
  'montpellier-hr': { clubName: 'Montpellier Hérault Rugby', pages: ['Montpellier Hérault Rugby'] },
  'racing-92': { clubName: 'Racing 92', pages: ['Racing 92'] },
  'stade-francais-paris': { clubName: 'Stade Français Paris', pages: ['Stade français Paris rugby'] },
  'section-paloise': { clubName: 'Section Paloise', pages: ['Section paloise (rugby à XV)'] },
  'usa-perpignan': { clubName: 'USA Perpignan', pages: ['Union sportive arlequins perpignanais'] },
  'rc-toulon': { clubName: 'RC Toulon', pages: ['Rugby club toulonnais'] },
  'stade-toulousain': { clubName: 'Stade Toulousain', pages: ['Stade toulousain'] },

  // Pro D2
  'su-agen': { clubName: 'SU Agen', pages: ['Sporting Union Agen Lot-et-Garonne'] },
  'provence-rugby': { clubName: 'Provence Rugby', pages: ['Provence Rugby'] },
  'soyaux-angouleme': { clubName: 'Soyaux Angoulême XV', pages: ['Soyaux Angoulême XV Charente'] },
  'stade-aurillacois': { clubName: 'Stade Aurillacois', pages: ['Stade aurillacois Cantal Auvergne'] },
  'as-beziers': { clubName: 'AS Béziers Hérault', pages: ['Association sportive de Béziers Hérault'] },
  'biarritz-olympique': { clubName: 'Biarritz Olympique PB', pages: ['Biarritz olympique Pays basque'] },
  'ca-brive': { clubName: 'CA Brive', pages: ['Club athlétique Brive Corrèze Limousin'] },
  'us-carcassonne': { clubName: 'US Carcassonne', pages: ['Union sportive carcassonnaise XV'] },
  'colomiers-rugby': { clubName: 'Colomiers Rugby', pages: ['Colomiers Rugby'] },
  'us-dax': { clubName: 'US Dax Rugby', pages: ['Union sportive dacquoise'] },
  'fc-grenoble': { clubName: 'FC Grenoble Rugby', pages: ['Football Club de Grenoble rugby'] },
  'stade-montois': { clubName: 'Stade Montois Rugby', pages: ['Stade montois rugby'] },
  'uson-nevers': { clubName: 'USON Nevers Rugby', pages: ['Union sportive olympique nivernaise'] },
  'oyonnax-rugby': { clubName: 'Oyonnax Rugby', pages: ['Oyonnax Rugby'] },
  'valence-romans': { clubName: 'Valence Romans Drôme Rugby', pages: ['Valence Romans Drôme Rugby'] },
  'rc-vannes': { clubName: 'RC Vannes', pages: ['Rugby club vannetais'] },

  // Élite 1 Féminine
  'blagnac-feminin': { clubName: 'Blagnac Rugby Féminin', pages: ['Blagnac Sporting Club rugby (féminines)', 'Blagnac Sporting Club rugby'] },
  'ac-bobigny-93': { clubName: 'AC Bobigny 93 Rugby', pages: ['Athletic Club de Bobigny 93 rugby'] },
  'stade-bordelais-feminin': { clubName: 'Stade Bordelais Féminin', pages: ['Stade bordelais (rugby à XV, féminines)', 'Stade bordelais (rugby à XV)'] },
  'fc-grenoble-amazones': { clubName: 'FC Grenoble Amazones', pages: ['Football Club de Grenoble Amazones'] },
  'lou-rugby-feminin': { clubName: 'LOU Rugby Féminin', pages: ['Lyon olympique universitaire rugby (féminines)'] },
  'montpellier-feminin': { clubName: 'Montpellier Hérault Rugby Féminin', pages: ['Montpellier Hérault Rugby (féminines)'] },
  'asm-romagnat': { clubName: 'ASM Romagnat Rugby Féminin', pages: ['ASM Romagnat rugby féminin'] },
  'rc-tpm-feminin': { clubName: 'RC Toulon Provence Méditerranée', pages: ['Rugby club Toulon Provence Méditerranée'] },
  'stade-toulousain-feminin': { clubName: 'Stade Toulousain Féminin', pages: ['Stade toulousain rugby féminin'] },
  'stade-villeneuvois': { clubName: 'Stade Villeneuvois Lille Métropole', pages: ['Stade villeneuvois Lille Métropole'] },

  // Élite 2 Féminine
  'as-bayonnaise-feminin': { clubName: 'AS Bayonnaise Féminin', pages: ['Association sportive bayonnaise (rugby à XV, féminines)'] },
  'stade-rochelais-feminin': { clubName: 'Stade Rochelais Féminin', pages: ['Stade rochelais (féminines)'] },
  'lons-section-paloise': { clubName: 'Lons Section Paloise', pages: ['Lons Section paloise rugby féminin'] },
  'stade-rennais-rugby': { clubName: 'Stade Rennais Rugby', pages: ['Stade rennais rugby'] },
  'stade-francais-pink-rockets': { clubName: 'Stade Français Paris (Pink Rockets)', pages: ['Stade français Paris (féminines)'] },
  'usap-feminin': { clubName: 'USAP XV Féminin Roussillon', pages: ['Union sportive arlequins perpignanais (féminines)'] },
  'valkyries-normandie': { clubName: 'Valkyries Normandie Rugby Clubs', pages: ['Valkyries Normandie Rugby Clubs'] },
};

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url, timeoutMs = 15000) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: HEADERS });
      if (res.status === 429) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(500);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function cleanWikiText(raw) {
  return String(raw || '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref\b[^>]*\/>/gi, '')
    .replace(/\{\{efn\|[\s\S]*?\}\}/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/'''?/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePositionLabel(raw) {
  const s = cleanWikiText(raw).toLowerCase();
  if (/pilier/i.test(s)) return 'Pilier';
  if (/talonneur|talonneuse/i.test(s)) return 'Talonneur / Talonneuse';
  if (/deuxi[èe]me/i.test(s)) return 'Deuxième ligne';
  if (/troisi[èe]me|flanker/i.test(s)) return 'Troisième ligne';
  if (/m[êe]l[ée]e/i.test(s)) return 'Demi de mêlée';
  if (/ouverture/i.test(s)) return 'Demi d’ouverture';
  if (/centre/i.test(s)) return 'Centre';
  if (/ailier|aili[èe]re/i.test(s)) return 'Ailier / Ailière';
  if (/arri[èe]re/i.test(s)) return 'Arrière';
  return cleanWikiText(raw) || 'Joueur';
}

function parseDateAndAge(cell) {
  const m =
    cell.match(/\{\{(?:date|date de naissance)\|(\d{1,2})\|(\d{1,2}|[a-zéû]+)\|(\d{4})/i) ||
    cell.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return { birthDate: null, age: null };

  const months = {
    janvier: 1, février: 2, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6,
    juillet: 7, août: 8, aout: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12, decembre: 12,
  };
  const day = Number(m[1]);
  const month = /^\d+$/.test(m[2]) ? Number(m[2]) : months[m[2].toLowerCase()] || 1;
  const year = Number(m[3]);
  if (!Number.isFinite(year) || year < 1970 || year > 2012) return { birthDate: null, age: null };

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
    age--;
  }
  return { birthDate: `${dd}/${mm}/${year}`, age };
}

function parseCaps(cell) {
  const cleaned = cleanWikiText(cell);
  const m = cleaned.match(/\b(\d{1,3})\b/);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 && val < 200 ? val : null;
}

function parseSquadWikitext(wikitext, clubSlug, clubName) {
  // Extraire le premier tableau wikitable de la section
  const tableMatch = wikitext.match(/\{\|[\s\S]*?\|\}/);
  if (!tableMatch) return [];
  const table = tableMatch[0];

  const rows = table.split(/\r?\n\|-[^\r\n]*/);
  const players = [];
  let currentPosition = 'Joueur';
  const seenNames = new Set();

  for (const row of rows) {
    const trimmed = row.trim();
    if (!trimmed) continue;

    // Ligne d'en-tête de poste : ! colspan="..." | [[Pilier (rugby à XV)|Piliers]]
    if (/^!\s*colspan/i.test(trimmed) || (/^!/.test(trimmed) && !/scope\s*=/i.test(trimmed) && !/Nom\s*$/i.test(trimmed))) {
      const pipeIdx = trimmed.lastIndexOf('|');
      const headerLabel = pipeIdx >= 0 ? trimmed.slice(pipeIdx + 1) : trimmed.replace(/^!+/, '');
      const pos = normalizePositionLabel(headerLabel);
      if (pos && !/nom|naissance|nationalit|sélection|club|arrivée|poste/i.test(pos)) {
        currentPosition = pos;
      }
      continue;
    }

    // Ignorer les en-têtes de colonnes
    if (/^!\s*scope/i.test(trimmed) || /^\{\|/.test(trimmed) || /^\|\+/.test(trimmed)) continue;

    // Extraire les cellules (séparées par || ou lignes commençant par |)
    let cells = [];
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('|') && !l.startsWith('|}'));
    for (const line of lines) {
      const body = line.slice(1);
      const parts = body.split('||');
      for (const p of parts) cells.push(p.trim());
    }
    if (cells.length < 2) continue;

    // Si la 1ère cellule contient un style CSS ("style=... | Nom"), isoler le contenu après |
    let nameCell = cells[0];
    if (/^style\s*=|^align\s*=|^bgcolor\s*=/i.test(nameCell) && nameCell.includes('|')) {
      nameCell = nameCell.slice(nameCell.indexOf('|') + 1).trim();
    }

    // Extraire le lien wiki exact [[Target|Display]] ou [[Nom]]
    let wikiTitle = null;
    let displayName = '';
    const linkMatch = nameCell.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    if (linkMatch) {
      wikiTitle = linkMatch[1].trim();
      displayName = (linkMatch[2] || linkMatch[1]).replace(/\s*\([^)]+\)\s*$/, '').trim();
    } else {
      displayName = cleanWikiText(nameCell).replace(/\s*\([^)]+\)\s*$/, '').trim();
    }

    // Nettoyer les éventuels symboles capitaine (C) ou notes
    displayName = displayName.replace(/\s*\(C\)\s*$/i, '').replace(/\*+$/, '').trim();
    if (!displayName || displayName.length < 4 || !displayName.includes(' ')) continue;
    if (/^(nom|poste|pilier|talonneur|centre|ailier|arrière|total|effectif)/i.test(displayName)) continue;

    const norm = normalizeKey(displayName);
    if (seenNames.has(norm)) continue;
    seenNames.add(norm);

    // Certains tableaux mettent le poste dans la 2e cellule au lieu de colspan
    let birthCell = cells[1] || '';
    let capsCell = cells[3] || '';
    let prevClubCell = cells[4] || '';
    let pos = currentPosition;

    if (/pilier|talonneur|ligne|m[êe]l[ée]e|ouverture|centre|ailier|arri[èe]re/i.test(cleanWikiText(cells[1] || '')) && cells[2]) {
      pos = normalizePositionLabel(cells[1]);
      birthCell = cells[2] || '';
      capsCell = cells[4] || '';
      prevClubCell = cells[5] || '';
    }

    const { birthDate, age } = parseDateAndAge(birthCell);
    const caps = parseCaps(capsCell);
    const prevClub = cleanWikiText(prevClubCell);

    players.push({
      id: `${clubSlug}-w-${players.length + 1}`,
      name: displayName,
      clubName,
      position: pos,
      birthDate,
      age,
      caps,
      honours: prevClub && prevClub !== '-' && prevClub.length > 2 ? [`Club précédent : ${prevClub}`] : [],
      wikiTitle: wikiTitle || displayName,
    });
  }

  return players;
}

async function fetchClubSquadFromWikipedia(clubSlug, cfg) {
  for (const pageTitle of cfg.pages) {
    const secJson = await fetchJson(
      `https://fr.wikipedia.org/w/api.php?action=parse&format=json&redirects=1&prop=sections&page=${encodeURIComponent(pageTitle)}`
    );
    const sections = secJson?.parse?.sections || [];
    const resolvedPage = secJson?.parse?.title || pageTitle;

    // Prioriser : Effectif 2026-2027 > Effectif 2025-2026 > Effectif professionnel / actuel > Effectif
    const candidates = sections
      .filter((s) => /effectif/i.test(s.line) && !/espoir|f[ée]minin|staff|entra[îi]neur/i.test(s.line) || (/effectif/i.test(s.line) && /feminin/i.test(clubSlug)))
      .sort((a, b) => {
        const score = (line) => {
          if (/2026[\s–-]2027/.test(line)) return 100;
          if (/2025[\s–-]2026/.test(line)) return 90;
          if (/professionnel|actuel|premi[èe]re/i.test(line)) return 80;
          return 50;
        };
        return score(b.line) - score(a.line);
      });

    for (const sec of candidates.slice(0, 2)) {
      const wtJson = await fetchJson(
        `https://fr.wikipedia.org/w/api.php?action=parse&format=json&prop=wikitext&section=${sec.index}&page=${encodeURIComponent(resolvedPage)}`
      );
      const wt = wtJson?.parse?.wikitext?.['*'] || '';
      const players = parseSquadWikitext(wt, clubSlug, cfg.clubName);
      if (players.length >= 10) {
        return players;
      }
    }
  }
  return [];
}

async function resolvePhotosForWikiTitles(wikiTitleByKey, existingPhotos) {
  const photos = { ...existingPhotos };
  const missing = [];
  for (const [key, title] of wikiTitleByKey.entries()) {
    if (!photos[key]) missing.push({ key, title });
  }

  console.log(`[OVALIA SQUADS] Recherche de portraits Wikipedia FR pour ${missing.length} nouveaux joueurs...`);

  const BATCH = 40;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const titles = batch.map((b) => b.title).join('|');
    const url =
      `https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2` +
      `&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=320&titles=${encodeURIComponent(titles)}`;
    const data = await fetchJson(url);
    if (!data?.query) continue;

    const normMap = new Map();
    for (const n of data.query.normalized || []) normMap.set(n.from, n.to);
    const redirMap = new Map();
    for (const r of data.query.redirects || []) redirMap.set(r.from, r.to);
    const pageMap = new Map();
    for (const p of data.query.pages || []) {
      const src = p.thumbnail?.source;
      if (src && src.startsWith('https://upload.wikimedia.org/')) {
        pageMap.set(p.title, src);
      }
    }

    for (const item of batch) {
      let t = item.title;
      if (normMap.has(t)) t = normMap.get(t);
      if (redirMap.has(t)) t = redirMap.get(t);
      const found = pageMap.get(t);
      if (found) photos[item.key] = found;
    }
    await sleep(200);
  }

  // Passe 2 : Wikidata SPARQL P18 (strictement occupation joueur/joueuse de rugby Q14089670) pour les joueurs sans photo FR
  const stillMissing = [];
  for (const [key, title] of wikiTitleByKey.entries()) {
    if (!photos[key]) {
      const cleanName = title.replace(/\s*\([^)]+\)\s*$/, '').trim();
      stillMissing.push({ key, name: cleanName });
    }
  }

  for (let i = 0; i < stillMissing.length; i += 45) {
    const batch = stillMissing.slice(i, i + 45);
    const values = batch
      .map((x) => `"${x.name.replace(/"/g, '\\"')}"@fr "${x.name.replace(/"/g, '\\"')}"@en`)
      .join(' ');
    const sparql = `
      SELECT ?label ?image WHERE {
        VALUES ?label { ${values} }
        ?item rdfs:label ?label .
        ?item wdt:P106 wd:Q14089670 .
        ?item wdt:P18 ?image .
      }
    `;
    const data = await fetchJson(
      `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
      18000
    );
    for (const b of data?.results?.bindings || []) {
      const label = b.label?.value;
      const imgUrl = b.image?.value;
      if (!label || !imgUrl) continue;
      const fileName = decodeURIComponent(imgUrl.split('/').pop() || '');
      if (!fileName || /\.(svg|tif|tiff)$/i.test(fileName)) continue;
      const key = normalizeKey(label);
      if (!photos[key]) {
        photos[key] = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=320`;
      }
    }
    await sleep(300);
  }

  return photos;
}

export async function collectAllClubSquads() {
  const clubsMap = {};
  const wikiTitleByKey = new Map();
  let totalPlayers = 0;
  let totalClubs = 0;

  for (const [slug, cfg] of Object.entries(CLUB_WIKI_PAGES)) {
    const players = await fetchClubSquadFromWikipedia(slug, cfg);
    if (players.length > 0) {
      clubsMap[slug] = players.map(({ wikiTitle, ...rest }) => {
        wikiTitleByKey.set(normalizeKey(rest.name), wikiTitle);
        return rest;
      });
      totalPlayers += players.length;
      totalClubs++;
      console.log(`  [OK] ${cfg.clubName}: ${players.length} joueurs`);
    } else {
      console.log(`  [--] ${cfg.clubName}: pas de tableau Wikipedia (repli catalogue)`);
    }
    await sleep(150);
  }

  await fs.mkdir(path.dirname(SQUADS_OUT), { recursive: true });
  await fs.writeFile(
    SQUADS_OUT,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        source: 'Wikipedia FR — Effectifs officiels 2025-2026 / 2026-2027',
        totalClubs,
        totalPlayers,
        clubs: clubsMap,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(`[OVALIA SQUADS] Total collecté : ${totalPlayers} joueurs sur ${totalClubs} clubs !`);

  // Enrichir player-photos.json avec les nouveaux joueurs puis télécharger localement les portraits
  let existingPhotos = {};
  try {
    const prev = JSON.parse(await fs.readFile(PHOTOS_JSON, 'utf8'));
    if (prev?.photos) existingPhotos = prev.photos;
  } catch {
    // ignore
  }

  const mergedPhotos = await resolvePhotosForWikiTitles(wikiTitleByKey, existingPhotos);
  await fs.writeFile(
    PHOTOS_JSON,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        totalPlayers: Math.max(wikiTitleByKey.size, Object.keys(mergedPhotos).length),
        matchedCount: Object.keys(mergedPhotos).length,
        photos: mergedPhotos,
      },
      null,
      2
    ),
    'utf8'
  );

  // Télécharger tous les nouveaux portraits localement (zéro HTTP 429)
  await downloadAllPlayerPhotosLocally();
}

if (process.argv[1]?.endsWith('collect-club-squads.mjs')) {
  collectAllClubSquads().catch((err) => {
    console.error('[OVALIA SQUADS] Erreur :', err);
    process.exitCode = 1;
  });
}
