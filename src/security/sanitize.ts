import DOMPurify from 'dompurify';

/**
 * Désinfecte strictement toute chaîne issue de flux externes (RSS, API, podcasts, livres)
 * pour empêcher toute injection XSS. Aucun HTML brut n'est autorisé en sortie texte.
 */
export function sanitizeText(input: unknown): string {
  if (typeof input !== 'string') return '';
  const cleaned = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
  return cleaned.replace(/\s+/g, ' ').trim();
}

/**
 * Désinfecte un fragment HTML minimal si besoin (uniquement balises inoffensives).
 */
export function sanitizeRichText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'strong', 'em', 'i', 'br', 'p'],
    ALLOWED_ATTR: [],
  });
}

/**
 * Valide strictement qu'une URL sortante commence par https://
 * Rejette tout schéma dangereux (javascript:, data:, vbscript:, http:, etc.).
 */
export function validateHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || parsed.hostname.includes(' ')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extrait et valide un identifiant vidéo YouTube (11 caractères alphanumériques/-/_).
 */
export function extractYouTubeId(urlOrId: unknown): string | null {
  if (typeof urlOrId !== 'string') return null;
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const safe = validateHttpsUrl(trimmed);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (
      parsed.hostname === 'www.youtube.com' ||
      parsed.hostname === 'youtube.com' ||
      parsed.hostname === 'm.youtube.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export const SAFE_LINK_PROPS = {
  target: '_blank',
  rel: 'noopener noreferrer',
} as const;
