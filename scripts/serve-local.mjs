import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { collectBreakingNews } from './collect-breaking.mjs';
import { collectAllFeeds } from './collect-feeds.mjs';
import { collectSportsData } from './collect-sports.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const DIST_DATA_DIR = path.join(DIST_DIR, 'data');
const TTS_CACHE_DIR = path.join(__dirname, '.tts-cache');
const TTS_WORKER_SCRIPT = path.join(__dirname, 'tts-worker.py');
const PORT = Number(process.env.OVALIA_PORT || 4173);
const TARGET_URL = `http://127.0.0.1:${PORT}/`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

function openBrowserSync(url) {
  try {
    if (process.platform === 'win32') {
      spawnSync('cmd.exe', ['/c', 'start', '', url], {
        windowsHide: true,
        stdio: 'ignore',
        timeout: 5000,
      });
    } else if (process.platform === 'darwin') {
      spawnSync('open', [url], { stdio: 'ignore', timeout: 5000 });
    } else {
      spawnSync('xdg-open', [url], { stdio: 'ignore', timeout: 5000 });
    }
  } catch (err) {
    console.error('[OVALIA] Impossible d’ouvrir le navigateur :', err);
  }
}

function isPortListening(timeoutMs = 500) {
  return new Promise((resolve) => {
    const req = http.get(TARGET_URL, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode !== undefined && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(maxMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await isPortListening(400)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

if (process.argv.includes('--launch')) {
  (async () => {
    const alreadyUp = await isPortListening(500);
    if (!alreadyUp) {
      const child = spawn(process.execPath, [__filename], {
        cwd: ROOT_DIR,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
      await waitForServer(6000);
    }
    openBrowserSync(TARGET_URL);
    process.exit(0);
  })();
} else {
  // ===== Travailleur persistant Voix Neurale Naturelle gratuite (Edge Neural TTS) =====
  let ttsProc = null;
  let ttsReqSeq = 1;
  const ttsPending = new Map();
  const ttsInFlight = new Map();
  const ttsMemCache = new Map();
  const MAX_MEM_AUDIO = 180;

  async function resolvePythonBin() {
    const candidates = [
      'C:\\Users\\thier\\AppData\\Local\\Programs\\Python\\Python311\\python.exe',
      'C:\\Users\\thier\\AppData\\Local\\Programs\\Python\\Python312\\python.exe',
      'python',
    ];
    for (const c of candidates) {
      if (c === 'python') return c;
      try {
        await fs.access(c);
        return c;
      } catch {
        // essayer suivant
      }
    }
    return 'python';
  }

  async function ensureTtsWorker() {
    if (ttsProc && !ttsProc.killed && ttsProc.exitCode === null) return ttsProc;
    const pyBin = await resolvePythonBin();
    ttsProc = spawn(pyBin, ['-u', TTS_WORKER_SCRIPT], {
      cwd: ROOT_DIR,
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
    });
    const rl = readline.createInterface({ input: ttsProc.stdout });
    rl.on('line', (line) => {
      try {
        const msg = JSON.parse(line);
        const entry = ttsPending.get(msg.id);
        if (entry) {
          ttsPending.delete(msg.id);
          clearTimeout(entry.timer);
          entry.resolve(msg);
        }
      } catch {
        // ignorer ligne malformée
      }
    });
    ttsProc.on('exit', () => {
      for (const [id, entry] of ttsPending.entries()) {
        clearTimeout(entry.timer);
        entry.resolve({ id, ok: false, error: 'worker exited' });
      }
      ttsPending.clear();
      ttsProc = null;
    });
    return ttsProc;
  }

  async function synthesizeNaturalSpeech(text, lang) {
    const cleanText = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 1400);
    if (!cleanText) return null;
    const safeLang = lang === 'en-GB' || lang === 'es-ES' ? lang : 'fr-FR';
    const hash = crypto
      .createHash('sha1')
      .update(`${safeLang}|vivienne-v2|${cleanText}`)
      .digest('hex');

    if (ttsMemCache.has(hash)) {
      return ttsMemCache.get(hash);
    }

    await fs.mkdir(TTS_CACHE_DIR, { recursive: true });
    const cacheFile = path.join(TTS_CACHE_DIR, `${hash}.mp3`);

    try {
      const existing = await fs.readFile(cacheFile);
      if (existing.length > 256) {
        if (ttsMemCache.size >= MAX_MEM_AUDIO) {
          const firstKey = ttsMemCache.keys().next().value;
          if (firstKey) ttsMemCache.delete(firstKey);
        }
        ttsMemCache.set(hash, existing);
        return existing;
      }
    } catch {
      // pas encore en cache disque
    }

    if (ttsInFlight.has(hash)) {
      return ttsInFlight.get(hash);
    }

    const job = (async () => {
      try {
        const proc = await ensureTtsWorker();
        const id = ttsReqSeq++;
        const reply = await new Promise((resolve) => {
          const timer = setTimeout(() => {
            ttsPending.delete(id);
            resolve({ id, ok: false, error: 'timeout' });
          }, 9000);
          ttsPending.set(id, { resolve, timer });
          proc.stdin.write(
            JSON.stringify({ id, text: cleanText, lang: safeLang, out: cacheFile, rate: '+4%' }) + '\n'
          );
        });

        if (!reply.ok) return null;
        const audioBuf = await fs.readFile(cacheFile);
        if (audioBuf.length > 256) {
          if (ttsMemCache.size >= MAX_MEM_AUDIO) {
            const firstKey = ttsMemCache.keys().next().value;
            if (firstKey) ttsMemCache.delete(firstKey);
          }
          ttsMemCache.set(hash, audioBuf);
          return audioBuf;
        }
        return null;
      } catch {
        return null;
      } finally {
        ttsInFlight.delete(hash);
      }
    })();

    ttsInFlight.set(hash, job);
    return job;
  }

  // ===== Utilitaires nettoyage HTML pour lecteur sombre sans cookies ni popups d'abonnement =====
  const NOISE_PATTERNS = [
    /accepter\s*(et\s*fermer|tous\s*les\s*cookies|les\s*cookies)/i,
    /continuer\s*sans\s*accepter/i,
    /g[ée]rer\s*(mes\s*)?(cookies|pr[ée]f[ée]rences|consentement)/i,
    /respect\s*de\s*votre\s*vie\s*priv[ée]e/i,
    /d[ée]j[àa]\s*abonn[ée]/i,
    /je\s*m['’]abonne|s['’]abonner|offre\s*d['’]abonnement|r[ée]serv[ée]\s*aux\s*abonn[ée]s/i,
    /connectez-vous|cr[ée]er\s*un\s*compte|mon\s*compte/i,
    /bloqueur\s*de\s*publicit[ée]|adblock/i,
    /inscrivez-vous\s*[àa]\s*la\s*newsletter/i,
    /suivez-nous\s*sur|partager\s*l['’]article/i,
  ];

  const PAYWALL_PATTERNS = [
    /article\s*r[ée]serv[ée]\s*aux\s*abonn[ée]s/i,
    /la\s*suite\s*est\s*r[ée]serv[ée]e\s*aux\s*abonn[ée]s/i,
    /abonn[ée]s\s*uniquement|contenu\s*abonn[ée]/i,
    /pour\s*lire\s*la\s*suite.*abonn/i,
  ];

  function decodeHtmlEntities(str) {
    if (!str) return '';
    return str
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
      .replace(/&apos;|&#039;/gi, "'")
      .replace(/&rsquo;|&lsquo;/gi, '’')
      .replace(/&laquo;/gi, '«')
      .replace(/&raquo;/gi, '»')
      .replace(/&hellip;/gi, '…')
      .replace(/&ndash;/gi, '–')
      .replace(/&mdash;/gi, '—')
      .replace(/&eacute;/g, 'é')
      .replace(/&egrave;/g, 'è')
      .replace(/&ecirc;/g, 'ê')
      .replace(/&agrave;/g, 'à')
      .replace(/&ccedil;/g, 'ç')
      .replace(/&ocirc;/g, 'ô')
      .replace(/&ucirc;/g, 'û')
      .replace(/&icirc;/g, 'î')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');
  }

  function stripTagsClean(html) {
    return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isSafeExternalHttpsUrl(raw) {
    if (typeof raw !== 'string' || !raw.startsWith('https://')) return null;
    try {
      const u = new URL(raw);
      if (u.protocol !== 'https:') return null;
      const h = u.hostname.toLowerCase();
      if (
        !h ||
        h === 'localhost' ||
        h.endsWith('.local') ||
        h.startsWith('127.') ||
        h.startsWith('10.') ||
        h.startsWith('192.168.') ||
        h === '::1' ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
      ) {
        return null;
      }
      return u.toString();
    } catch {
      return null;
    }
  }

  const readerCache = new Map();
  const READER_CACHE_TTL_MS = 15 * 60 * 1000;

  async function extractCleanArticle(targetUrl) {
    const cached = readerCache.get(targetUrl);
    if (cached && Date.now() - cached.ts < READER_CACHE_TTL_MS) {
      return cached.data;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(targetUrl, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9',
        },
      });
      if (!res.ok) {
        return { ok: false, error: `HTTP ${res.status}`, paragraphs: [], paywalled: false };
      }

      const rawHtml = await res.text();
      const paywalled = PAYWALL_PATTERNS.some((re) => re.test(rawHtml));

      const titleMatch =
        rawHtml.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
        rawHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i) ||
        rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch =
        rawHtml.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
        rawHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
      const siteMatch =
        rawHtml.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i);

      const articleBlock =
        rawHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ||
        rawHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ||
        rawHtml;

      const cleanedHtml = articleBlock
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
        .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
        .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
        .replace(/<form[\s\S]*?<\/form>/gi, ' ')
        .replace(/<button[\s\S]*?<\/button>/gi, ' ');

      const paragraphs = [];
      const seen = new Set();
      const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
      let m;
      while ((m = pRegex.exec(cleanedHtml)) !== null) {
        const text = stripTagsClean(m[1]);
        if (text.length < 45) continue;
        if (NOISE_PATTERNS.some((re) => re.test(text))) continue;
        if (seen.has(text)) continue;
        seen.add(text);
        paragraphs.push(text);
        if (paragraphs.length >= 18) break;
      }

      const data = {
        ok: true,
        title: titleMatch ? stripTagsClean(titleMatch[1]) : '',
        summary: descMatch ? stripTagsClean(descMatch[1]) : '',
        source: siteMatch ? stripTagsClean(siteMatch[1]) : new URL(targetUrl).hostname.replace(/^www\./, ''),
        url: targetUrl,
        paywalled,
        paragraphs,
      };
      readerCache.set(targetUrl, { ts: Date.now(), data });
      return data;
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Lecture indisponible',
        paragraphs: [],
        paywalled: false,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // ===== Synchronisation public/data -> dist/data + Planificateur local RSS =====
  async function syncDataToDist() {
    try {
      await fs.mkdir(DIST_DATA_DIR, { recursive: true });
      const entries = await fs.readdir(PUBLIC_DATA_DIR);
      for (const name of entries) {
        if (!name.endsWith('.json')) continue;
        await fs.copyFile(path.join(PUBLIC_DATA_DIR, name), path.join(DIST_DATA_DIR, name));
      }
    } catch (err) {
      console.error('[OVALIA SYNC] Erreur copie public/data -> dist/data :', err);
    }
  }

  let runningBreaking = false;
  let runningFull = false;

  async function runBreakingCycle() {
    if (runningBreaking || runningFull) return;
    runningBreaking = true;
    try {
      await collectBreakingNews();
      await syncDataToDist();
    } catch (err) {
      console.error('[OVALIA SCHEDULER] Breaking News échec :', err);
    } finally {
      runningBreaking = false;
    }
  }

  async function runFullCycle() {
    if (runningFull) return;
    runningFull = true;
    try {
      await collectAllFeeds();
      await collectSportsData();
      await syncDataToDist();
    } catch (err) {
      console.error('[OVALIA SCHEDULER] Cycle complet 2h échec :', err);
    } finally {
      runningFull = false;
    }
  }

  async function startLocalScheduler() {
    try {
      const rawRss = await fs.readFile(path.join(PUBLIC_DATA_DIR, 'rss-feeds.json'), 'utf8');
      const parsed = JSON.parse(rawRss);
      const ageMs = parsed?.updatedAt ? Date.now() - Date.parse(parsed.updatedAt) : Infinity;
      if (ageMs > 2 * 60 * 60 * 1000) {
        setTimeout(() => runFullCycle(), 4000);
      } else {
        const rawBrk = await fs.readFile(path.join(PUBLIC_DATA_DIR, 'breaking.json'), 'utf8');
        const brk = JSON.parse(rawBrk);
        const brkAgeMs = brk?.updatedAt ? Date.now() - Date.parse(brk.updatedAt) : Infinity;
        if (brkAgeMs > 15 * 60 * 1000) {
          setTimeout(() => runBreakingCycle(), 4000);
        }
      }
    } catch {
      setTimeout(() => runFullCycle(), 4000);
    }

    setInterval(() => {
      runBreakingCycle();
    }, 15 * 60 * 1000);

    setInterval(() => {
      runFullCycle();
    }, 2 * 60 * 60 * 1000);
  }

  const server = http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    const urlPath = parsedUrl.pathname;

    // 1) Health check local
    if (urlPath === '/api/health') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ ok: true, service: 'ovalia-local', port: PORT, neuralTts: true }));
      return;
    }

    // 2) Voix Neurale Naturelle gratuite (Edge Neural TTS : Vivienne / Denise / Sonia / Elvira)
    if (urlPath === '/api/tts') {
      const text = parsedUrl.searchParams.get('text') || '';
      const lang = parsedUrl.searchParams.get('lang') || 'fr-FR';
      const audioBuf = await synthesizeNaturalSpeech(text, lang);
      if (!audioBuf) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Synthèse neurale indisponible' }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuf.length),
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(audioBuf);
      return;
    }

    // 3) API Lecteur Sombre sans cookies ni popups d'abonnement
    if (urlPath === '/api/reader') {
      const rawTarget = parsedUrl.searchParams.get('url') || '';
      const safeUrl = isSafeExternalHttpsUrl(rawTarget);
      if (!safeUrl) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'URL HTTPS invalide', paragraphs: [] }));
        return;
      }
      const article = await extractCleanArticle(safeUrl);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(article));
      return;
    }

    // 4) Fichiers statiques PWA
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(urlPath);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Requête URI invalide');
      return;
    }

    let safeRel = path.normalize(decodedPath).replace(/^[/\\]+/, '');
    if (safeRel === '' || safeRel === '.') safeRel = 'index.html';
    const distRoot = path.resolve(DIST_DIR);
    let filePath = path.resolve(distRoot, safeRel);
    if (!filePath.startsWith(distRoot + path.sep) && filePath !== distRoot) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Accès interdit');
      return;
    }

    const reqExt = path.extname(filePath).toLowerCase();
    const isStaticAsset = [
      '.jpg', '.jpeg', '.png', '.webp', '.svg', '.json', '.js', '.css', '.mp3', '.ico', '.webmanifest', '.woff2',
    ].includes(reqExt);

    try {
      const st = await fs.stat(filePath);
      if (st.isDirectory()) filePath = path.join(filePath, 'index.html');
    } catch {
      if (isStaticAsset) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Ressource introuvable');
        return;
      }
      filePath = path.join(distRoot, 'index.html');
    }

    try {
      const content = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const noCache = ext === '.json' || ext === '.html' || path.basename(filePath) === 'sw.js';
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cache-Control': noCache ? 'no-cache, no-store, must-revalidate' : 'public, max-age=3600',
      });
      res.end(content);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Ressource introuvable');
    }
  });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.log(`[OVALIA] Déjà en cours sur ${TARGET_URL}, ouverture du navigateur...`);
      openBrowserSync(TARGET_URL);
      process.exit(0);
    }
    console.error('[OVALIA] Erreur serveur local :', err);
    process.exit(1);
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[OVALIA] PWA prête sur ${TARGET_URL} (Voix neurale naturelle active)`);
    // Préchauffer le travailleur TTS neural pour une latence quasi nulle dès le 1er survol
    ensureTtsWorker().catch(() => {});
    startLocalScheduler();
    if (process.argv.includes('--open')) {
      openBrowserSync(TARGET_URL);
    }
  });
}
