import fs from 'node:fs/promises';
import path from 'node:path';
import { fetchWithResilience, loadFeedHealth, parseRssOrAtom, saveFeedHealth } from './rss-engine.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

// Veille Breaking News indépendante du cycle 2h (détection rapide des dépêches presse)
const BREAKING_FEEDS = [
  { id: 'breaking-rugbyrama', name: 'Rugbyrama', url: 'https://www.rugbyrama.fr/rss.xml', category: 'breaking' },
  { id: 'breaking-lequipe', name: "L'Équipe Rugby", url: 'https://dwh.lequipe.fr/api/edito/rss?path=/Rugby/', category: 'breaking' },
  { id: 'breaking-rmc', name: 'RMC Sport Rugby', url: 'https://rmcsport.bfmtv.com/rss/rugby/', category: 'breaking' },
  { id: 'breaking-ladepeche', name: 'La Dépêche Rugby XV', url: 'https://www.ladepeche.fr/sport/rugby-xv/rss.xml', category: 'breaking' },
  { id: 'breaking-franceinfo', name: 'Franceinfo Rugby', url: 'https://www.francetvinfo.fr/sports/rugby.rss', category: 'breaking' },
];

export async function collectBreakingNews() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const healthMap = await loadFeedHealth();
  const collected = [];

  for (const feed of BREAKING_FEEDS) {
    const res = await fetchWithResilience(feed, healthMap);
    if (res.ok && res.text) {
      const items = parseRssOrAtom(res.text, feed).slice(0, 8);
      collected.push(...items);
    }
  }

  const seen = new Set();
  const items = collected
    .filter((i) => {
      if (seen.has(i.url)) return false;
      seen.add(i.url);
      return true;
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 20)
    .map((a) => ({
      id: a.id,
      title: a.title,
      summary: a.summary || '',
      source: a.source,
      url: a.url,
      publishedAt: a.publishedAt,
    }));

  await Promise.all([
    fs.writeFile(
      path.join(DATA_DIR, 'breaking.json'),
      JSON.stringify({ updatedAt: new Date().toISOString(), items }, null, 2),
      'utf8'
    ),
    saveFeedHealth(healthMap),
  ]);

  console.log(`[OVALIA BREAKING] Dépêches vérifiées: ${items.length}`);
}

if (process.argv[1]?.endsWith('collect-breaking.mjs')) {
  collectBreakingNews().catch((err) => {
    console.error('[OVALIA BREAKING] Erreur:', err);
    process.exitCode = 1;
  });
}
