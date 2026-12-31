import fs from 'node:fs/promises';
import path from 'node:path';
import {
  fetchWithResilience,
  loadFeedHealth,
  parseRssOrAtom,
  resolveYouTubeChannelId,
  saveFeedHealth,
} from './rss-engine.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

// Sources RSS réelles et vérifiées de la presse rugby française, régionale, LNR/FFR et podcasts
export const RSS_FEEDS = [
  { id: 'rugbyrama', name: 'Rugbyrama', url: 'https://www.rugbyrama.fr/rss.xml', category: 'presse', competition: 'general' },
  { id: 'lequipe-rugby', name: "L'Équipe Rugby", url: 'https://dwh.lequipe.fr/api/edito/rss?path=/Rugby/', category: 'presse', competition: 'general' },
  { id: 'rmc-rugby', name: 'RMC Sport Rugby', url: 'https://rmcsport.bfmtv.com/rss/rugby/', category: 'presse', competition: 'general' },
  { id: 'ladepeche-rugby', name: 'La Dépêche Rugby XV', url: 'https://www.ladepeche.fr/sport/rugby-xv/rss.xml', category: 'presse-regionale', competition: 'general' },
  { id: 'franceinfo-rugby', name: 'Franceinfo Rugby', url: 'https://www.francetvinfo.fr/sports/rugby.rss', category: 'presse', competition: 'general' },
  { id: 'quinzemondial', name: 'Quinze Mondial', url: 'https://www.quinzemondial.com/rss/all', category: 'presse', competition: 'general' },
  { id: 'sudouest-rugby', name: 'Sud Ouest Rugby', url: 'https://www.sudouest.fr/sport/rugby/rss.xml', category: 'presse-regionale', competition: 'general' },
  { id: 'sudouest-landes', name: 'Sud Ouest Landes', url: 'https://www.sudouest.fr/landes/rss.xml', category: 'presse-locale', competition: 'general', clubSlug: 'stade-montois' },
];

// Podcasts audio/radio rugby réels (flux vérifiés + découverte dynamique annuaire Apple Podcasts FR)
export const PODCAST_RSS_FEEDS = [
  { id: 'podcast-french-rugby', name: 'Le French Rugby Podcast', url: 'https://feeds.acast.com/public/shows/le-french-rugby-podcast', category: 'podcast-audio' },
  { id: 'podcast-canal-rugby-club', name: 'CANAL Rugby Club', url: 'https://feeds.acast.com/public/shows/canal-rugby-club', category: 'podcast-audio' },
];

async function discoverFrenchRugbyPodcastFeeds() {
  try {
    const res = await fetch(
      'https://itunes.apple.com/search?term=rugby&country=FR&media=podcast&entity=podcast&limit=10',
      { headers: { 'User-Agent': 'OVALIA-PWA-Collector/1.0' } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const out = [];
    for (const r of json.results || []) {
      if (typeof r.feedUrl === 'string' && r.feedUrl.startsWith('https://')) {
        out.push({
          id: `podcast-itunes-${r.collectionId}`,
          name: r.collectionName || 'Podcast Rugby',
          url: r.feedUrl,
          category: 'podcast-audio',
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

// Chaînes YouTube officielles rugby (résolution automatique des channel_id -> flux Atom gratuits 100% vignettes)
export const YOUTUBE_CHANNELS = [
  { id: 'yt-top14', name: 'TOP 14 - Officiel', handleUrl: 'https://www.youtube.com/@top14', category: 'resume', tag: 'top14' },
  { id: 'yt-prod2', name: 'PRO D2 - Officiel', handleUrl: 'https://www.youtube.com/@PROD2', category: 'resume', tag: 'prod2' },
  { id: 'yt-france-rugby', name: 'France Rugby (FFR)', handleUrl: 'https://www.youtube.com/@FranceRugby', category: 'france', tag: 'france' },
  { id: 'yt-rugby-confidential', name: 'Rugby Confidential', handleUrl: 'https://www.youtube.com/@RugbyConfidential', category: 'podcast-video', tag: 'podcast' },
  { id: 'yt-epcr', name: 'Investec Champions Cup & EPCR', handleUrl: 'https://www.youtube.com/@InvestecChampionsCup', category: 'europe', tag: 'europe' },
  { id: 'yt-canal-rugby', name: 'CANAL+ Rugby', handleUrl: 'https://www.youtube.com/@CanalPlusSport', category: 'podcast-video', tag: 'canal' },
  { id: 'yt-stade-toulousain', name: 'Stade Toulousain Officiel', handleUrl: 'https://www.youtube.com/@stadetoulousain', category: 'club', tag: 'stade-toulousain' },
  { id: 'yt-ubb', name: 'Union Bordeaux Bègles', handleUrl: 'https://www.youtube.com/@UBBrugby', category: 'club', tag: 'ubb' },
  { id: 'yt-stade-rochelais', name: 'Stade Rochelais Officiel', handleUrl: 'https://www.youtube.com/@staderochelais', category: 'club', tag: 'stade-rochelais' },
  { id: 'yt-stade-montois', name: 'Stade Montois Rugby', handleUrl: 'https://www.youtube.com/@StadeMontoisRugbyPro', category: 'club', tag: 'stade-montois' },
];

function classifyArticle(article) {
  const haystack = `${article.title} ${article.summary || ''}`.toLowerCase();
  const tags = new Set();

  if (/\btop\s?14\b/.test(haystack)) tags.add('top14');
  if (/\bpro\s?d2\b/.test(haystack)) tags.add('prod2');
  if (/élite\s?1|elite\s?1|axxa|féminin|feminin|rugby féminin/.test(haystack)) tags.add('elite1');
  if (/élite\s?2|elite\s?2/.test(haystack)) tags.add('elite2');
  if (/champions\s?cup|challenge\s?cup|coupe d'europe|epcr/.test(haystack)) tags.add('europe');
  if (/xv de france|bleus|bleues|six nations|6 nations|france u20|ffr|galthié|fabien galthié/.test(haystack)) {
    tags.add('france');
  }
  if (/transfert|recrue|recrutement|signature|prolongation|officiel.*signe|rejoint|quitte/.test(haystack)) {
    tags.add('transferts');
  }
  if (/bless|infirmerie|forfait|commotion|commission de discipline|suspend|suspension|carton rouge/.test(haystack)) {
    tags.add('infirmerie-discipline');
  }
  if (/stade montois|mont-de-marsan|montois/.test(haystack)) tags.add('stade-montois');
  if (/saint-sever|sass\b/.test(haystack)) tags.add('sass-saint-sever');

  return {
    ...article,
    tags: Array.from(tags),
  };
}

export async function collectAllFeeds() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const healthMap = await loadFeedHealth();

  // 1) Collecte RSS Presse / Régional / Transferts
  const allArticles = [];
  for (const feed of RSS_FEEDS) {
    const res = await fetchWithResilience(feed, healthMap);
    if (res.ok && res.text) {
      const items = parseRssOrAtom(res.text, feed).map(classifyArticle);
      allArticles.push(...items);
    }
  }

  // Déduplication par URL et tri anti-chronologique
  const seenUrls = new Set();
  const dedupedArticles = allArticles
    .filter((a) => {
      if (seenUrls.has(a.url)) return false;
      seenUrls.add(a.url);
      return true;
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 220);

  // 2) Collecte Podcasts Audio RSS (flux vérifiés + annuaire public podcasts FR)
  const discoveredPodcasts = await discoverFrenchRugbyPodcastFeeds();
  const seenPodUrls = new Set();
  const allPodcastFeeds = [...PODCAST_RSS_FEEDS, ...discoveredPodcasts].filter((p) => {
    if (seenPodUrls.has(p.url)) return false;
    seenPodUrls.add(p.url);
    return true;
  });

  const audioPodcasts = [];
  for (const feed of allPodcastFeeds) {
    const res = await fetchWithResilience(feed, healthMap);
    if (res.ok && res.text) {
      const items = parseRssOrAtom(res.text, feed).slice(0, 5);
      for (const it of items) {
        audioPodcasts.push({
          id: it.id,
          title: it.title,
          showName: feed.name,
          description: it.summary,
          publishedAt: it.publishedAt,
          audioUrl: it.audioUrl,
          episodeUrl: it.url || it.audioUrl,
          imageUrl: it.imageUrl,
          duration: it.duration,
        });
      }
    }
  }
  audioPodcasts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  // 3) Collecte YouTube via flux Atom officiels (100% vignettes)
  const youtubeVideos = [];
  for (const ch of YOUTUBE_CHANNELS) {
    const channelId = await resolveYouTubeChannelId(ch.handleUrl);
    if (!channelId) continue;
    const atomFeed = {
      id: ch.id,
      name: ch.name,
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
      category: ch.category,
      tag: ch.tag,
    };
    const res = await fetchWithResilience(atomFeed, healthMap);
    if (res.ok && res.text) {
      const parsed = parseRssOrAtom(res.text, atomFeed).slice(0, 10);
      for (const v of parsed) {
        if (!v.videoId) continue;
        if (ch.id === 'yt-canal-rugby' && !/rugby|top\s?14|pro\s?d2|canal rugby club|late rugby|xv|essai/i.test(v.title)) {
          continue;
        }
        youtubeVideos.push({
          videoId: v.videoId,
          title: v.title,
          channelTitle: ch.name,
          publishedAt: v.publishedAt,
          thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
          watchUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
          category: ch.category,
          tag: ch.tag,
        });
      }
    }
  }
  youtubeVideos.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  // 4) Breaking News (dépêches les plus récentes de la presse rugby)
  const breakingItems = dedupedArticles.slice(0, 20).map((a) => ({
    id: a.id,
    title: a.title,
    summary: a.summary || '',
    source: a.source,
    url: a.url,
    publishedAt: a.publishedAt,
  }));

  const nowIso = new Date().toISOString();

  await Promise.all([
    fs.writeFile(
      path.join(DATA_DIR, 'rss-feeds.json'),
      JSON.stringify({ updatedAt: nowIso, articles: dedupedArticles }, null, 2),
      'utf8'
    ),
    fs.writeFile(
      path.join(DATA_DIR, 'podcasts.json'),
      JSON.stringify({ updatedAt: nowIso, audio: audioPodcasts.slice(0, 30) }, null, 2),
      'utf8'
    ),
    fs.writeFile(
      path.join(DATA_DIR, 'youtube.json'),
      JSON.stringify({ updatedAt: nowIso, videos: youtubeVideos }, null, 2),
      'utf8'
    ),
    fs.writeFile(
      path.join(DATA_DIR, 'breaking.json'),
      JSON.stringify({ updatedAt: nowIso, items: breakingItems }, null, 2),
      'utf8'
    ),
    saveFeedHealth(healthMap),
  ]);

  console.log(
    `[OVALIA RSS] Articles: ${dedupedArticles.length} | Podcasts audio: ${audioPodcasts.length} | Vidéos YouTube: ${youtubeVideos.length}`
  );
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('collect-feeds.mjs')) {
  collectAllFeeds().catch((err) => {
    console.error('[OVALIA RSS] Erreur:', err);
    process.exitCode = 1;
  });
}
