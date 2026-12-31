import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const checks = [];

function assert(condition, label) {
  if (condition) checks.push(`OK: ${label}`);
  else failures.push(`FAIL: ${label}`);
}

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

// 1) Vérification artifacts dist/
for (const rel of [
  'dist/index.html',
  'dist/manifest.webmanifest',
  'dist/sw.js',
  'dist/icons/ovalia-logo-512.png',
  'dist/icons/ovalia-logo-192.png',
  'dist/icons/ovalia-logo.svg',
  'dist/data/rss-feeds.json',
  'dist/data/breaking.json',
  'dist/data/youtube.json',
  'dist/data/sports.json',
  'dist/data/books.json',
]) {
  try {
    const st = await fs.stat(path.join(root, rel));
    assert(st.size > 0, `Artifact présent et non vide : ${rel}`);
  } catch {
    assert(false, `Artifact manquant : ${rel}`);
  }
}

// 2) Sécurité statique du code source : interdiction absolue innerHTML / dangerouslySetInnerHTML
const srcFiles = await walk(path.join(root, 'src'));
for (const file of srcFiles) {
  const content = await fs.readFile(file, 'utf8');
  assert(!/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(content), `Zéro innerHTML brut dans ${path.relative(root, file)}`);
}

// 3) Vérification CSP et Referrer-Policy dans dist/index.html
const indexHtml = await fs.readFile(path.join(root, 'dist/index.html'), 'utf8');
assert(indexHtml.includes('Content-Security-Policy'), 'En-tête CSP présent dans dist/index.html');
assert(indexHtml.includes('strict-origin-when-cross-origin'), 'Referrer-Policy strict présent');

// 4) Onglet compteur aéroport : ne jamais afficher le mot "Statistiques"
const splitFlap = await fs.readFile(path.join(root, 'src/components/SplitFlapCounter.tsx'), 'utf8');
const splitFlapCodeOnly = splitFlap.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert(!/Statistiques/i.test(splitFlapCodeOnly), 'Onglet SplitFlapCounter sans le mot « Statistiques »');

// 5) Intégrité des données réelles collectées (100% https://, 100% vignettes YouTube)
const rss = JSON.parse(await fs.readFile(path.join(root, 'dist/data/rss-feeds.json'), 'utf8'));
assert(rss.articles.length > 0, `Articles RSS réels présents (${rss.articles.length})`);
assert(
  rss.articles.every((a) => typeof a.url === 'string' && a.url.startsWith('https://')),
  '100% des liens RSS commencent strictement par https://'
);

const yt = JSON.parse(await fs.readFile(path.join(root, 'dist/data/youtube.json'), 'utf8'));
assert(yt.videos.length > 0, `Vidéos YouTube officielles présentes (${yt.videos.length})`);
assert(
  yt.videos.every(
    (v) =>
      /^[a-zA-Z0-9_-]{11}$/.test(v.videoId) &&
      v.thumbnailUrl.startsWith('https://i.ytimg.com/vi/') &&
      v.watchUrl.startsWith('https://www.youtube.com/watch?v=')
  ),
  '100% des vidéos YouTube ont une miniature i.ytimg.com valide et un lien https://'
);

const books = JSON.parse(await fs.readFile(path.join(root, 'dist/data/books.json'), 'utf8'));
assert(books.books.length > 0, `Livres Bibliothèque Rugby réels présents (${books.books.length})`);
assert(
  books.books.every((b) => typeof b.infoUrl === 'string' && b.infoUrl.startsWith('https://')),
  '100% des liens Bibliothèque Rugby commencent strictement par https://'
);

const sports = JSON.parse(await fs.readFile(path.join(root, 'dist/data/sports.json'), 'utf8'));
assert(
  (sports.competitions?.top14?.standings?.length || 0) === 14,
  `Classement Top 14 réel présent (${sports.competitions?.top14?.standings?.length || 0} clubs)`
);

console.log(`Vérifications réussies : ${checks.length}`);
if (failures.length > 0) {
  console.error('Échecs détectés :\n' + failures.join('\n'));
  process.exit(1);
} else {
  console.log('TOUTES LES VÉRIFICATIONS DE PRODUCTION ET SÉCURITÉ SONT PASSÉES (0 échec).');
}
