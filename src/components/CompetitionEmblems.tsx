import React from 'react';

/**
 * Sigles graphiques haute lisibilité pour les compétitions et les Équipes de France.
 * 100% vectoriels, zéro dépendance externe fragile, contraste optimisé thème sombre Twitch.
 */

export const Top14Emblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Sigle TOP 14">
    <defs>
      <linearGradient id="t14g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#B8860B" />
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="108" height="108" rx="22" fill="#0E0E10" stroke="url(#t14g)" strokeWidth="4" />
    <text x="60" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900" letterSpacing="3">TOP</text>
    <text x="60" y="92" textAnchor="middle" fill="url(#t14g)" fontSize="48" fontWeight="900">14</text>
  </svg>
);

export const ProD2Emblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Sigle PRO D2">
    <defs>
      <linearGradient id="pd2g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#00A8FF" />
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="108" height="108" rx="22" fill="#0E0E10" stroke="url(#pd2g)" strokeWidth="4" />
    <text x="60" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900" letterSpacing="3">PRO</text>
    <text x="60" y="92" textAnchor="middle" fill="url(#pd2g)" fontSize="44" fontWeight="900">D2</text>
  </svg>
);

export const Elite1Emblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Sigle ÉLITE 1 Féminine">
    <rect x="6" y="6" width="108" height="108" rx="22" fill="#0E0E10" stroke="#FFD600" strokeWidth="4" />
    <text x="60" y="42" textAnchor="middle" fill="#38BDF8" fontSize="18" fontWeight="900" letterSpacing="2">ÉLITE</text>
    <text x="60" y="88" textAnchor="middle" fill="#FFD600" fontSize="46" fontWeight="900">1</text>
    <text x="60" y="104" textAnchor="middle" fill="#E4E4E7" fontSize="10" fontWeight="800" letterSpacing="2">FÉMININE</text>
  </svg>
);

export const Elite2Emblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Sigle ÉLITE 2 Féminine">
    <rect x="6" y="6" width="108" height="108" rx="22" fill="#0E0E10" stroke="#00A8FF" strokeWidth="4" />
    <text x="60" y="42" textAnchor="middle" fill="#FFD600" fontSize="18" fontWeight="900" letterSpacing="2">ÉLITE</text>
    <text x="60" y="88" textAnchor="middle" fill="#00A8FF" fontSize="46" fontWeight="900">2</text>
    <text x="60" y="104" textAnchor="middle" fill="#E4E4E7" fontSize="10" fontWeight="800" letterSpacing="2">FÉMININE</text>
  </svg>
);

export const EuropeCupEmblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Sigle Coupes d'Europe EPCR">
    <rect x="6" y="6" width="108" height="108" rx="22" fill="#0C1730" stroke="#00A8FF" strokeWidth="4" />
    {/* Étoiles européennes en arc */}
    <circle cx="60" cy="24" r="3" fill="#FFD600" />
    <circle cx="38" cy="30" r="2.8" fill="#FFD600" />
    <circle cx="82" cy="30" r="2.8" fill="#FFD600" />
    <circle cx="24" cy="46" r="2.5" fill="#FFD600" />
    <circle cx="96" cy="46" r="2.5" fill="#FFD600" />
    {/* Trophée stylisé */}
    <path d="M40 42 H80 L73 74 Q60 85 47 74 Z" fill="none" stroke="#FFD600" strokeWidth="4" />
    <path d="M52 84 H68 M60 79 V96 M46 96 H74" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

export const FranceRugbyCoqEmblem: React.FC<{ className?: string }> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Blason Coq France Rugby">
    <defs>
      <linearGradient id="frShield" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#002654" />
        <stop offset="100%" stopColor="#00449E" />
      </linearGradient>
    </defs>
    {/* Écusson France */}
    <path
      d="M22 14 H98 V64 C98 88 78 104 60 110 C42 104 22 88 22 64 Z"
      fill="url(#frShield)"
      stroke="#FFD600"
      strokeWidth="3.5"
    />
    {/* Bande tricolore haute */}
    <rect x="26" y="18" width="22" height="6" fill="#0055A4" />
    <rect x="48" y="18" width="24" height="6" fill="#FFFFFF" />
    <rect x="72" y="18" width="22" height="6" fill="#EF4135" />
    {/* Coq héraldique stylisé */}
    <path
      d="M66 34 C72 30 78 32 76 38 C81 40 82 46 76 49 C73 51 74 58 78 65 C83 72 78 82 66 84 L62 94 H54 L56 84 C44 82 38 72 42 60 C46 50 56 48 61 42 C61 37 63 35 66 34 Z"
      fill="#FFD600"
    />
    <circle cx="71" cy="40" r="2" fill="#002654" />
    <path d="M77 41 L84 43 L77 45 Z" fill="#EF4135" />
  </svg>
);
