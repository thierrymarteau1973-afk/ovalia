import { generateSessionToken, hashSecret, verifySecret } from '../security/crypto';
import { sanitizeText } from '../security/sanitize';
import { PushTargetConfig, UserAccount, UserNotificationPrefs } from '../types/ovalia';

const ACCOUNTS_KEY = 'ovalia_accounts_v1';
const SESSION_KEY = 'ovalia_active_session_v1';
const ONLINE_SESSIONS_KEY = 'ovalia_online_sessions_v1';
const RATE_LIMIT_KEY = 'ovalia_login_rate_limit_v1';
const REALTIME_CHANNEL = 'ovalia_realtime_v1';

export const ADMIN_EMAIL = 'thierry.marteau.1973@gmail.com';
const ADMIN_BOOTSTRAP_PASSWORD =
  (import.meta.env.VITE_ADMIN_INITIAL_PASSWORD as string | undefined) || 'OvaliaAdmin#2026';

export const SECRET_QUESTIONS = [
  'Dans quelle ville se situe votre stade de rugby de cœur ?',
  'Quel est le prénom de votre premier entraîneur ou joueur préféré ?',
  'Quel est le nom de votre premier club de rugby ?',
  'Quelle est l’année de votre plus beau souvenir de rugby ?',
  'Quel est le nom de votre commune de naissance ?',
] as const;

export const DEFAULT_PUSH_TARGET: PushTargetConfig = {
  kickoff: false,
  finalScore: false,
  lineups: false,
  transfers: false,
};

export function createDefaultNotificationPrefs(): UserNotificationPrefs {
  return {
    globalEnabled: false,
    franceTeams: { ...DEFAULT_PUSH_TARGET },
    clubs: {},
  };
}

export interface AuthSession {
  token: string;
  userId: string;
  createdAt: string;
  lastHeartbeatAt: string;
}

interface LoginRateLimitState {
  attempts: number;
  lockedUntil: number | null;
}

export interface AdminRealtimeMetrics {
  totalUsers: number;
  onlineNow: number;
  newToday: number;
  newThisWeek: number;
  newThisMonth: number;
  cumulativeSeries: { label: string; count: number }[];
  dailyNewSeries: { label: string; count: number }[];
  weeklyNewSeries: { label: string; count: number }[];
  monthlyNewSeries: { label: string; count: number }[];
  favoriteClubDistribution: { clubSlug: string; count: number }[];
}

function broadcastRealtimeUpdate(eventType: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(REALTIME_CHANNEL);
      bc.postMessage({ type: eventType, timestamp: Date.now() });
      bc.close();
    }
    window.dispatchEvent(new CustomEvent('ovalia:realtime', { detail: { type: eventType } }));
  } catch {
    // Ignore broadcast restrictions
  }
}

function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: UserAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  broadcastRealtimeUpdate('accounts_updated');
}

function loadOnlineMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(ONLINE_SESSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    const cleaned: Record<string, number> = {};
    // Session active si heartbeat < 90 secondes
    for (const [k, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && now - ts < 90_000) {
        cleaned[k] = ts;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function saveOnlineMap(map: Record<string, number>): void {
  localStorage.setItem(ONLINE_SESSIONS_KEY, JSON.stringify(map));
  broadcastRealtimeUpdate('presence_updated');
}

function loadRateLimit(emailNorm: string): LoginRateLimitState {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, LoginRateLimitState>) : {};
    return all[emailNorm] ?? { attempts: 0, lockedUntil: null };
  } catch {
    return { attempts: 0, lockedUntil: null };
  }
}

function saveRateLimit(emailNorm: string, state: LoginRateLimitState): void {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, LoginRateLimitState>) : {};
    all[emailNorm] = state;
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Initialise le compte Administrateur pré-configuré dès le premier démarrage
 * (sans passage par le formulaire d'inscription) avec ses favoris personnels :
 * Stade Montois et SASS Saint-Sever (40500).
 */
export async function ensureAdminAccountInitialized(): Promise<void> {
  const accounts = loadAccounts();
  const hasAdmin = accounts.some((a) => a.role === 'admin' || a.email.toLowerCase() === ADMIN_EMAIL);
  if (hasAdmin) return;

  const passwordHash = await hashSecret(ADMIN_BOOTSTRAP_PASSWORD);
  const secretAnswerHash = await hashSecret('saint-sever');

  const adminAccount: UserAccount = {
    id: 'admin-ovalia-primary',
    email: ADMIN_EMAIL,
    displayName: 'Thierry Marteau (Admin)',
    role: 'admin',
    passwordHash,
    secretQuestion: SECRET_QUESTIONS[0],
    secretAnswerHash,
    emailVerified: true,
    pendingVerificationCodeHash: null,
    favoriteClubIds: ['stade-montois', 'sass-saint-sever'],
    notificationPrefs: createDefaultNotificationPrefs(),
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };

  saveAccounts([adminAccount, ...accounts]);
}

export function getActiveSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function getActiveUser(): UserAccount | null {
  const session = getActiveSession();
  if (!session) return null;
  const accounts = loadAccounts();
  return accounts.find((a) => a.id === session.userId) ?? null;
}

export function touchOnlineHeartbeat(session: AuthSession | null): void {
  if (!session) return;
  const online = loadOnlineMap();
  online[session.token] = Date.now();
  saveOnlineMap(online);
}

export async function loginUser(
  rawEmail: string,
  password: string
): Promise<{ ok: true; user: UserAccount; session: AuthSession } | { ok: false; error: string }> {
  await ensureAdminAccountInitialized();
  const emailNorm = sanitizeText(rawEmail).toLowerCase();

  // Protection anti-brute-force
  const rate = loadRateLimit(emailNorm);
  if (rate.lockedUntil && Date.now() < rate.lockedUntil) {
    const remainingSec = Math.ceil((rate.lockedUntil - Date.now()) / 1000);
    return {
      ok: false,
      error: `Trop de tentatives infructueuses. Réessayez dans ${remainingSec} secondes.`,
    };
  }

  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.email.toLowerCase() === emailNorm);
  if (idx === -1) {
    const nextAttempts = rate.attempts + 1;
    saveRateLimit(emailNorm, {
      attempts: nextAttempts,
      lockedUntil: nextAttempts >= 5 ? Date.now() + 60_000 : null,
    });
    return { ok: false, error: 'Identifiants incorrects.' };
  }

  const account = accounts[idx];
  const valid = await verifySecret(password, account.passwordHash);
  if (!valid) {
    const nextAttempts = rate.attempts + 1;
    saveRateLimit(emailNorm, {
      attempts: nextAttempts,
      lockedUntil: nextAttempts >= 5 ? Date.now() + 60_000 : null,
    });
    return {
      ok: false,
      error:
        nextAttempts >= 5
          ? 'Compte temporairement verrouillé (60 s) suite à 5 échecs de connexion.'
          : `Identifiants incorrects (${5 - nextAttempts} tentative(s) restante(s)).`,
    };
  }

  if (!account.emailVerified) {
    return {
      ok: false,
      error: 'Veuillez confirmer votre adresse e-mail avant de vous connecter.',
    };
  }

  // Réinitialiser le compteur anti-brute-force
  saveRateLimit(emailNorm, { attempts: 0, lockedUntil: null });

  const nowIso = new Date().toISOString();
  account.lastLoginAt = nowIso;
  accounts[idx] = account;
  saveAccounts(accounts);

  const session: AuthSession = {
    token: generateSessionToken(),
    userId: account.id,
    createdAt: nowIso,
    lastHeartbeatAt: nowIso,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  touchOnlineHeartbeat(session);

  return { ok: true, user: account, session };
}

export interface RegisterPayload {
  displayName: string;
  email: string;
  emailConfirm: string;
  password: string;
  passwordConfirm: string;
  secretQuestion: string;
  secretAnswer: string;
}

export async function registerUser(
  payload: RegisterPayload
): Promise<
  | { ok: true; userId: string; email: string; verificationCodeForLocalMode: string }
  | { ok: false; error: string }
> {
  await ensureAdminAccountInitialized();
  const displayName = sanitizeText(payload.displayName);
  const email = sanitizeText(payload.email).toLowerCase();
  const emailConfirm = sanitizeText(payload.emailConfirm).toLowerCase();
  const secretQuestion = sanitizeText(payload.secretQuestion);
  const secretAnswer = sanitizeText(payload.secretAnswer).toLowerCase();

  if (!displayName || displayName.length < 2) {
    return { ok: false, error: 'Veuillez indiquer un nom ou pseudo (2 caractères minimum).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Adresse e-mail invalide.' };
  }
  if (email !== emailConfirm) {
    return { ok: false, error: 'Les deux adresses e-mail ne correspondent pas.' };
  }
  if (payload.password.length < 8 || !/[A-Z]/.test(payload.password) || !/[0-9]/.test(payload.password)) {
    return {
      ok: false,
      error: 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.',
    };
  }
  if (payload.password !== payload.passwordConfirm) {
    return { ok: false, error: 'Les deux mots de passe ne correspondent pas.' };
  }
  if (!secretQuestion || secretAnswer.length < 2) {
    return {
      ok: false,
      error: 'La question secrète et sa réponse (2 caractères minimum) sont obligatoires.',
    };
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email.toLowerCase() === email)) {
    return { ok: false, error: 'Un compte existe déjà avec cette adresse e-mail.' };
  }

  // Code de confirmation e-mail 6 chiffres (haché avant stockage)
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  const verificationCode = String(100000 + (array[0] % 900000));

  const [passwordHash, secretAnswerHash, pendingVerificationCodeHash] = await Promise.all([
    hashSecret(payload.password),
    hashSecret(secretAnswer),
    hashSecret(verificationCode),
  ]);

  const newAccount: UserAccount = {
    id: `usr-${generateSessionToken().slice(0, 16)}`,
    email,
    displayName,
    role: 'user',
    passwordHash,
    secretQuestion,
    secretAnswerHash,
    emailVerified: false,
    pendingVerificationCodeHash,
    // Cloisonnement strict : favoris vides par défaut pour tout nouvel inscrit
    favoriteClubIds: [],
    notificationPrefs: createDefaultNotificationPrefs(),
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };

  saveAccounts([...accounts, newAccount]);

  return {
    ok: true,
    userId: newAccount.id,
    email: newAccount.email,
    verificationCodeForLocalMode: verificationCode,
  };
}

export async function confirmEmailRegistration(
  emailRaw: string,
  codeRaw: string
): Promise<{ ok: true; user: UserAccount; session: AuthSession } | { ok: false; error: string }> {
  const email = sanitizeText(emailRaw).toLowerCase();
  const code = sanitizeText(codeRaw);
  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.email.toLowerCase() === email);
  if (idx === -1) return { ok: false, error: 'Compte introuvable.' };

  const account = accounts[idx];
  if (!account.pendingVerificationCodeHash) {
    return { ok: false, error: 'Aucun code de confirmation en attente pour ce compte.' };
  }

  const valid = await verifySecret(code, account.pendingVerificationCodeHash);
  if (!valid) {
    return { ok: false, error: 'Code de confirmation e-mail invalide.' };
  }

  const nowIso = new Date().toISOString();
  account.emailVerified = true;
  account.pendingVerificationCodeHash = null;
  account.lastLoginAt = nowIso;
  accounts[idx] = account;
  saveAccounts(accounts);

  const session: AuthSession = {
    token: generateSessionToken(),
    userId: account.id,
    createdAt: nowIso,
    lastHeartbeatAt: nowIso,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  touchOnlineHeartbeat(session);

  return { ok: true, user: account, session };
}

export function getSecretQuestionForEmail(emailRaw: string): string | null {
  const email = sanitizeText(emailRaw).toLowerCase();
  const account = loadAccounts().find((a) => a.email.toLowerCase() === email);
  return account ? account.secretQuestion : null;
}

export async function resetPasswordWithSecretQuestion(
  emailRaw: string,
  secretAnswerRaw: string,
  newPassword: string,
  newPasswordConfirm: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = sanitizeText(emailRaw).toLowerCase();
  const answer = sanitizeText(secretAnswerRaw).toLowerCase();

  if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return {
      ok: false,
      error: 'Le nouveau mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.',
    };
  }
  if (newPassword !== newPasswordConfirm) {
    return { ok: false, error: 'Les deux mots de passe ne correspondent pas.' };
  }

  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.email.toLowerCase() === email);
  if (idx === -1) return { ok: false, error: 'Compte introuvable.' };

  const valid = await verifySecret(answer, accounts[idx].secretAnswerHash);
  if (!valid) {
    return { ok: false, error: 'Réponse à la question secrète incorrecte.' };
  }

  accounts[idx].passwordHash = await hashSecret(newPassword);
  saveAccounts(accounts);
  return { ok: true };
}

export function logoutUser(): void {
  const session = getActiveSession();
  if (session) {
    const online = loadOnlineMap();
    delete online[session.token];
    saveOnlineMap(online);
  }
  // Nettoyage complet de la session et des données personnelles en mémoire
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  broadcastRealtimeUpdate('session_closed');
}

export function updateUserFavorites(userId: string, favoriteClubIds: string[]): UserAccount | null {
  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  const unique = Array.from(new Set(favoriteClubIds));
  accounts[idx].favoriteClubIds = unique;
  saveAccounts(accounts);
  return accounts[idx];
}

export function updateUserNotificationPrefs(
  userId: string,
  prefs: UserNotificationPrefs
): UserAccount | null {
  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  accounts[idx].notificationPrefs = prefs;
  saveAccounts(accounts);
  return accounts[idx];
}

/**
 * Calcule en temps réel les métriques authentiques du tableau de bord Administrateur
 * exclusivement à partir des comptes inscrits et sessions réellement actives.
 */
export function computeAdminMetrics(): AdminRealtimeMetrics {
  const accounts = loadAccounts().filter((a) => a.emailVerified);
  const onlineMap = loadOnlineMap();
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfDay - 6 * 86_400_000;
  const startOfMonth = startOfDay - 29 * 86_400_000;

  let newToday = 0;
  let newThisWeek = 0;
  let newThisMonth = 0;

  for (const acc of accounts) {
    const ts = new Date(acc.createdAt).getTime();
    if (ts >= startOfDay) newToday++;
    if (ts >= startOfWeek) newThisWeek++;
    if (ts >= startOfMonth) newThisMonth++;
  }

  // Série journalière (7 derniers jours)
  const dailyNewSeries: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfDay - i * 86_400_000);
    const dStart = d.getTime();
    const dEnd = dStart + 86_400_000;
    const count = accounts.filter((a) => {
      const ts = new Date(a.createdAt).getTime();
      return ts >= dStart && ts < dEnd;
    }).length;
    dailyNewSeries.push({
      label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      count,
    });
  }

  // Série hebdomadaire (4 dernières semaines)
  const weeklyNewSeries: { label: string; count: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const wEnd = startOfDay + 86_400_000 - w * 7 * 86_400_000;
    const wStart = wEnd - 7 * 86_400_000;
    const count = accounts.filter((a) => {
      const ts = new Date(a.createdAt).getTime();
      return ts >= wStart && ts < wEnd;
    }).length;
    weeklyNewSeries.push({ label: `S-${w === 0 ? 'act.' : w}`, count });
  }

  // Série mensuelle (6 derniers mois)
  const monthlyNewSeries: { label: string; count: number }[] = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const mStart = d.getTime();
    const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    const count = accounts.filter((a) => {
      const ts = new Date(a.createdAt).getTime();
      return ts >= mStart && ts < mEnd;
    }).length;
    monthlyNewSeries.push({
      label: d.toLocaleDateString('fr-FR', { month: 'short' }),
      count,
    });
  }

  // Courbe cumulée sur les 7 derniers jours
  const cumulativeSeries = dailyNewSeries.map((pt, index) => {
    const dEnd = startOfDay - (6 - index) * 86_400_000 + 86_400_000;
    const totalUntil = accounts.filter((a) => new Date(a.createdAt).getTime() < dEnd).length;
    return { label: pt.label, count: totalUntil };
  });

  // Répartition des équipes favorites les plus suivies
  const clubCounts = new Map<string, number>();
  for (const acc of accounts) {
    for (const slug of acc.favoriteClubIds) {
      clubCounts.set(slug, (clubCounts.get(slug) ?? 0) + 1);
    }
  }
  const favoriteClubDistribution = Array.from(clubCounts.entries())
    .map(([clubSlug, count]) => ({ clubSlug, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    totalUsers: accounts.length,
    onlineNow: Object.keys(onlineMap).length,
    newToday,
    newThisWeek,
    newThisMonth,
    cumulativeSeries,
    dailyNewSeries,
    weeklyNewSeries,
    monthlyNewSeries,
    favoriteClubDistribution,
  };
}

export function subscribeRealtimeMetrics(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === ACCOUNTS_KEY || e.key === ONLINE_SESSIONS_KEY) callback();
  };
  const onCustom = () => callback();
  window.addEventListener('storage', onStorage);
  window.addEventListener('ovalia:realtime', onCustom);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(REALTIME_CHANNEL);
    bc.onmessage = () => callback();
  }

  // Optionnel : flux SSE distant si configuré dans .env (VITE_REALTIME_SSE_URL)
  let sse: EventSource | null = null;
  const sseUrl = import.meta.env.VITE_REALTIME_SSE_URL as string | undefined;
  if (sseUrl && sseUrl.startsWith('https://') && typeof EventSource !== 'undefined') {
    try {
      sse = new EventSource(sseUrl);
      sse.onmessage = () => callback();
    } catch {
      sse = null;
    }
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('ovalia:realtime', onCustom);
    if (bc) bc.close();
    if (sse) sse.close();
  };
}
