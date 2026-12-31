import { collectAllFeeds } from './collect-feeds.mjs';
import { collectSportsData } from './collect-sports.mjs';
import { collectRugbyBooks } from './collect-books.mjs';

async function runAll() {
  console.log('[OVALIA] Démarrage collecte complète de production...');
  await collectAllFeeds();
  await collectSportsData();
  await collectRugbyBooks();
  console.log('[OVALIA] Collecte complète terminée.');
}

runAll().catch((err) => {
  console.error('[OVALIA] Erreur globale de collecte:', err);
  process.exitCode = 1;
});
