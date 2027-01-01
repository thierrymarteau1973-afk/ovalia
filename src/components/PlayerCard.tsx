import React, { useEffect, useState } from 'react';
import { Award, PlaySquare, User, Volume2, X } from 'lucide-react';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { sanitizeText } from '../security/sanitize';
import { usePlayerPhoto } from '../services/playerPhotosService';
import { PlayerRecord, YouTubeVideoItem } from '../types/ovalia';
import { YouTubeCard } from './YouTubeCard';

interface PlayerCardProps {
  player: PlayerRecord;
  variant?: 'pro' | 'espoir';
  matchedYoutubeVideos?: YouTubeVideoItem[];
  voice?: VoiceAccessibilityAPI;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  variant = 'pro',
  matchedYoutubeVideos = [],
  voice,
}) => {
  const [modalMode, setModalMode] = useState<'profile' | 'honours' | 'videos' | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedPhoto = usePlayerPhoto(player.name, player.photoUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedPhoto]);

  const safePhoto = !imgFailed ? resolvedPhoto : null;
  const name = sanitizeText(player.name);
  const position = sanitizeText(player.position) || 'Poste non disponible';
  const club = sanitizeText(player.clubName);

  const videos = [
    ...(player.youtubeVideos || []),
    ...matchedYoutubeVideos,
  ].filter((v, idx, arr) => arr.findIndex((x) => x.videoId === v.videoId) === idx);

  const mensurations =
    player.heightCm || player.weightKg
      ? `${player.heightCm ? `${player.heightCm} cm` : 'Taille N/D'} • ${player.weightKg ? `${player.weightKg} kg` : 'Poids N/D'}`
      : 'Information non disponible';

  const birthOrAge = player.birthDate
    ? sanitizeText(player.birthDate)
    : player.age
      ? `${player.age} ans`
      : 'Information non disponible';

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const speakProfile = () => {
    if (!voice) return;
    const summaryParts = [
      `${name}, poste ${position}`,
      club ? `club ${club}` : '',
      `mensurations : ${mensurations}`,
      `âge : ${birthOrAge}`,
      variant === 'pro' && player.caps !== null && player.caps !== undefined
        ? `${player.caps} sélections`
        : '',
      player.honours && player.honours.length > 0 ? `palmarès : ${player.honours.join(', ')}` : '',
    ].filter(Boolean);
    voice.speakImmediate(summaryParts.join('. '));
  };

  return (
    <>
      <article
        onClick={() => setModalMode('profile')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setModalMode('profile');
          }
        }}
        className="twitch-card flex cursor-pointer flex-col justify-between rounded-xl p-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
        data-speak={`Ouvrir la fiche de ${name}, ${position}${club ? `, ${club}` : ''}`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#00A8FF]/45 bg-gradient-to-br from-[#1B2230] to-[#0E0E10]">
            {safePhoto ? (
              <img
                src={safePhoto}
                alt={name}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : initials ? (
              <span className="text-sm font-black text-[#FFD600]">{initials}</span>
            ) : (
              <User className="h-5 w-5 text-[#00A8FF]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <h4 className="truncate text-xs font-black text-white">{name}</h4>
                <p className="truncate text-[11px] font-bold text-[#00A8FF]">{position}</p>
                {club && <p className="truncate text-[10px] text-zinc-400">{club}</p>}
              </div>
              {voice && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakProfile();
                  }}
                  aria-label={`Bouton Lecture de la fiche de ${name}`}
                  data-speak={`Bouton Lecture de la fiche de ${name}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 px-2 py-1 text-[10px] font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10]"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Lecture</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <dl className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-[#0E0E10] p-2 text-[10px]">
          <div>
            <dt className="text-zinc-500">Gabarit</dt>
            <dd className="truncate font-semibold text-zinc-200">{mensurations}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Âge</dt>
            <dd className="font-semibold text-zinc-200">{birthOrAge}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Sélections</dt>
            <dd className="font-mono font-bold text-[#FFD600]">
              {player.caps !== null && player.caps !== undefined ? player.caps : '—'}
            </dd>
          </div>
        </dl>

        {variant === 'pro' && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setModalMode('honours');
              }}
              data-speak={`Palmarès de ${name}`}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#FFD600]/50 bg-[#FFD600]/10 px-2 py-1 text-[10px] font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10]"
            >
              <Award className="h-3 w-3" />
              Palmarès ({player.honours?.length || 0})
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setModalMode('videos');
              }}
              data-speak={`Vidéos YouTube de ${name}`}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#00A8FF]/50 bg-[#00A8FF]/15 px-2 py-1 text-[10px] font-black text-[#38BDF8] transition hover:bg-[#00A8FF] hover:text-[#0E0E10]"
            >
              <PlaySquare className="h-3 w-3" />
              Vidéos ({videos.length})
            </button>
          </div>
        )}
      </article>

      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMode(null);
          }}
        >
          <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00A8FF]/50 bg-[#141418] p-4 shadow-2xl sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#FFD600]/50 bg-[#0E0E10] text-sm font-black text-[#FFD600]">
                  {safePhoto ? (
                    <img
                      src={safePhoto}
                      alt={name}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    initials || <User className="h-6 w-6 text-[#00A8FF]" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#FFD600]">{name}</h3>
                  <p className="text-xs font-bold text-[#00A8FF]">
                    {position} • {club}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {voice && (
                  <button
                    type="button"
                    onClick={speakProfile}
                    data-speak={`Bouton Lecture de la fiche de ${name}`}
                    aria-label={`Bouton Lecture de la fiche de ${name}`}
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-[#FFD600] bg-[#FFD600] px-2.5 py-1.5 text-xs font-black text-[#0E0E10] hover:bg-yellow-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Lecture
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  aria-label="Fermer"
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mb-4 flex gap-2">
              {(
                [
                  ['profile', 'Fiche complète'],
                  ['honours', `Palmarès (${player.honours?.length || 0})`],
                  ['videos', `Vidéos (${videos.length})`],
                ] as const
              ).map(([tabId, tabLabel]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setModalMode(tabId)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    modalMode === tabId
                      ? 'bg-[#00A8FF] text-[#0E0E10]'
                      : 'border border-zinc-800 bg-[#0E0E10] text-zinc-300 hover:text-white'
                  }`}
                >
                  {tabLabel}
                </button>
              ))}
            </div>

            {modalMode === 'profile' && (
              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-[#0E0E10] p-4 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-zinc-500">Poste</dt>
                    <dd className="mt-0.5 font-bold text-white">{position}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Mensurations</dt>
                    <dd className="mt-0.5 font-bold text-white">{mensurations}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Âge</dt>
                    <dd className="mt-0.5 font-bold text-white">{birthOrAge}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Sélections</dt>
                    <dd className="mt-0.5 font-mono font-black text-[#FFD600]">
                      {player.caps !== null && player.caps !== undefined ? player.caps : 'Non renseigné'}
                    </dd>
                  </div>
                </dl>

                {player.honours && player.honours.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-black uppercase tracking-wider text-[#FFD600]">
                      Distinctions &amp; Palmarès
                    </h4>
                    <ul className="space-y-1.5 text-xs text-zinc-200">
                      {player.honours.map((h, i) => (
                        <li key={i} className="rounded-lg border border-zinc-800 bg-[#0E0E10] px-3 py-2">
                          {sanitizeText(h)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {modalMode === 'honours' &&
              (player.honours && player.honours.length > 0 ? (
                <ul className="space-y-2 text-xs text-zinc-200">
                  {player.honours.map((h, i) => (
                    <li key={i} className="rounded-xl border border-zinc-800 bg-[#0E0E10] px-3.5 py-2.5">
                      {sanitizeText(h)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-400">
                  Aucun palmarès individuel enregistré pour le moment.
                </p>
              ))}

            {modalMode === 'videos' &&
              (videos.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {videos.map((v) => (
                    <YouTubeCard key={v.videoId} video={v} compact />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  Aucune vidéo YouTube dédiée détectée dans le flux synchronisé pour {name}.
                </p>
              ))}
          </div>
        </div>
      )}
    </>
  );
};
