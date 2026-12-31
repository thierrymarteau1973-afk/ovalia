import React from 'react';

interface OvaliaWordmarkProps {
  className?: string;
}

/**
 * Lettrage traditionnel basque gravé / lapidaire pour OVALIA :
 * traits massifs géométriques, empattements triangulaires évasés,
 * O octogonal taillé, barre médiane basque sur les A.
 */
export const OvaliaBasqueWordmark: React.FC<OvaliaWordmarkProps> = ({ className = 'h-9 w-auto' }) => (
  <svg
    viewBox="0 0 318 58"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="OVALIA"
  >
    <defs>
      <linearGradient id="basqueGold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFF275" />
        <stop offset="52%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D4A300" />
      </linearGradient>
      <linearGradient id="basqueBlueEdge" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#00A8FF" />
        <stop offset="50%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#00A8FF" />
      </linearGradient>
    </defs>

    {/* O — octogonal lapidaire basque */}
    <path
      d="M14 6 L40 6 L51 17 L51 41 L40 52 L14 52 L3 41 L3 17 Z M18 16 L13 21 L13 37 L18 42 L36 42 L41 37 L41 21 L36 16 Z"
      fill="url(#basqueGold)"
      fillRule="evenodd"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* V — branches massives à empattements triangulaires basques */}
    <path
      d="M58 6 L78 6 L74 13 L86 38 L98 13 L94 6 L114 6 L108 13 L91 52 L81 52 L64 13 Z"
      fill="url(#basqueGold)"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* A — silhouette lapidaire basque avec chevron/barre basse gravée */}
    <path
      d="M137 6 L149 6 L168 46 L173 52 L152 52 L155 45 L151 37 L135 37 L131 45 L134 52 L113 52 L118 46 Z M143 19 L138 30 L148 30 Z"
      fill="url(#basqueGold)"
      fillRule="evenodd"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* L — fût épais avec pied évasé façon stèle basque */}
    <path
      d="M179 6 L201 6 L196 13 L196 42 L214 42 L221 35 L221 52 L179 52 L184 45 L184 13 Z"
      fill="url(#basqueGold)"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* I — colonne gravée à doubles empattements basques */}
    <path
      d="M229 6 L253 6 L247 13 L247 45 L253 52 L229 52 L235 45 L235 13 Z"
      fill="url(#basqueGold)"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* A — second A lapidaire basque */}
    <path
      d="M280 6 L292 6 L311 46 L316 52 L295 52 L298 45 L294 37 L278 37 L274 45 L277 52 L256 52 L261 46 Z M286 19 L281 30 L291 30 Z"
      fill="url(#basqueGold)"
      fillRule="evenodd"
      stroke="#00A8FF"
      strokeWidth="1.2"
    />

    {/* Ligne d'énergie bleu électrique sous le lettrage */}
    <rect x="4" y="55" width="310" height="2.5" rx="1.25" fill="url(#basqueBlueEdge)" opacity="0.9" />
  </svg>
);

export const OvaliaLogoBadge: React.FC<{ size?: number; className?: string }> = ({
  size = 48,
  className = '',
}) => (
  <div
    className={`relative shrink-0 overflow-hidden rounded-xl border border-[#00A8FF]/50 bg-[#0E0E10] shadow-electric ${className}`}
    style={{ width: size, height: size }}
  >
    <img
      src="./icons/ovalia-logo-192.png"
      alt="Logo ballon futuriste OVALIA"
      width={size}
      height={size}
      className="h-full w-full object-cover"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith('ovalia-logo.svg')) {
          img.src = './icons/ovalia-logo.svg';
        }
      }}
    />
  </div>
);
