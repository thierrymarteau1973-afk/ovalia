import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SQUADS_FILE = path.join(ROOT_DIR, 'src', 'data', 'squadsCatalog.ts');
const PUBLIC_OUT = path.join(ROOT_DIR, 'public', 'data', 'player-photos.json');

const HEADERS = {
  'User-Agent': 'OvaliaRugbyPWA/1.0 (https://github.com/ovalia-pwa; rugby-open-data@ovalia.local)',
  Accept: 'application/json',
};

const RUGBY_RE =
  /rugby|top\s*14|pro\s*d2|xv\s*de\s*france|stade|rochelais|bordeaux|toulon|clermont|bayonn|paloise|castres|perpignan|montois|vannes|biarritz|brive|grenoble|agen|dax|blagnac|romagnat|élite\s*1|ffr|lnr|joueur|joueuse|sportif|sportive|international|union/i;

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isWikimediaUrl(url) {
  return typeof url === 'string' && url.startsWith('https://upload.wikimedia.org/');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url, timeoutMs = 15000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: HEADERS });
      if (res.status === 429) {
        await sleep(1500);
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
 * Interroge l'API MediaWiki par lots de 40 titres (1 seule requête HTTP = 40 joueurs)
 * pour éviter tout rate-limiting 429 et récupérer les portraits libres Wikimedia.
 */
async function batchQueryWikipedia(lang, requests) {
  const results = new Map(); // originalKey -> url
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

    // Construire la carte de résolution normalized + redirects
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
      if (!isWikimediaUrl(thumb)) continue;

      const desc = String(page.description || '');
      // Si une description est présente et ne ressemble pas du tout au sport/rugby (ex: peintre, commune), ignorer
      if (desc && /commune|village|film|album|chanson|peintre|écrivain|homme politique|actrice|acteur|football/i.test(desc)) {
        continue;
      }
      if (!desc || RUGBY_RE.test(`${page.title} ${desc}`)) {
        results.set(req.playerKey, thumb);
      }
    }

    await sleep(200);
  }

  return results;
}

/**
 * Requête SPARQL Wikidata unique pour trouver les portraits P18 (Wikimedia Commons)
 * des joueurs/joueuses de rugby manquants.
 */
async function queryWikidataBatch(remainingNames) {
  const results = new Map();
  const BATCH_SIZE = 45;

  for (let i = 0; i < remainingNames.length; i += BATCH_SIZE) {
    const batch = remainingNames.slice(i, i + BATCH_SIZE);
    const values = batch
      .map((n) => `"${n.replace(/"/g, '\\"')}"@fr "${n.replace(/"/g, '\\"')}"@en`)
      .join(' ');

    const sparql = `
      SELECT ?label ?image WHERE {
        VALUES ?label { ${values} }
        ?item rdfs:label ?label .
        ?item wdt:P106 wd:Q14089670 .
        ?item wdt:P18 ?image .
      }
    `;

    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const data = await fetchJson(url, 18000);
    const bindings = data?.results?.bindings || [];

    for (const b of bindings) {
      const label = b.label?.value;
      const imgUrl = b.image?.value;
      if (!label || !imgUrl) continue;
      // Convertir Special:FilePath en miniature 320px HTTPS Wikimedia
      const fileName = decodeURIComponent(imgUrl.split('/').pop() || '');
      if (!fileName || /\.(svg|tif|tiff)$/i.test(fileName)) continue;
      const key = normalizeKey(label);
      if (!results.has(key)) {
        results.set(
          key,
          `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=320`
        );
      }
    }

    await sleep(300);
  }

  return results;
}

function extractNamesFromCatalog(sourceText) {
  const names = new Set();
  const re = /\[\s*['"]([^'"]+)['"]\s*,\s*['"][^'"]+['"]/g;
  let m;
  while ((m = re.exec(sourceText)) !== null) {
    const candidate = m[1].trim();
    if (
      candidate.length >= 4 &&
      candidate.includes(' ') &&
      !/groupe\s+senior|école\s+de\s+rugby/i.test(candidate)
    ) {
      names.add(candidate);
    }
  }
  return Array.from(names);
}

export async function collectPlayerPhotos() {
  const source = await fs.readFile(SQUADS_FILE, 'utf8');
  const names = extractNamesFromCatalog(source);

  const photos = {};
  const byKey = new Map();
  for (const name of names) {
    byKey.set(normalizeKey(name), name);
  }

  // Passe 1 : Wikipedia FR (noms directs)
  const frDirect = await batchQueryWikipedia(
    'fr',
    names.map((n) => ({ playerKey: normalizeKey(n), queryTitle: n }))
  );
  for (const [k, v] of frDirect) photos[k] = v;

  // Passe 2 : Wikipedia FR avec désambiguïsation (rugby à XV)
  const miss1 = names.filter((n) => !photos[normalizeKey(n)]);
  if (miss1.length > 0) {
    const frDisambig = await batchQueryWikipedia(
      'fr',
      miss1.map((n) => ({ playerKey: normalizeKey(n), queryTitle: `${n} (rugby à XV)` }))
    );
    for (const [k, v] of frDisambig) photos[k] = v;
  }

  // Passe 3 : Wikipedia EN (noms directs)
  const miss2 = names.filter((n) => !photos[normalizeKey(n)]);
  if (miss2.length > 0) {
    const enDirect = await batchQueryWikipedia(
      'en',
      miss2.map((n) => ({ playerKey: normalizeKey(n), queryTitle: n }))
    );
    for (const [k, v] of enDirect) photos[k] = v;
  }

  // Passe 4 : Wikipedia EN avec désambiguïsation (rugby union)
  const miss3 = names.filter((n) => !photos[normalizeKey(n)]);
  if (miss3.length > 0) {
    const enDisambig = await batchQueryWikipedia(
      'en',
      miss3.map((n) => ({ playerKey: normalizeKey(n), queryTitle: `${n} (rugby union)` }))
    );
    for (const [k, v] of enDisambig) photos[k] = v;
  }

  // Passe 5 : Wikidata SPARQL P18 (portraits Commons des joueurs/joueuses de rugby)
  const miss4 = names.filter((n) => !photos[normalizeKey(n)]);
  if (miss4.length > 0) {
    const wd = await queryWikidataBatch(miss4);
    // Résoudre les redirections Special:FilePath vers upload.wikimedia.org ou garder upload.wikimedia.org
    for (const [k, v] of wd) {
      if (!photos[k]) photos[k] = v;
    }
  }

  const matchedCount = Object.keys(photos).length;
  await fs.mkdir(path.dirname(PUBLIC_OUT), { recursive: true });
  await fs.writeFile(
    PUBLIC_OUT,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        source: 'Wikimedia / Wikipedia / Wikidata (Sources ouvertes CC)',
        totalPlayers: names.length,
        matchedCount,
        photos,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(`[OVALIA PHOTOS] Portraits open-source trouvés : ${matchedCount}/${names.length}`);
}

if (process.argv[1]?.endsWith('collect-player-photos.mjs')) {
  collectPlayerPhotos().catch((err) => {
    console.error('[OVALIA PHOTOS] Erreur :', err);
    process.exitCode = 1;
  });
}
