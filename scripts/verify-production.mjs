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
const top14Rows = sports.competitions?.top14?.standings || [];
assert(
  top14Rows.length === 14 && top14Rows.some((r) => (r.won || 0) > 0 || (r.lost || 0) > 0),
  `Classement Top 14 2026-2027 réel présent (${top14Rows.length} clubs avec V/N/D)`
);
const prod2Rows = sports.competitions?.prod2?.standings || [];
assert(
  prod2Rows.length === 16 && prod2Rows.some((r) => (r.won || 0) > 0 || (r.lost || 0) > 0),
  `Classement Pro D2 réel présent (${prod2Rows.length} clubs avec V/N/D)`
);
const elite1Rows = sports.competitions?.elite1?.standings || [];
const elite2Rows = sports.competitions?.elite2?.standings || [];
assert(elite1Rows.length > 0, `Classement Élite 1 Féminine présent (${elite1Rows.length} clubs)`);
assert(elite2Rows.length > 0, `Classement Élite 2 Féminine présent (${elite2Rows.length} clubs)`);

const ccRows = sports.competitions?.['champions-cup']?.standings || [];
const chRows = sports.competitions?.['challenge-cup']?.standings || [];
assert(
  ccRows.length > 0 && ccRows.every((r) => Boolean(r.pool)),
  `Classements Champions Cup par poules présents (${ccRows.length} clubs)`
);
assert(
  chRows.length > 0 && chRows.every((r) => Boolean(r.pool)),
  `Classements Challenge Cup par poules présents (${chRows.length} clubs)`
);

assert(
  (sports.france?.['xv-masculin']?.sixNationsStandings?.length || 0) === 6 &&
    (sports.france?.['xv-feminin']?.sixNationsStandings?.length || 0) === 6 &&
    (sports.france?.['france-u20']?.sixNationsStandings?.length || 0) === 6,
  'Classements 6 Nations Masculin, Féminin et U20 présents (6 équipes chacun)'
);

// 6) Intégrité des portraits locaux player-photos.json
const photosJson = JSON.parse(await fs.readFile(path.join(root, 'dist/data/player-photos.json'), 'utf8'));
const localPhotoEntries = Object.entries(photosJson.photos || {});
let brokenPhotos = 0;
for (const [, relPath] of localPhotoEntries) {
  if (typeof relPath === 'string' && relPath.startsWith('./images/players/')) {
    try {
      const st = await fs.stat(path.join(root, 'dist', relPath.slice(2)));
      if (st.size < 1500) brokenPhotos++;
    } catch {
      brokenPhotos++;
    }
  }
}
assert(
  localPhotoEntries.length > 0 && brokenPhotos === 0,
  `Portraits joueurs locaux intègres (${localPhotoEntries.length} référencés, ${brokenPhotos} cassé(s))`
);

// 7) Intégrité des effectifs clubs et des palmarès vérifiés
const squadsJson = JSON.parse(await fs.readFile(path.join(root, 'dist/data/club-squads.json'), 'utf8'));
const squadClubCount = Object.keys(squadsJson.clubs || {}).length;
const totalSquadPlayers = squadsJson.totalPlayers || 0;
assert(
  squadClubCount >= 50 && totalSquadPlayers >= 2000,
  `Effectifs clubs 2026-2027 chargés (${squadClubCount} clubs, ${totalSquadPlayers} joueurs/joueuses)`
);

const junkNameRe = /(?:voir sa fiche|fiche joueur|effectif)/i;
const abbrevNameRe = /^[A-ZÀ-Ÿ]\.\s+/;
let junkNames = 0;
let abbrevNames = 0;
let duplicateNames = 0;
for (const list of Object.values(squadsJson.clubs || {})) {
  if (!Array.isArray(list)) continue;
  const seenInClub = new Set();
  for (const p of list) {
    const nm = String(p?.name || '').trim();
    if (junkNameRe.test(nm)) junkNames++;
    if (abbrevNameRe.test(nm)) abbrevNames++;
    const key = nm
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[-'’]+/g, ' ')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (seenInClub.has(key)) duplicateNames++;
    else seenInClub.add(key);
  }
}
assert(junkNames === 0, `Zéro entrée parasite « Voir sa fiche / effectif » (${junkNames})`);
assert(abbrevNames === 0, `Zéro nom abrégé « X. Nom » (${abbrevNames})`);
assert(duplicateNames === 0, `Zéro doublon de nom au sein d’un même club (${duplicateNames})`);

const feminineClubs = [
  'stade-toulousain-feminin', 'asm-romagnat', 'stade-bordelais-feminin', 'montpellier-feminin',
  'blagnac-feminin', 'rc-tpm-feminin', 'ac-bobigny-93', 'fc-grenoble-amazones',
  'stade-rochelais-feminin', 'lou-rugby-feminin', 'racing-cf-feminin', 'stade-villeneuvois',
  'lons-section-paloise', 'stade-rennais-rugby', 'colomiers-feminin', 'valkyries-normandie',
  'as-bayonnaise-feminin', 'ca-brive-feminin', 'stade-francais-pink-rockets', 'nancy-seichamps-feminin',
];
const incompleteFem = feminineClubs.filter((slug) => (squadsJson.clubs?.[slug]?.length || 0) < 25);
assert(
  incompleteFem.length === 0,
  `Tous les 20 clubs Élite 1 & Élite 2 ont un effectif complet (>= 25 joueuses)${incompleteFem.length ? ' — incomplet : ' + incompleteFem.join(', ') : ''}`
);

const honoursJson = JSON.parse(await fs.readFile(path.join(root, 'dist/data/player-honours.json'), 'utf8'));
assert(
  Object.keys(honoursJson.honours || {}).length > 200,
  `Palmarès vérifiés Wikipédia FR présents (${Object.keys(honoursJson.honours || {}).length} joueurs/joueuses)`
);

// 8) Présence du module Quiz (/20) dans Troisième mi-temps
for (const quizRel of ['src/data/quizCatalog.ts', 'src/components/QuizPanel.tsx']) {
  try {
    const st = await fs.stat(path.join(root, quizRel));
    assert(st.size > 0, `Module Quiz (/20) présent : ${quizRel}`);
  } catch {
    assert(false, `Module Quiz (/20) manquant : ${quizRel}`);
  }
}

// 9) Compatibilité PWA Mobile Portrait (orientation libre, safe-area iOS/Android, navigation basse)
const manifestJson = JSON.parse(await fs.readFile(path.join(root, 'dist/manifest.webmanifest'), 'utf8'));
assert(
  manifestJson.orientation === 'portrait',
  `Manifest PWA configuré en mode portrait mobile (orientation: ${manifestJson.orientation})`
);
assert(
  indexHtml.includes('manifest.webmanifest?v=17'),
  'URL de manifeste cache-busted (manifest.webmanifest?v=17) présente dans dist/index.html'
);
assert(
  indexHtml.includes('viewport-fit=cover') && indexHtml.includes('apple-mobile-web-app-capable'),
  'Balises mobile portrait & encoches (viewport-fit=cover, apple-mobile-web-app-capable) présentes'
);
try {
  const navSt = await fs.stat(path.join(root, 'src/components/MobileBottomNav.tsx'));
  assert(navSt.size > 0, 'Barre de navigation mobile basse présente : src/components/MobileBottomNav.tsx');
} catch {
  assert(false, 'Barre de navigation mobile basse manquante : src/components/MobileBottomNav.tsx');
}

console.log(`Vérifications réussies : ${checks.length}`);
if (failures.length > 0) {
  console.error('Échecs détectés :\n' + failures.join('\n'));
  process.exit(1);
} else {
  console.log('TOUTES LES VÉRIFICATIONS DE PRODUCTION ET SÉCURITÉ SONT PASSÉES (0 échec).');
}
