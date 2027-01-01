import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SQUADS_OUT = path.join(ROOT_DIR, 'public', 'data', 'club-squads.json');
const PHOTOS_JSON = path.join(ROOT_DIR, 'public', 'data', 'player-photos.json');
const HONOURS_OUT = path.join(ROOT_DIR, 'public', 'data', 'player-honours.json');
const SQUADS_TS_FILE = path.join(ROOT_DIR, 'src', 'data', 'squadsCatalog.ts');

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.5',
};

const WIKI_HEADERS = {
  'User-Agent': 'OvaliaRugbyPWA/1.0 (https://github.com/ovalia-pwa; club-squads-and-honours-collector)',
  Accept: 'application/json',
};

const LNR_SLUG_TO_CLUB = {
  pau: { slug: 'section-paloise', name: 'Section Paloise' },
  toulouse: { slug: 'stade-toulousain', name: 'Stade Toulousain' },
  'bordeaux-begles': { slug: 'ubb', name: 'Union Bordeaux-Bègles' },
  bayonne: { slug: 'aviron-bayonnais', name: 'Aviron Bayonnais' },
  castres: { slug: 'castres-olympique', name: 'Castres Olympique' },
  clermont: { slug: 'asm-clermont', name: 'ASM Clermont Auvergne' },
  'la-rochelle': { slug: 'stade-rochelais', name: 'Stade Rochelais' },
  lyon: { slug: 'lou-rugby', name: 'LOU Rugby' },
  montpellier: { slug: 'montpellier-hr', name: 'Montpellier Hérault Rugby' },
  'racing-92': { slug: 'racing-92', name: 'Racing 92' },
  paris: { slug: 'stade-francais-paris', name: 'Stade Français Paris' },
  'stade-francais': { slug: 'stade-francais-paris', name: 'Stade Français Paris' },
  perpignan: { slug: 'usa-perpignan', name: 'USA Perpignan' },
  toulon: { slug: 'rc-toulon', name: 'RC Toulon' },
  vannes: { slug: 'rc-vannes', name: 'RC Vannes' },
  oyonnax: { slug: 'oyonnax-rugby', name: 'Oyonnax Rugby' },
  'provence-rugby': { slug: 'provence-rugby', name: 'Provence Rugby' },
  provence: { slug: 'provence-rugby', name: 'Provence Rugby' },
  'valence-romans': { slug: 'valence-romans', name: 'Valence Romans Drôme Rugby' },
  brive: { slug: 'ca-brive', name: 'CA Brive' },
  aurillac: { slug: 'stade-aurillacois', name: 'Stade Aurillacois' },
  angouleme: { slug: 'soyaux-angouleme', name: 'Soyaux Angoulême XV' },
  'soyaux-angouleme': { slug: 'soyaux-angouleme', name: 'Soyaux Angoulême XV' },
  agen: { slug: 'su-agen', name: 'SU Agen' },
  grenoble: { slug: 'fc-grenoble', name: 'FC Grenoble Rugby' },
  biarritz: { slug: 'biarritz-olympique', name: 'Biarritz Olympique PB' },
  montauban: { slug: 'us-montauban', name: 'US Montauban' },
  colomiers: { slug: 'colomiers-rugby', name: 'Colomiers Rugby' },
  dax: { slug: 'us-dax', name: 'US Dax Rugby' },
  nice: { slug: 'nissa-rugby', name: 'Nissa Rugby' },
  nissa: { slug: 'nissa-rugby', name: 'Nissa Rugby' },
  narbonne: { slug: 'rc-narbonne', name: 'RC Narbonnais' },
  nevers: { slug: 'uson-nevers', name: 'USON Nevers Rugby' },
  beziers: { slug: 'as-beziers', name: 'AS Béziers Hérault' },
  carcassonne: { slug: 'us-carcassonne', name: 'US Carcassonne' },
  'mont-de-marsan': { slug: 'stade-montois', name: 'Stade Montois Rugby' },
};

const ITS_WOMEN_CLUB_MAP = [
  // Élite 1 Féminine
  { slug: 'stade-toulousain-feminin', name: 'Stade Toulousain Féminin', url: 'https://itsrugby.fr/equipes/stade-toulousain-feminin/' },
  { slug: 'asm-romagnat', name: 'ASM Romagnat Rugby Féminin', url: 'https://itsrugby.fr/equipes/romagnat-feminin/' },
  { slug: 'stade-bordelais-feminin', name: 'Stade Bordelais Féminin', url: 'https://itsrugby.fr/equipes/stade-bordelais-feminin/' },
  { slug: 'montpellier-feminin', name: 'Montpellier Hérault Rugby Féminin', url: 'https://itsrugby.fr/equipes/montpellier-feminin/' },
  { slug: 'blagnac-feminin', name: 'Blagnac Rugby Féminin', url: 'https://itsrugby.fr/equipes/blagnac-feminin/' },
  { slug: 'rc-tpm-feminin', name: 'RC Toulon Provence Méditerranée', url: 'https://itsrugby.fr/equipes/toulon-provence-mediterranee-feminin/' },
  { slug: 'ac-bobigny-93', name: 'AC Bobigny 93 Rugby', url: 'https://itsrugby.fr/equipes/bobigny-feminin/' },
  { slug: 'fc-grenoble-amazones', name: 'FC Grenoble Amazones', url: 'https://itsrugby.fr/equipes/grenoble-amazones-feminin/' },
  { slug: 'stade-rochelais-feminin', name: 'Stade Rochelais Féminin', url: 'https://itsrugby.fr/equipes/la-rochelle-feminin/' },
  { slug: 'lou-rugby-feminin', name: 'LOU Rugby Féminin', url: 'https://itsrugby.fr/equipes/lou-feminin/' },
  // Élite 2 Féminine
  { slug: 'racing-cf-feminin', name: 'Racing Club de France Féminin', url: 'https://itsrugby.fr/equipes/racing-92-feminin/' },
  { slug: 'stade-villeneuvois', name: 'Stade Villeneuvois Lille Métropole', url: 'https://itsrugby.fr/equipes/lille-feminin/' },
  { slug: 'lons-section-paloise', name: 'Lons Section Paloise', url: 'https://itsrugby.fr/equipes/lons-feminin/' },
  { slug: 'stade-rennais-rugby', name: 'Stade Rennais Rugby', url: 'https://itsrugby.fr/equipes/rennes-feminin/' },
  { slug: 'colomiers-feminin', name: 'US Colomiers Féminin', url: 'https://itsrugby.fr/equipes/colomiers-feminin/' },
  { slug: 'valkyries-normandie', name: 'Valkyries Normandie Rugby Clubs', url: 'https://itsrugby.fr/equipes/valkyries-normandie-feminin/' },
  { slug: 'as-bayonnaise-feminin', name: 'AS Bayonnaise Féminin', url: 'https://itsrugby.fr/equipes/a-s-bayonne-feminin/' },
  { slug: 'ca-brive-feminin', name: 'CA Brive Féminin', url: 'https://itsrugby.fr/equipes/brive-feminin/' },
  { slug: 'stade-francais-pink-rockets', name: 'Stade Français Paris (Pink Rockets)', url: 'https://itsrugby.fr/equipes/stade-francais-feminin/' },
  { slug: 'nancy-seichamps-feminin', name: 'Nancy Seichamps Rugby Féminin', url: 'https://itsrugby.fr/equipes/nancy-seichamps-feminin/' },
];

const CLUB_WIKI_FALLBACK = {
  'stade-montois': { name: 'Stade Montois Rugby', pages: ['Stade montois rugby'] },
  'us-carcassonne': { name: 'US Carcassonne', pages: ['Union sportive carcassonnaise XV'] },
  'blagnac-feminin': { name: 'Blagnac Rugby Féminin', pages: ['Blagnac Sporting Club rugby (féminines)'] },
  'stade-bordelais-feminin': { name: 'Stade Bordelais Féminin', pages: ['Stade bordelais (rugby à XV, féminines)'] },
  'asm-romagnat': { name: 'ASM Romagnat Rugby Féminin', pages: ['ASM Romagnat rugby féminin'] },
  'stade-toulousain-feminin': { name: 'Stade Toulousain Féminin', pages: ['Stade toulousain rugby féminin'] },
  'stade-rennais-rugby': { name: 'Stade Rennais Rugby', pages: ['Stade rennais rugby'] },
};

const BAD_IMAGE_RE =
  /(?:default|placeholder|silhouette|no[-_]?photo|avatar|blank|missing|unknown|empty|logo|icon|badge|sponsor|\.svg(?:\?|$)|\.gif(?:\?|$))/i;

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function looseKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-'’]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeHtml(str) {
  return String(str || '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, '’')
    .replace(/&eacute;/g, 'é')
    .replace(/&egrave;/g, 'è')
    .replace(/&ecirc;/g, 'ê')
    .replace(/&agrave;/g, 'à')
    .replace(/&ccedil;/g, 'ç')
    .replace(/&ocirc;/g, 'ô')
    .replace(/&ucirc;/g, 'û')
    .replace(/&icirc;/g, 'î')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtml(String(html || '').replace(/<[^>]+>/g, ' '));
}

function formatPersonName(raw) {
  const clean = decodeHtml(raw).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  // Transformer "Hugo PARROU" ou "Jean-Baptiste GROS" en casse propre
  return clean
    .split(' ')
    .map((word) => {
      if (word.length >= 2 && word === word.toUpperCase() && /[A-ZÀ-Ÿ]/.test(word)) {
        return word
          .split('-')
          .map((part) => (part ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part))
          .join('-');
      }
      return word;
    })
    .join(' ');
}

function normalizePositionLabel(raw, defaultLabel = 'Joueur') {
  const s = stripTags(raw).toLowerCase().trim();
  if (!s) return defaultLabel;
  if (/1[èe]re?\s*ligne|pilier/i.test(s)) return s.includes('talon') ? 'Talonneur / Talonneuse' : '1ère ligne';
  if (/talonneur|talonneuse/i.test(s)) return 'Talonneur / Talonneuse';
  if (/2[èe]me?\s*ligne|deuxi[èe]me/i.test(s)) return 'Deuxième ligne';
  if (/3[èe]me?\s*ligne|troisi[èe]me|flanker/i.test(s)) return 'Troisième ligne';
  if (/m[êe]l[ée]e|1\/2\s*m/i.test(s)) return 'Demi de mêlée';
  if (/ouverture|1\/2\s*o/i.test(s)) return 'Demi d’ouverture';
  if (/centre/i.test(s)) return 'Centre';
  if (/ailier|aili[èe]re/i.test(s)) return 'Ailier / Ailière';
  if (/trois[- ]quarts/i.test(s)) return 'Trois-quarts';
  if (/^avants?$/i.test(s)) return 'Avant';
  if (/arri[èe]re/i.test(s)) return 'Arrière';
  if (/pilier/i.test(s)) return 'Pilier';
  return stripTags(raw) || defaultLabel;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, timeoutMs = 13000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: BROWSER_HEADERS,
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, timeoutMs = 15000) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: WIKI_HEADERS });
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

/**
 * 1) Parse une page officielle LNR (/club/<slug>/effectif-staff).
 * Extrait joueurs (hors staff) + URL photo officielle cdn.lnr.fr/joueur/...
 */
function parseLnrSquadPage(html, clubSlug, clubName, sourceUrl) {
  if (!html) return { players: [], photos: [] };
  const players = [];
  const photos = [];
  const seen = new Set();

  // Ne parser que les liens <a href=".../joueur/..." class="player-block...">
  const blockRe = /<a[^>]*href="(https?:\/\/(?:top14|prod2)\.lnr\.fr\/joueur\/[^"]+)"[^>]*class="[^"]*player-block[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = blockRe.exec(html)) !== null) {
    const playerUrl = m[1];
    const inner = m[2];
    const nameM = inner.match(/<p[^>]*class="[^"]*player-block__name[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const posM = inner.match(/<p[^>]*class="[^"]*player-block__position[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const imgM = inner.match(/<img[^>]*class="[^"]*player-block__player-img[^"]*"[^>]*>/i);

    let rawName = nameM ? stripTags(nameM[1]) : '';
    if (!rawName && imgM) {
      const altM = imgM[0].match(/\balt=["']([^"']+)["']/i);
      if (altM) rawName = decodeHtml(altM[1]);
    }
    const name = formatPersonName(rawName);
    if (!name || name.length < 4 || !name.includes(' ')) continue;

    const lk = looseKey(name);
    if (seen.has(lk)) continue;
    seen.add(lk);

    const pos = posM ? normalizePositionLabel(posM[1]) : 'Joueur';

    if (imgM) {
      const srcM =
        imgM[0].match(/\bsrc=["']([^"']+)["']/i) ||
        imgM[0].match(/\bdata-src=["']([^"']+)["']/i);
      const photoUrl = srcM ? decodeHtml(srcM[1]) : '';
      if (photoUrl.startsWith('https://') && !BAD_IMAGE_RE.test(photoUrl)) {
        photos.push({ key: normalizeKey(name), url: photoUrl });
      }
    }

    players.push({
      id: `${clubSlug}-lnr-${players.length + 1}`,
      name,
      clubName,
      position: pos,
      birthDate: null,
      age: null,
      heightCm: null,
      weightKg: null,
      caps: null,
      honours: [],
      sourceUrl: playerUrl || sourceUrl,
    });
  }

  return { players, photos };
}

const JUNK_PLAYER_NAME_RE = /(?:voir sa fiche|fiches? joueurs?|voir plus|tous les|effectif)/i;
const ABBREV_PLAYER_NAME_RE = /^[A-ZÀ-Ÿ]\.\s+/;

function parseItsRugbyPlayerUrl(url) {
  const m = String(url || '').match(/\/joueurs\/([a-z0-9-]+)-(\d+)\/?$/i);
  if (!m) return { slug: '', id: '' };
  return { slug: m[1].toLowerCase(), id: m[2] };
}

function nameFromItsRugbySlug(slug) {
  const parts = String(slug || '').split('-').filter(Boolean);
  if (parts.length < 2) return '';
  return parts
    .map((p, idx) => {
      if (idx > 0 && /^(de|du|des|la|le|van|den)$/.test(p)) return p;
      if (idx > 0 && p === 'd') return 'd';
      return p[0].toUpperCase() + p.slice(1).toLowerCase();
    })
    .join(' ')
    .replace(/\bd ([A-ZÀ-Ÿ])/g, "d'$1");
}

function cleanItsRugbyName(raw, url) {
  let cleaned = formatPersonName(stripTags(raw).replace(/^voir sa fiche\s*:?\s*/i, '').trim());
  if (!cleaned || cleaned.length < 4 || !cleaned.includes(' ') || JUNK_PLAYER_NAME_RE.test(cleaned) || ABBREV_PLAYER_NAME_RE.test(cleaned)) {
    const { slug } = parseItsRugbyPlayerUrl(url);
    const fromSlug = nameFromItsRugbySlug(slug);
    if (fromSlug) cleaned = fromSlug;
  }
  if (!cleaned || cleaned.length < 4 || !cleaned.includes(' ') || JUNK_PLAYER_NAME_RE.test(cleaned) || ABBREV_PLAYER_NAME_RE.test(cleaned)) {
    return '';
  }
  return cleaned;
}

function isGenericPosition(pos) {
  return !pos || /^(joueur|joueuse|avant|trois-quarts)$/i.test(String(pos).trim());
}

function pickBetterPosition(existing, candidate) {
  if (!candidate) return existing || 'Joueuse';
  if (!existing || /^joueu(r|se)$/i.test(existing)) return candidate;
  if (isGenericPosition(existing) && !isGenericPosition(candidate)) return candidate;
  return existing;
}

function hasAccents(str) {
  return /[àâäéèêëîïôöùûüÿçœæÀÂÄÉÈÊËÎÏÔÖÙÛÜŸÇŒÆ]/.test(String(str || ''));
}

function pickBetterName(existing, candidate) {
  if (!candidate) return existing;
  if (!existing) return candidate;
  if (hasAccents(candidate) && !hasAccents(existing)) return candidate;
  if (candidate.length > existing.length && looseKey(candidate) === looseKey(existing)) return candidate;
  return existing;
}

/**
 * 2) Parse une page équipe ItsRugby (Élite 1 & Élite 2 Féminine).
 * Priorité aux cartes effectif officielles .fd-eff-row (2026-2027), puis enrichissement
 * des postes/accents via les autres blocs de <main> sans créer de doublons ni de "Voir sa fiche".
 */
function parseItsRugbyTeamSquad(html, clubSlug, clubName, sourceUrl) {
  if (!html) return [];
  const mainStart = html.indexOf('<main');
  const scope = mainStart !== -1 ? html.slice(mainStart) : html;

  const byId = new Map();
  const byLooseName = new Map();

  function upsert(playerUrl, rawName, position) {
    const cleanName = cleanItsRugbyName(rawName, playerUrl);
    if (!cleanName) return;
    const { id } = parseItsRugbyPlayerUrl(playerUrl);
    const lk = looseKey(cleanName);
    const existing = (id && byId.get(id)) || byLooseName.get(lk);
    if (existing) {
      existing.name = pickBetterName(existing.name, cleanName);
      existing.position = pickBetterPosition(existing.position, position);
      if (id && !byId.has(id)) byId.set(id, existing);
      byLooseName.set(looseKey(existing.name), existing);
      return;
    }
    const entry = {
      name: cleanName,
      position: position || 'Joueuse',
      sourceUrl: playerUrl || sourceUrl,
    };
    if (id) byId.set(id, entry);
    byLooseName.set(lk, entry);
  }

  // Passe 1 : Cartes d'effectif complet .fd-eff-row
  const cardBlocks = scope.split(/<div[^>]*class="[^"]*\bfd-eff-row\b[^"]*"/i).slice(1);
  for (const rawBlock of cardBlocks) {
    const endIdx = rawBlock.indexOf('</div>');
    const block = endIdx !== -1 ? rawBlock.slice(0, endIdx) : rawBlock.slice(0, 2200);
    const linkM = block.match(/<a[^>]*href="(https:\/\/itsrugby\.fr\/joueurs\/[^"]+)"[^>]*>/i);
    if (!linkM) continue;
    const playerUrl = linkM[1];

    const nomM =
      block.match(/class="[^"]*\bfd-tr-nom\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i) ||
      block.match(/class="[^"]*\bfd-tr-dos-nom\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i) ||
      block.match(/\baria-label=["']([^"']+)["']/i);
    const rawName = nomM ? nomM[1] : '';

    const posTextM = block.match(/class="[^"]*\bfd-tr-poste\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const posDetailM = block.match(/\bdata-pos-detail=["']([^"']*)["']/i);
    const posAttrM = block.match(/\bdata-pos=["']([^"']*)["']/i);

    let position = '';
    const detailRaw = (posTextM ? stripTags(posTextM[1]) : '') || (posDetailM ? decodeHtml(posDetailM[1]) : '');
    if (detailRaw) {
      position = normalizePositionLabel(detailRaw, 'Joueuse');
    } else if (posAttrM && posAttrM[1]) {
      const grp = posAttrM[1].toLowerCase().trim();
      if (grp === 'avants' || grp === 'avant') position = 'Avant';
      else if (grp === 'arrieres' || grp === 'arrières' || grp === 'trois-quarts') position = 'Trois-quarts';
      else position = 'Joueuse';
    } else {
      position = 'Joueuse';
    }

    upsert(playerUrl, rawName, position);
  }

  // Passe 2 : Enrichissement des noms accentués et postes précis depuis les tableaux stats de <main>
  const onlyEnrich = cardBlocks.length >= 20;
  const linkRe = /<a[^>]*href="(https:\/\/itsrugby\.fr\/joueurs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = linkRe.exec(scope)) !== null) {
    const playerUrl = m[1];
    const { id } = parseItsRugbyPlayerUrl(playerUrl);
    const rawText = stripTags(m[2]);
    if (onlyEnrich && (!id || !byId.has(id))) continue;

    const after = scope.slice(m.index + m[0].length, m.index + m[0].length + 180);
    const posM = after.match(/class="[^"]*(?:apx-me-p|pos|role)[^"]*"[^>]*>([\s\S]*?)<\//i);
    let position = posM ? normalizePositionLabel(posM[1], '') : '';
    if (!position && !onlyEnrich) {
      const textAfter = stripTags(after.slice(0, 80));
      if (/pilier|talonneur|ligne|m[êe]l[ée]e|ouverture|centre|ailier|arri[èe]re|1\/2/i.test(textAfter)) {
        position = normalizePositionLabel(textAfter.split(/[0-9]+/)[0], '');
      }
    }

    upsert(playerUrl, rawText, position);
  }

  // Déduplication finale stricte (0 doublon, 0 "Voir sa fiche", 0 nom abrégé)
  const seen = new Set();
  const players = [];
  for (const entry of byLooseName.values()) {
    const lk = looseKey(entry.name);
    if (!lk || seen.has(lk)) continue;
    if (JUNK_PLAYER_NAME_RE.test(entry.name) || ABBREV_PLAYER_NAME_RE.test(entry.name)) continue;
    seen.add(lk);
    players.push({
      id: `${clubSlug}-its-${players.length + 1}`,
      name: entry.name,
      clubName,
      position: entry.position || 'Joueuse',
      birthDate: null,
      age: null,
      heightCm: null,
      weightKg: null,
      caps: null,
      honours: [],
      sourceUrl: entry.sourceUrl || sourceUrl,
    });
  }

  return players;
}

/**
 * 3) Parse les portraits officiels du Stade Montois Rugby (/equipe-pro/effectif/joueurs.html).
 */
function parseStadeMontoisPhotos(html) {
  const photos = [];
  if (!html) return photos;
  const imgRe = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/idev_pro_player/i.test(tag)) continue;
    const srcM = tag.match(/\bsrc=["']([^"']+)["']/i);
    const altM = tag.match(/\balt=["'](?:Image de\s+)?([^"']+)["']/i);
    if (!srcM || !altM) continue;
    const url = decodeHtml(srcM[1]);
    const name = formatPersonName(altM[1]);
    if (url.startsWith('https://') && name.includes(' ')) {
      photos.push({ key: normalizeKey(name), url });
    }
  }
  return photos;
}

/**
 * Nettoie une ligne wikitext de palmarès Wikipedia FR.
 */
function cleanHonourLine(raw) {
  let s = String(raw || '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref\b[^>]*\/>/gi, '')
    .replace(/\{\{refnec\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{efn\|[\s\S]*?\}\}/gi, '')
    .replace(/\{\{nobr\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{([0-9]+)(?:er|re|e|ème)\}\}/gi, '$1e')
    .replace(/\{\{date\|([^|}]+)[^}]*\}\}/gi, '$1')
    .replace(/\{\{formatnum:([^}]+)\}\}/gi, '$1')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.;,\s]+$/, '')
    .trim();
  return s;
}

/**
 * Extrait la section == Palmarès == (hors distinctions/décorations vides) depuis le wikitext complet d'une page Wikipedia FR.
 */
function extractPalmaresFromWikitext(wikitext) {
  if (!wikitext) return [];
  const startM = wikitext.match(/==\s*Palmar[èe]s(?:\s+et\s+distinctions)?\s*==/i);
  if (!startM || startM.index === undefined) return [];

  const after = wikitext.slice(startM.index + startM[0].length);
  // S'arrêter à la prochaine section niveau 2 (== ... ==) qui n'est pas === ... ===
  const endM = after.match(/\r?\n==(?!=)\s*[^=]/);
  const sectionBody = endM && endM.index !== undefined ? after.slice(0, endM.index) : after;

  const lines = sectionBody.split(/\r?\n/);
  const items = [];
  let subContext = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Sous-titres (=== En club ===, === En équipe nationale ===, === Distinctions personnelles ===)
    const h3 = line.match(/^={3,4}\s*([^=]+?)\s*={3,4}$/);
    if (h3) {
      const lbl = cleanHonourLine(h3[1]);
      if (/d[ée]coration|statistique|r[ée]f[ée]rence|notes?/i.test(lbl)) break;
      if (/club/i.test(lbl)) subContext = 'Club';
      else if (/nationale|s[ée]lection|france/i.test(lbl)) subContext = 'Sélection';
      else if (/sept|7/i.test(lbl)) subContext = 'Rugby à 7';
      else if (/distinction|individuel/i.test(lbl)) subContext = 'Distinction';
      else subContext = '';
      continue;
    }

    if (!line.startsWith('*')) continue;
    // Ignorer les sous-puces vides ou phrases purement introductives
    const cleaned = cleanHonourLine(line.replace(/^\*+\s*/, ''));
    if (cleaned.length < 10 || cleaned.length > 260) continue;
    if (/^(en club|en [ée]quipe|rugby [àa]|voir aussi|source)/i.test(cleaned)) continue;

    const entry = subContext && !cleaned.toLowerCase().startsWith(subContext.toLowerCase())
      ? `${subContext} : ${cleaned}`
      : cleaned;
    if (!items.includes(entry)) items.push(entry);
    if (items.length >= 16) break;
  }

  return items;
}

const RUGBY_PAGE_CHECK_RE =
  /rugby|top\s*14|pro\s*d2|xv\s*de\s*france|stade|championnat de france|coupe d'europe|champions cup|challenge cup|six nations|f[ée]d[ée]ration fran[çc]aise/i;

/**
 * Récupère en lots (40 pages/requête) les vrais palmarès vérifiés sur Wikipedia FR.
 */
async function collectVerifiedWikipediaHonours(playerNames) {
  const honoursByKey = new Map();
  const uniqueNames = Array.from(new Set(playerNames.map((n) => n.trim()).filter((n) => n.includes(' '))));
  console.log(`[OVALIA HONOURS] Vérification des palmarès Wikipedia FR pour ${uniqueNames.length} joueurs/joueuses...`);

  const fetchBatch = async (requests) => {
    const BATCH = 40;
    for (let i = 0; i < requests.length; i += BATCH) {
      const batch = requests.slice(i, i + BATCH);
      const titlesParam = batch.map((r) => r.queryTitle).join('|');
      const url =
        `https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2` +
        `&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(titlesParam)}`;
      const data = await fetchJson(url, 20000);
      if (!data?.query) continue;

      const normMap = new Map();
      for (const n of data.query.normalized || []) normMap.set(n.from, n.to);
      const redirMap = new Map();
      for (const r of data.query.redirects || []) redirMap.set(r.from, r.to);

      const pageMap = new Map();
      for (const p of data.query.pages || []) {
        if (p.missing) continue;
        const wt = p.revisions?.[0]?.slots?.main?.content || '';
        if (wt) pageMap.set(p.title, wt);
      }

      for (const req of batch) {
        if (honoursByKey.has(req.key)) continue;
        let t = req.queryTitle;
        if (normMap.has(t)) t = normMap.get(t);
        if (redirMap.has(t)) t = redirMap.get(t);
        const wt = pageMap.get(t);
        if (!wt) continue;
        // Vérifier que c'est bien un article rugby (évite tout homonyme)
        if (!RUGBY_PAGE_CHECK_RE.test(wt.slice(0, 2500))) continue;
        const extracted = extractPalmaresFromWikitext(wt);
        if (extracted.length > 0) {
          honoursByKey.set(req.key, extracted);
        }
      }
      await sleep(160);
    }
  };

  // Passe 1 : noms directs
  await fetchBatch(uniqueNames.map((n) => ({ key: normalizeKey(n), queryTitle: n })));

  // Passe 2 : désambiguïsation (rugby à XV) pour les absents
  const missing = uniqueNames.filter((n) => !honoursByKey.has(normalizeKey(n)));
  await fetchBatch(missing.map((n) => ({ key: normalizeKey(n), queryTitle: `${n} (rugby à XV)` })));

  console.log(`[OVALIA HONOURS] Palmarès vérifiés récupérés : ${honoursByKey.size} joueurs/joueuses.`);
  return honoursByKey;
}

async function readFallbackNames() {
  const names = [];
  try {
    const src = await fs.readFile(SQUADS_TS_FILE, 'utf8');
    const posRe = /pilier|talonneur|talonneuse|deuxi[èe]me|troisi[èe]me|flanker|demi|ouverture|m[êe]l[ée]e|centre|ailier|aili[èe]re|arri[èe]re|joueur|joueuse/i;
    for (const line of src.split(/\r?\n/)) {
      const m = line.match(/^\s*\[\s*'([^']+)'\s*,\s*'([^']+)'/);
      if (m && posRe.test(m[2]) && !/groupe senior|école de rugby/i.test(m[1])) {
        names.push(m[1]);
      }
    }
  } catch {
    // ignore
  }
  return names;
}

export async function collectAllClubSquads() {
  // Charger l'existant pour préserver les mensurations/âges/capes déjà récupérés
  let prevClubs = {};
  try {
    const prev = JSON.parse(await fs.readFile(SQUADS_OUT, 'utf8'));
    prevClubs = prev?.clubs || {};
  } catch {
    prevClubs = {};
  }

  const prevPlayerMeta = new Map();
  for (const list of Object.values(prevClubs)) {
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      prevPlayerMeta.set(looseKey(p.name), p);
    }
  }

  const clubsMap = {};
  const discoveredPhotos = [];

  // 1) Top 14 & Pro D2 : LNR Officiel (/club/<slug>/effectif-staff)
  const lnrTargets = new Map(); // clubSlug -> { name, url }
  for (const base of ['https://top14.lnr.fr', 'https://prod2.lnr.fr']) {
    const clubsHtml = await fetchText(`${base}/clubs`, 15000);
    if (!clubsHtml) continue;
    const re = new RegExp(`href="(${base.replace(/\./g, '\\.')}/club/([a-z0-9-]+))"`, 'gi');
    let m;
    while ((m = re.exec(clubsHtml)) !== null) {
      const lnrSlug = m[2].toLowerCase();
      const mapped = LNR_SLUG_TO_CLUB[lnrSlug];
      if (mapped && !lnrTargets.has(mapped.slug)) {
        lnrTargets.set(mapped.slug, {
          name: mapped.name,
          url: `${m[1].replace(/\/$/, '')}/effectif-staff`,
        });
      }
    }
  }

  console.log(`[OVALIA SQUADS] LNR Officiel : collecte de ${lnrTargets.size} clubs Top 14 & Pro D2...`);
  for (const [slug, cfg] of lnrTargets.entries()) {
    const html = await fetchText(cfg.url, 15000);
    const { players, photos } = parseLnrSquadPage(html, slug, cfg.name, cfg.url);
    discoveredPhotos.push(...photos);

    if (players.length >= 15) {
      clubsMap[slug] = players.map((p) => {
        const meta = prevPlayerMeta.get(looseKey(p.name));
        return {
          ...p,
          birthDate: meta?.birthDate ?? null,
          age: meta?.age ?? null,
          heightCm: meta?.heightCm ?? null,
          weightKg: meta?.weightKg ?? null,
          caps: meta?.caps ?? null,
        };
      });
      console.log(`  [LNR] ${cfg.name}: ${players.length} joueurs (${photos.length} photos)`);
    } else if (prevClubs[slug]?.length) {
      clubsMap[slug] = prevClubs[slug];
      console.log(`  [LNR-REPLI] ${cfg.name}: conservé (${prevClubs[slug].length} joueurs)`);
    }
    await sleep(60);
  }

  // 2) Élite 1 & Élite 2 Féminine : ItsRugby 2026-2027 (20 clubs)
  console.log(`[OVALIA SQUADS] ItsRugby Féminin : collecte de ${ITS_WOMEN_CLUB_MAP.length} clubs Élite 1 & Élite 2...`);
  for (const wClub of ITS_WOMEN_CLUB_MAP) {
    const html = await fetchText(wClub.url, 15000);
    const itsPlayers = parseItsRugbyTeamSquad(html, wClub.slug, wClub.name, wClub.url);

    const merged = [];
    const seen = new Set();
    for (const p of itsPlayers) {
      const lk = looseKey(p.name);
      if (seen.has(lk)) continue;
      if (JUNK_PLAYER_NAME_RE.test(p.name) || ABBREV_PLAYER_NAME_RE.test(p.name)) continue;
      seen.add(lk);
      const meta = prevPlayerMeta.get(lk);
      merged.push({
        ...p,
        birthDate: meta?.birthDate ?? null,
        age: meta?.age ?? null,
        heightCm: meta?.heightCm ?? null,
        weightKg: meta?.weightKg ?? null,
        caps: meta?.caps ?? null,
      });
    }

    if (merged.length > 0) {
      clubsMap[wClub.slug] = merged;
      console.log(`  [FEM] ${wClub.name}: ${merged.length} joueuses`);
    } else if (Array.isArray(prevClubs[wClub.slug]) && prevClubs[wClub.slug].length > 0) {
      // Anti-régression réseau uniquement si la page ItsRugby est totalement inaccessible
      const cleanedPrev = prevClubs[wClub.slug].filter(
        (p) => !JUNK_PLAYER_NAME_RE.test(p.name) && !ABBREV_PLAYER_NAME_RE.test(p.name)
      );
      if (cleanedPrev.length > 0) {
        clubsMap[wClub.slug] = cleanedPrev;
        console.log(`  [FEM-REPLI] ${wClub.name}: conservé (${cleanedPrev.length} joueuses)`);
      }
    } else {
      console.log(`  [FEM --] ${wClub.name}: 0 joueuse trouvée sur ${wClub.url}`);
    }
    await sleep(100);
  }

  // 3) Nationale : conserver les effectifs existants (Stade Montois, US Carcassonne) + photos officielles Stade Montois
  for (const [slug, cfg] of Object.entries(CLUB_WIKI_FALLBACK)) {
    if (!clubsMap[slug] && Array.isArray(prevClubs[slug]) && prevClubs[slug].length > 0) {
      clubsMap[slug] = prevClubs[slug].map((p) => ({
        ...p,
        honours: Array.isArray(p.honours) ? p.honours.filter((h) => !/^club pr[ée]c[ée]dent/i.test(h)) : [],
      }));
      console.log(`  [NAT/KEEP] ${cfg.name}: ${clubsMap[slug].length} joueurs`);
    }
  }

  // Collecter les portraits officiels du Stade Montois (/equipe-pro/effectif/joueurs.html)
  const mdmHtml = await fetchText('https://www.stademontoisrugby.fr/equipe-pro/effectif/joueurs.html', 12000);
  const mdmPhotos = parseStadeMontoisPhotos(mdmHtml);
  discoveredPhotos.push(...mdmPhotos);
  console.log(`  [CLUB] Stade Montois Rugby: ${mdmPhotos.length} portraits officiels extraits.`);

  // Conserver les autres clubs présents dans prevClubs (sécurité anti-régression)
  for (const [slug, list] of Object.entries(prevClubs)) {
    if (!clubsMap[slug] && Array.isArray(list) && list.length > 0) {
      clubsMap[slug] = list.map((p) => ({
        ...p,
        honours: Array.isArray(p.honours) ? p.honours.filter((h) => !/^club pr[ée]c[ée]dent/i.test(h)) : [],
      }));
    }
  }

  // 4) Palmarès 100% vérifiés sur Wikipedia FR pour TOUS les joueurs/joueuses (clubs + France squads)
  const allNames = [];
  for (const list of Object.values(clubsMap)) {
    for (const p of list) allNames.push(p.name);
  }
  const fallbackNames = await readFallbackNames();
  allNames.push(...fallbackNames);

  const honoursByKey = await collectVerifiedWikipediaHonours(allNames);

  // Injecter les vrais palmarès vérifiés sur chaque joueur de club-squads.json
  let playersWithHonours = 0;
  let totalPlayers = 0;
  for (const list of Object.values(clubsMap)) {
    for (const p of list) {
      totalPlayers++;
      const verified = honoursByKey.get(normalizeKey(p.name));
      if (verified && verified.length > 0) {
        p.honours = verified;
        playersWithHonours++;
      } else {
        p.honours = [];
      }
    }
  }

  const honoursObj = {};
  for (const [k, v] of honoursByKey.entries()) {
    honoursObj[k] = v;
  }

  await fs.mkdir(path.dirname(SQUADS_OUT), { recursive: true });
  await Promise.all([
    fs.writeFile(
      SQUADS_OUT,
      JSON.stringify(
        {
          updatedAt: new Date().toISOString(),
          source: 'LNR officielle (Top 14/Pro D2), ItsRugby (Élite 1/2 Féminine), Stade Montois / Wikipédia FR (effectifs & palmarès vérifiés 2026-2027)',
          totalClubs: Object.keys(clubsMap).length,
          totalPlayers,
          playersWithVerifiedHonours: playersWithHonours,
          clubs: clubsMap,
        },
        null,
        2
      ),
      'utf8'
    ),
    fs.writeFile(
      HONOURS_OUT,
      JSON.stringify(
        {
          updatedAt: new Date().toISOString(),
          source: 'Wikipedia FR — Sections Palmarès vérifiées',
          matchedCount: honoursByKey.size,
          honours: honoursObj,
        },
        null,
        2
      ),
      'utf8'
    ),
  ]);

  // Fusionner les nouvelles URLs photo LNR + Stade Montois dans player-photos.json (sans écraser les portraits locaux déjà présents)
  let existingPhotos = {};
  try {
    const prevPh = JSON.parse(await fs.readFile(PHOTOS_JSON, 'utf8'));
    if (prevPh?.photos) existingPhotos = { ...prevPh.photos };
  } catch {
    existingPhotos = {};
  }
  let addedPhotoCandidates = 0;
  for (const ph of discoveredPhotos) {
    if (!existingPhotos[ph.key]) {
      existingPhotos[ph.key] = ph.url;
      addedPhotoCandidates++;
    }
  }
  await fs.writeFile(
    PHOTOS_JSON,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        source: 'Portraits locaux vérifiés (LNR officielle Top 14/Pro D2, sites officiels des clubs & Wikimedia Commons/Wikipedia CC)',
        totalPlayers,
        matchedCount: Object.keys(existingPhotos).length,
        photos: existingPhotos,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(
    `[OVALIA SQUADS] Terminé : ${totalPlayers} joueurs sur ${Object.keys(clubsMap).length} clubs | ` +
      `Palmarès vérifiés : ${playersWithHonours} fiches club (${honoursByKey.size} uniques) | ` +
      `+${addedPhotoCandidates} nouvelles URLs photo ajoutées.`
  );
}

if (process.argv[1]?.endsWith('collect-club-squads.mjs')) {
  collectAllClubSquads().catch((err) => {
    console.error('[OVALIA SQUADS] Erreur :', err);
    process.exitCode = 1;
  });
}
