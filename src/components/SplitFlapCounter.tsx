import React, { useEffect, useRef, useState } from 'react';

interface SplitFlapCounterProps {
  value: number;
  minDigits?: number;
  onClick: () => void;
}

/**
 * Onglet Compteur Administrateur style panneau mécanique à volets rabattables (aéroport).
 * - Strictement réservé au compte Administrateur (rendu conditionné par le parent).
 * - N'affiche JAMAIS le mot « Statistiques » : uniquement les volets mécaniques numériques.
 * - Bascule fluide de chaque volet à chaque changement de chiffre en temps réel.
 */
export const SplitFlapCounter: React.FC<SplitFlapCounterProps> = ({
  value,
  minDigits = 4,
  onClick,
}) => {
  const safeVal = Math.max(0, Math.floor(value));
  const formatted = String(safeVal).padStart(minDigits, '0');
  const prevRef = useRef<string>(formatted);
  const [flippingIndices, setFlippingIndices] = useState<Set<number>>(new Set());

  useEffect(() => {
    const prev = prevRef.current.padStart(formatted.length, '0');
    const changed = new Set<number>();
    for (let i = 0; i < formatted.length; i++) {
      if (formatted[i] !== prev[i]) changed.add(i);
    }
    prevRef.current = formatted;

    if (changed.size > 0) {
      setFlippingIndices(changed);
      const timer = window.setTimeout(() => setFlippingIndices(new Set()), 480);
      return () => window.clearTimeout(timer);
    }
  }, [formatted]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Compteur administrateur : ${safeVal} inscrit${safeVal > 1 ? 's' : ''}`}
      data-speak={`Compteur administrateur, ${safeVal} inscrit${safeVal > 1 ? 's' : ''}, cliquer pour ouvrir le tableau de bord`}
      title={`${safeVal} inscrit(s)`}
      className="group inline-flex items-center gap-0.5 rounded-xl border border-[#FFD600]/55 bg-[#090A0D] px-1.5 py-1 shadow-twitch transition hover:border-[#00A8FF] hover:shadow-electric focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] sm:gap-1 sm:px-2.5 sm:py-1.5"
    >
      <span className="mr-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399] sm:mr-1 sm:h-2 sm:w-2" aria-hidden="true" />
      <div className="flex items-center gap-0.5 sm:gap-1" aria-hidden="true">
        {formatted.split('').map((digit, idx) => (
          <span
            key={idx}
            className={`split-flap-cell inline-flex h-6 w-4 items-center justify-center rounded-md border border-zinc-700/90 font-mono text-xs font-black tracking-tight text-[#FFD600] sm:h-8 sm:w-6 sm:text-lg ${
              flippingIndices.has(idx) ? 'animate-flap-down' : ''
            }`}
          >
            {digit}
          </span>
        ))}
      </div>
    </button>
  );
};
