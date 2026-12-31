import React from 'react';
import { Volume2 } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';

interface SpeakButtonProps {
  text: string;
  label?: string;
  speakLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Bouton « Lecture » haute visibilité, systématiquement cité au survol par la voix neurale
 * (data-speak commence par « Bouton Lecture ») et lisible d'un clic sur chaque carte ou vue.
 */
export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  label = 'Lecture',
  speakLabel,
  compact = false,
  className = '',
}) => {
  const voice = useVoice();
  if (!voice || !text.trim()) return null;

  const hoverAnnouncement = speakLabel || `Bouton ${label}`;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        voice.speakImmediate(text);
      }}
      aria-label={hoverAnnouncement}
      data-speak={hoverAnnouncement}
      title={hoverAnnouncement}
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] ${
        compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
      } ${className}`}
    >
      <Volume2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{label}</span>
    </button>
  );
};
