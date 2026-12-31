import { useEffect, useState } from 'react';
import { validateHttpsUrl } from '../security/sanitize';

type PhotoMap = Record<string, string>;

let cachedMap: PhotoMap | null = null;
let loadPromise: Promise<PhotoMap> | null = null;

function normalizePlayerKey(name: string): string {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Accepte soit un portrait local vérifié (./images/players/...) hébergé dans la PWA,
 * soit une URL HTTPS externe valide. Rejette tout autre schéma.
 */
function validatePhotoSrc(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^\.\/images\/players\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed)) {
    return trimmed;
  }
  return validateHttpsUrl(trimmed);
}

export function loadPlayerPhotosMap(): Promise<PhotoMap> {
  if (cachedMap) return Promise.resolve(cachedMap);
  if (!loadPromise) {
    loadPromise = fetch(`./data/player-photos.json?t=${Math.floor(Date.now() / 60_000)}`, {
      cache: 'no-cache',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { photos?: PhotoMap } | null) => {
        cachedMap = json && typeof json.photos === 'object' && json.photos !== null ? json.photos : {};
        return cachedMap;
      })
      .catch(() => {
        cachedMap = {};
        return cachedMap;
      });
  }
  return loadPromise;
}

export function usePlayerPhoto(playerName: string, explicitUrl?: string | null): string | null {
  const safeExplicit = validatePhotoSrc(explicitUrl);
  const key = normalizePlayerKey(playerName);

  const [photoUrl, setPhotoUrl] = useState<string | null>(() => {
    if (safeExplicit) return safeExplicit;
    if (cachedMap && cachedMap[key]) return validatePhotoSrc(cachedMap[key]);
    return null;
  });

  useEffect(() => {
    if (safeExplicit) {
      setPhotoUrl(safeExplicit);
      return;
    }
    let active = true;
    loadPlayerPhotosMap().then((map) => {
      if (!active) return;
      const found = map[key] ? validatePhotoSrc(map[key]) : null;
      setPhotoUrl(found);
    });
    return () => {
      active = false;
    };
  }, [key, safeExplicit]);

  return photoUrl;
}
