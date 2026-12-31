import { sanitizeText } from './sanitize';

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  category?: 'insulte' | 'menace' | 'haine' | 'spam';
  preservedRugbyJargon: string[];
}

/**
 * Expressions authentiques du jargon rugbystique (liste blanche contextuelle).
 * Ces expressions sont explicitement reconnues comme vocabulaire sportif légitime
 * afin d'éviter les faux positifs (ex. « tuer le match », « exploser la mêlée »,
 * « prendre un caramel », « boîte à gifles », « cravate », « cartouche »).
 */
const RUGBY_JARGON_WHITELIST: RegExp[] = [
  /\btuer le match\b/gi,
  /\btuer le suspense\b/gi,
  /\btuer la rencontre\b/gi,
  /\bexploser la melee\b/gi,
  /\bexploser le pack\b/gi,
  /\bexploser la defense\b/gi,
  /\bdetruire la melee\b/gi,
  /\bdetruire le pack\b/gi,
  /\bmassacrer en melee\b/gi,
  /\bmassacrer le pack\b/gi,
  /\bboite a gifles\b/gi,
  /\bprendre un caramel\b/gi,
  /\bmettre un caramel\b/gi,
  /\bprendre un tampon\b/gi,
  /\bmettre un tampon\b/gi,
  /\bprendre une cartouche\b/gi,
  /\bmettre une cartouche\b/gi,
  /\bprendre un bouchon\b/gi,
  /\bmettre un bouchon\b/gi,
  /\bprendre une chataigne\b/gi,
  /\bplaquage cathedrale\b/gi,
  /\bplaquage cravate\b/gi,
  /\bfaire une cravate\b/gi,
  /\bcasser la ligne\b/gi,
  /\bcasser un plaquage\b/gi,
  /\bcasser les reins\b/gi,
  /\barracher le ballon\b/gi,
  /\bmanger la feuille\b/gi,
  /\bfermer la boutique\b/gi,
  /\benvoyer du jeu\b/gi,
  /\blancer une pizza\b/gi,
  /\bfaire une cocotte\b/gi,
  /\brentrer dans le lard\b/gi,
];

// Menaces directes envers des personnes (jamais tolérées, même en contexte sportif)
const THREAT_PATTERNS: RegExp[] = [
  /\bje vais te (tuer|crever|buter|defoncer|massacrer|exploser|frapper|tabasser)\b/i,
  /\bon va te (tuer|crever|buter|defoncer|tabasser)\b/i,
  /\bje te (tue|creve|bute|defonce|tabasse)\b/i,
  /\bcreve\b/i,
  /\bva mourir\b/i,
  /\bmenace de mort\b/i,
  /\bje vais (le|la|les) (tuer|buter|crever|tabasser)\b/i,
  /\bmerite de mourir\b/i,
  /\bje t[' ]attends a la sortie\b/i,
];

// Propos haineux / discriminatoires (blocage immédiat)
const HATE_PATTERNS: RegExp[] = [
  /\bsale (arabe|noir|juif|blanc|pd|pede|gouine|bougnoule|negre|youpin)\b/i,
  /\b(bougnoule|negre|youpin|raton|bamboula|bicot|niakoue|tapette|fiotte)\b/i,
  /\b(hitler|nazi|heil)\b/i,
];

// Insultes, injures et grossièretés caractérisées
const INSULT_PATTERNS: RegExp[] = [
  /\b(connard|connards|connasse|connasses)\b/i,
  /\b(encule|encules|enculee|enculer)\b/i,
  /\b(fils de pute|fdp|ntm|nique ta mere|nique sa mere|niquez)\b/i,
  /\b(salope|salopes|salopard|salopards|putain de|pute|putes)\b/i,
  /\b(batard|batards|batarde|ordure|ordures|fumier|fumiers)\b/i,
  /\b(merde|merdeux|merdeuse|trou du cul|trouduc|pd|pede|pedes)\b/i,
  /\b(debile|cretin|cretins|idiot|idiots|imbecile|imbeciles|abruti|abrutis|tarba|bouffon|bouffons)\b/i,
  /\b(ferme ta gueule|ta gueule|ftg|va te faire foutre|vtff|casse toi)\b/i,
  /\b(gros con|grosse conne|petit con|sale con|espece de con)\b/i,
  /\b(arbitre vendu|arbitre pourri|corrompu de merde)\b/i,
];

function normalizeForModeration(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Désobfuscation leetspeak courante
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/[@]/g, 'a')
    .replace(/[$]/g, 's')
    .replace(/[*_.!?,;:/\\-]+/g, ' ')
    // Réduction des lettres répétées ex. "cooonnnnard" -> "conard" / "connard"
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Modérateur automatique corrélé avec le jargon rugbystique :
 * 1) Désinfecte le texte (DOMPurify).
 * 2) Identifie et protège temporairement les expressions reconnues du jargon rugby.
 * 3) Détecte immédiatement toute menace, injure, insulte ou propos haineux (suppression automatique).
 */
export function moderateRugbyMessage(rawInput: string): ModerationResult {
  const clean = sanitizeText(rawInput);
  if (!clean || clean.length < 2) {
    return {
      allowed: false,
      category: 'spam',
      reason: 'Message vide ou trop court.',
      preservedRugbyJargon: [],
    };
  }
  if (clean.length > 1000) {
    return {
      allowed: false,
      category: 'spam',
      reason: 'Message trop long (1 000 caractères maximum).',
      preservedRugbyJargon: [],
    };
  }

  const normalized = normalizeForModeration(clean);

  // 1) Vérification prioritaire des menaces directes (jamais excusées)
  for (const rx of THREAT_PATTERNS) {
    if (rx.test(normalized)) {
      return {
        allowed: false,
        category: 'menace',
        reason: 'Message supprimé automatiquement : menace ou incitation à la violence détectée.',
        preservedRugbyJargon: [],
      };
    }
  }

  // 2) Vérification des propos haineux / discriminatoires
  for (const rx of HATE_PATTERNS) {
    if (rx.test(normalized)) {
      return {
        allowed: false,
        category: 'haine',
        reason: 'Message supprimé automatiquement : propos haineux ou discriminatoires interdits.',
        preservedRugbyJargon: [],
      };
    }
  }

  // 3) Extraction & protection du jargon rugbystique légitime avant filtrage d'insultes
  const preservedRugbyJargon: string[] = [];
  let maskedForInsultCheck = normalized;
  for (const jargonRx of RUGBY_JARGON_WHITELIST) {
    const matches = maskedForInsultCheck.match(jargonRx);
    if (matches) {
      preservedRugbyJargon.push(...matches);
      maskedForInsultCheck = maskedForInsultCheck.replace(jargonRx, ' [jargon_rugby] ');
    }
  }

  // 4) Détection des insultes / injures sur le texte hors jargon rugbystique
  for (const rx of INSULT_PATTERNS) {
    if (rx.test(maskedForInsultCheck)) {
      return {
        allowed: false,
        category: 'insulte',
        reason:
          'Message supprimé automatiquement : insulte, injure ou propos irrespectueux détecté (charte Fair-Play OVALIA).',
        preservedRugbyJargon,
      };
    }
  }

  return {
    allowed: true,
    preservedRugbyJargon,
  };
}
