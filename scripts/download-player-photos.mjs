import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PHOTOS_JSON = path.join(ROOT_DIR, 'public', 'data', 'player-photos.json');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'images', 'players');

const HEADERS = {
  'User-Agent': 'OvaliaRugbyPWA/1.0 (https://github.com/ovalia-pwa; local-portrait-cache)',
  Accept: 'image/jpeg,image/png,image/webp,image/*,*/*;q=0.8',
};

function slugifyKey(key) {
  return String(key || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function detectImageExt(buf) {
  if (!buf || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return '.webp';
  }
  return null;
}

/**
 * Résout en lots les noms de fichiers Commons (Special:FilePath/...) vers leurs URLs directes
 * upload.wikimedia.org 320px via l'API MediaWiki (évite les 302 + 429 sur Special:FilePath).
 */
async function resolveDirectThumbUrls(entries) {
  const resolved = new Map(); // playerKey -> direct upload.wikimedia.org url
  const commonsItems = [];

  for (const [key, rawUrl] of entries) {
    if (typeof rawUrl !== 'string') continue;
    if (rawUrl.startsWith('./images/players/')) {
      resolved.set(key, rawUrl);
      continue;
    }
    if (rawUrl.startsWith('https://upload.wikimedia.org/')) {
      resolved.set(key, rawUrl);
      continue;
    }
    const m = rawUrl.match(/Special:FilePath\/([^?]+)/i);
    if (m) {
      const fileTitle = `File:${decodeURIComponent(m[1]).replace(/_/g, ' ')}`;
      commonsItems.push({ key, fileTitle, fallbackUrl: rawUrl });
    }
  }

  const BATCH = 40;
  for (let i = 0; i < commonsItems.length; i += BATCH) {
    const batch = commonsItems.slice(i, i + BATCH);
    const titles = batch.map((b) => b.fileTitle).join('|');
    const apiUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2` +
      `&redirects=1&prop=imageinfo&iiprop=url&iiurlwidth=320&titles=${encodeURIComponent(titles)}`;

    try {
      const res = await fetch(apiUrl, { headers: { ...HEADERS, Accept: 'application/json' } });
      if (res.ok) {
        const json = await res.json();
        const normMap = new Map();
        for (const n of json?.query?.normalized || []) normMap.set(n.from, n.to);
        const redirMap = new Map();
        for (const r of json?.query?.redirects || []) redirMap.set(r.from, r.to);
        const pageMap = new Map();
        for (const p of json?.query?.pages || []) {
          const info = p?.imageinfo?.[0];
          const url = info?.thumburl || info?.url;
          if (url && url.startsWith('https://upload.wikimedia.org/')) {
            pageMap.set(p.title, url);
          }
        }
        for (const item of batch) {
          let t = item.fileTitle;
          if (normMap.has(t)) t = normMap.get(t);
          if (redirMap.has(t)) t = redirMap.get(t);
          const direct = pageMap.get(t);
          resolved.set(item.key, direct || item.fallbackUrl);
        }
      } else {
        for (const item of batch) resolved.set(item.key, item.fallbackUrl);
      }
    } catch {
      for (const item of batch) resolved.set(item.key, item.fallbackUrl);
    }
    await sleep(250);
  }

  return resolved;
}

async function downloadImageWithRetry(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, { signal: controller.signal, redirect: 'follow', headers: HEADERS });
      if (res.status === 429 || res.status === 503) {
        const waitMs = 1500 * (attempt + 1);
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      const ext = detectImageExt(buf);
      if (!ext || buf.length < 1500) return null;
      return { buf, ext };
    } catch {
      await sleep(800 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

export async function downloadAllPlayerPhotosLocally() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const raw = JSON.parse(await fs.readFile(PHOTOS_JSON, 'utf8'));
  const entries = Object.entries(raw.photos || {});

  console.log(`[OVALIA PORTRAITS] Résolution des URLs directes pour ${entries.length} joueurs...`);
  const resolvedMap = await resolveDirectThumbUrls(entries);

  const localPhotos = {};
  let okCount = 0;
  let cachedCount = 0;
  let failCount = 0;

  const list = Array.from(resolvedMap.entries());
  let idx = 0;
  const CONCURRENCY = 3;

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const [playerKey, url] = list[i];
      const slug = slugifyKey(playerKey);
      if (!slug) continue;

      let existingRel = null;
      for (const ext of ['.jpg', '.png', '.webp']) {
        const candidate = path.join(OUT_DIR, `${slug}${ext}`);
        try {
          const st = await fs.stat(candidate);
          if (st.size > 1500) {
            existingRel = `./images/players/${slug}${ext}`;
            break;
          }
        } catch {
          // pas encore présent
        }
      }

      if (existingRel) {
        localPhotos[playerKey] = existingRel;
        okCount++;
        cachedCount++;
        continue;
      }

      if (!url || !url.startsWith('https://')) {
        failCount++;
        continue;
      }

      const downloaded = await downloadImageWithRetry(url);
      if (downloaded) {
        const fileName = `${slug}${downloaded.ext}`;
        await fs.writeFile(path.join(OUT_DIR, fileName), downloaded.buf);
        localPhotos[playerKey] = `./images/players/${fileName}`;
        okCount++;
      } else {
        failCount++;
      }

      await sleep(120);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  await fs.writeFile(
    PHOTOS_JSON,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        source: 'Portraits locaux vérifiés (Wikimedia Commons / Wikipedia CC — hébergés localement, zéro 429)',
        totalPlayers: raw.totalPlayers || entries.length,
        matchedCount: okCount,
        photos: localPhotos,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(
    `[OVALIA PORTRAITS] Terminé : ${okCount} portraits locaux prêts (${cachedCount} déjà en cache, ${failCount} non récupérés).`
  );
}

if (process.argv[1]?.endsWith('download-player-photos.mjs')) {
  downloadAllPlayerPhotosLocally().catch((err) => {
    console.error('[OVALIA PORTRAITS] Erreur :', err);
    process.exitCode = 1;
  });
}
