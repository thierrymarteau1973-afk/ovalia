import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const HEALTH_FILE = path.resolve(process.cwd(), 'public/data/feed-health.json');

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
  processEntities: false,
});

function makeStableId(prefix, url) {
  const hash = crypto.createHash('sha1').update(String(url)).digest('base64url').slice(0, 14);
  return `${prefix}-${hash}`;
}

export function stripHtml(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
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
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&hellip;/gi, '…')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateHttps(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function loadFeedHealth() {
  try {
    const raw = await fs.readFile(HEALTH_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveFeedHealth(healthMap) {
  await fs.mkdir(path.dirname(HEALTH_FILE), { recursive: true });
  await fs.writeFile(HEALTH_FILE, JSON.stringify(healthMap, null, 2), 'utf8');
}

function getUtcDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/**
 * Politique stricte de résilience RSS :
 * - En cas de coupure : relance automatique immédiate (1 fois).
 * - Si l'échec persiste : forçage automatique 3 fois dans la journée, espacé de 4 heures.
 * - Si toujours en échec après la 3e tentative : mise en attente propre et reprise le lendemain.
 */
export async function fetchWithResilience(feedDef, healthMap) {
  const now = new Date();
  const todayKey = getUtcDateKey(now);
  let state = healthMap[feedDef.id] || {
    feedId: feedDef.id,
    name: feedDef.name,
    url: feedDef.url,
    status: 'ok',
    lastSuccessAt: null,
    lastAttemptAt: null,
    retryCountToday: 0,
    retryDateKey: todayKey,
    nextRetryAt: null,
    lastError: null,
  };

  // Reprise propre le lendemain
  if (state.retryDateKey !== todayKey) {
    state = {
      ...state,
      status: 'ok',
      retryCountToday: 0,
      retryDateKey: todayKey,
      nextRetryAt: null,
    };
  }

  // En attente jusqu'au lendemain après 3 tentatives forcées échouées
  if (state.status === 'paused_until_tomorrow') {
    healthMap[feedDef.id] = state;
    return { ok: false, skipped: true, reason: 'paused_until_tomorrow', text: null };
  }

  // Respect de l'intervalle de 4 heures entre tentatives forcées
  if (state.status === 'retrying' && state.nextRetryAt && now.getTime() < new Date(state.nextRetryAt).getTime()) {
    healthMap[feedDef.id] = state;
    return { ok: false, skipped: true, reason: 'waiting_4h_window', text: null };
  }

  const doFetchOnce = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(feedDef.url, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  };

  // Tentative initiale + relance automatique immédiate en cas de coupure
  let lastErr = null;
  for (let immediateAttempt = 0; immediateAttempt < 2; immediateAttempt++) {
    try {
      const text = await doFetchOnce();
      healthMap[feedDef.id] = {
        ...state,
        url: feedDef.url,
        name: feedDef.name,
        status: 'ok',
        lastSuccessAt: new Date().toISOString(),
        lastAttemptAt: new Date().toISOString(),
        retryCountToday: 0,
        retryDateKey: todayKey,
        nextRetryAt: null,
        lastError: null,
      };
      return { ok: true, skipped: false, text };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }

  // Échec persistant après relance immédiate -> gestion des 3 tentatives espacées de 4h
  const nextRetryCount = (state.retryCountToday || 0) + 1;
  if (nextRetryCount >= 3) {
    healthMap[feedDef.id] = {
      ...state,
      url: feedDef.url,
      name: feedDef.name,
      status: 'paused_until_tomorrow',
      lastAttemptAt: new Date().toISOString(),
      retryCountToday: nextRetryCount,
      retryDateKey: todayKey,
      nextRetryAt: null,
      lastError: lastErr,
    };
  } else {
    healthMap[feedDef.id] = {
      ...state,
      url: feedDef.url,
      name: feedDef.name,
      status: 'retrying',
      lastAttemptAt: new Date().toISOString(),
      retryCountToday: nextRetryCount,
      retryDateKey: todayKey,
      nextRetryAt: new Date(Date.now() + FOUR_HOURS_MS).toISOString(),
      lastError: lastErr,
    };
  }

  return { ok: false, skipped: false, reason: lastErr, text: null };
}

export function parseRssOrAtom(xmlText, feedDef) {
  let parsed;
  try {
    parsed = xmlParser.parse(xmlText);
  } catch {
    return [];
  }
  const items = [];

  // RSS 2.0
  const rssItems = parsed?.rss?.channel?.item;
  if (rssItems) {
    const list = Array.isArray(rssItems) ? rssItems : [rssItems];
    for (const entry of list) {
      const rawLink = typeof entry.link === 'string' ? entry.link : entry.link?.['@_href'];
      const url = validateHttps(rawLink);
      const title = stripHtml(typeof entry.title === 'string' ? entry.title : String(entry.title ?? ''));
      if (!url || !title) continue;
      const summary = stripHtml(
        typeof entry.description === 'string'
          ? entry.description
          : typeof entry['content:encoded'] === 'string'
            ? entry['content:encoded']
            : ''
      ).slice(0, 420);
      const pubDate = entry.pubDate || entry['dc:date'] || new Date().toISOString();
      const parsedDate = Number.isNaN(Date.parse(pubDate))
        ? new Date().toISOString()
        : new Date(pubDate).toISOString();
      const audioUrl = validateHttps(entry.enclosure?.['@_url']);
      const imageUrl =
        validateHttps(entry['itunes:image']?.['@_href']) ||
        validateHttps(entry['media:thumbnail']?.['@_url']) ||
        validateHttps(entry['media:content']?.['@_url']);

      items.push({
        id: makeStableId(feedDef.id, url),
        title,
        summary,
        source: feedDef.name,
        url,
        publishedAt: parsedDate,
        category: feedDef.category,
        competition: feedDef.competition || 'general',
        clubSlug: feedDef.clubSlug,
        audioUrl: audioUrl || undefined,
        imageUrl: imageUrl || undefined,
        duration: typeof entry['itunes:duration'] === 'string' ? entry['itunes:duration'] : undefined,
      });
    }
    return items;
  }

  // Atom / YouTube Atom
  const atomEntries = parsed?.feed?.entry;
  if (atomEntries) {
    const list = Array.isArray(atomEntries) ? atomEntries : [atomEntries];
    for (const entry of list) {
      let rawLink = '';
      if (Array.isArray(entry.link)) {
        const alt = entry.link.find((l) => l['@_rel'] === 'alternate') || entry.link[0];
        rawLink = alt?.['@_href'] || '';
      } else if (typeof entry.link === 'object') {
        rawLink = entry.link?.['@_href'] || '';
      } else if (typeof entry.link === 'string') {
        rawLink = entry.link;
      }

      const ytVideoId = entry['yt:videoId'] || null;
      const url = validateHttps(
        ytVideoId ? `https://www.youtube.com/watch?v=${ytVideoId}` : rawLink
      );
      const title = stripHtml(typeof entry.title === 'string' ? entry.title : String(entry.title?.['#text'] ?? ''));
      if (!url || !title) continue;
      const pubDate = entry.published || entry.updated || new Date().toISOString();
      const parsedDate = Number.isNaN(Date.parse(pubDate))
        ? new Date().toISOString()
        : new Date(pubDate).toISOString();

      items.push({
        id: ytVideoId || makeStableId(feedDef.id, url),
        videoId: ytVideoId || undefined,
        title,
        summary: stripHtml(String(entry.summary ?? entry['media:group']?.['media:description'] ?? '')).slice(0, 320),
        source: feedDef.name,
        channelTitle: feedDef.name,
        url,
        watchUrl: url,
        thumbnailUrl: ytVideoId ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg` : undefined,
        publishedAt: parsedDate,
        category: feedDef.category,
        competition: feedDef.competition || 'general',
        tag: feedDef.tag,
      });
    }
  }

  return items;
}

/**
 * Résout l'identifiant officiel d'une chaîne YouTube depuis son handle @...
 * afin d'exploiter le flux Atom officiel YouTube sans consommer de quota API.
 */
export async function resolveYouTubeChannelId(handleUrl) {
  const safe = validateHttps(handleUrl);
  if (!safe) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(safe, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'fr-FR,fr;q=0.9',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const html = await res.text();
    const match =
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/) ||
      html.match(/"browseId":"(UC[a-zA-Z0-9_-]{22})"/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
