import fs from 'node:fs/promises';
import path from 'node:path';
import { stripHtml, validateHttps } from './rss-engine.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

/**
 * Collecte de livres réels sur le rugby via Open Library API et Google Books Public API
 * (biographies, histoire, tactique, culture ovale et nouvelles sorties).
 */
export async function collectRugbyBooks() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const books = [];
  const seenKeys = new Set();

  // 1) Google Books API publique (français, tri par nouveautés + pertinence rugby)
  const googleQueries = [
    'https://www.googleapis.com/books/v1/volumes?q=rugby+france&langRestrict=fr&orderBy=newest&maxResults=16',
    'https://www.googleapis.com/books/v1/volumes?q=intitle:rugby&langRestrict=fr&orderBy=relevance&maxResults=16',
  ];

  for (const endpoint of googleQueries) {
    try {
      const res = await fetch(endpoint, { headers: { 'User-Agent': 'OVALIA-PWA/1.0' } });
      if (!res.ok) continue;
      const json = await res.json();
      for (const item of json.items || []) {
        const info = item.volumeInfo || {};
        const title = stripHtml(info.title || '');
        const authors = Array.isArray(info.authors) ? info.authors.map(stripHtml).join(', ') : '';
        const infoUrl = validateHttps(info.infoLink || info.canonicalVolumeLink || info.previewLink);
        if (!title || !infoUrl) continue;

        const key = `${title.toLowerCase()}|${authors.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const rawCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
        const coverUrl = validateHttps(rawCover.replace(/^http:\/\//i, 'https://')) || undefined;

        books.push({
          id: `gbooks-${item.id}`,
          title,
          author: authors || 'Auteur non renseigné',
          publisher: stripHtml(info.publisher || '') || 'Éditeur non renseigné',
          publishedDate: stripHtml(info.publishedDate || '') || 'Date non renseignée',
          summary:
            stripHtml(info.description || '').slice(0, 420) ||
            'Résumé non disponible auprès de la source éditeur.',
          coverUrl,
          infoUrl,
          sourceLabel: 'Google Books / Éditeur',
          category: Array.isArray(info.categories) && info.categories[0] ? stripHtml(info.categories[0]) : 'Culture Rugby',
        });
      }
    } catch {
      // Poursuit sur Open Library si quota temporaire atteint
    }
  }

  // 2) Open Library API publique (catalogue francophone rugby)
  try {
    const olRes = await fetch(
      'https://openlibrary.org/search.json?q=rugby&language=fre&sort=new&limit=24',
      { headers: { 'User-Agent': 'OVALIA-PWA/1.0' } }
    );
    if (olRes.ok) {
      const olJson = await olRes.json();
      for (const doc of olJson.docs || []) {
        const title = stripHtml(doc.title || '');
        const author = Array.isArray(doc.author_name) ? doc.author_name.map(stripHtml).join(', ') : '';
        const workKey = typeof doc.key === 'string' ? doc.key : '';
        const infoUrl = validateHttps(workKey ? `https://openlibrary.org${workKey}` : '');
        if (!title || !infoUrl) continue;

        const key = `${title.toLowerCase()}|${author.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const coverId = doc.cover_i;
        const coverUrl = coverId
          ? `https://covers.openlibrary.org/b/id/${encodeURIComponent(String(coverId))}-M.jpg`
          : undefined;

        books.push({
          id: `ol-${workKey.replace(/[^a-zA-Z0-9]/g, '')}`,
          title,
          author: author || 'Auteur non renseigné',
          publisher:
            Array.isArray(doc.publisher) && doc.publisher[0]
              ? stripHtml(doc.publisher[0])
              : 'Éditeur non renseigné',
          publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : 'Date non renseignée',
          summary:
            Array.isArray(doc.subject) && doc.subject.length > 0
              ? `Ouvrage référencé sur Open Library — Thèmes : ${doc.subject.slice(0, 5).map(stripHtml).join(', ')}.`
              : 'Résumé non disponible auprès de la source Open Library.',
          coverUrl,
          infoUrl,
          sourceLabel: 'Open Library',
          category: 'Bibliothèque Rugby',
        });
      }
    }
  } catch {
    // Non bloquant
  }

  // Tri par année de parution décroissante quand disponible
  books.sort((a, b) => {
    const ya = parseInt(a.publishedDate.slice(0, 4), 10) || 0;
    const yb = parseInt(b.publishedDate.slice(0, 4), 10) || 0;
    return yb - ya;
  });

  await fs.writeFile(
    path.join(DATA_DIR, 'books.json'),
    JSON.stringify({ updatedAt: new Date().toISOString(), books: books.slice(0, 40) }, null, 2),
    'utf8'
  );
  console.log(`[OVALIA BOOKS] Livres rugby vérifiés collectés: ${Math.min(40, books.length)}`);
}

if (process.argv[1]?.endsWith('collect-books.mjs')) {
  collectRugbyBooks().catch((err) => {
    console.error('[OVALIA BOOKS] Erreur:', err);
    process.exitCode = 1;
  });
}
