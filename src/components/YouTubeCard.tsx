import React from 'react';
import { Play } from 'lucide-react';
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  SAFE_LINK_PROPS,
  sanitizeText,
} from '../security/sanitize';
import { YouTubeVideoItem } from '../types/ovalia';

interface YouTubeCardProps {
  video: YouTubeVideoItem;
  compact?: boolean;
}

/**
 * Règle absolue Section 8 : 100 % des liens YouTube sont affichés sous forme
 * de vignettes cliquables (miniature officielle + titre), jamais en lien texte seul.
 */
export const YouTubeCard: React.FC<YouTubeCardProps> = ({ video, compact = false }) => {
  const safeId = extractYouTubeId(video.videoId || video.watchUrl);
  if (!safeId) return null;

  const title = sanitizeText(video.title) || 'Vidéo YouTube rugby';
  const channel = sanitizeText(video.channelTitle);
  const thumb = getYouTubeThumbnailUrl(safeId);
  const watchUrl = getYouTubeWatchUrl(safeId);
  const dateLabel = video.publishedAt
    ? new Date(video.publishedAt).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <a
      href={watchUrl}
      {...SAFE_LINK_PROPS}
      data-speak={`Vidéo YouTube : ${title}${channel ? `, chaîne ${channel}` : ''}`}
      className="twitch-card group flex flex-col overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <img
          src={thumb}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/10">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600/95 text-white shadow-lg transition group-hover:scale-110 group-hover:bg-[#FFD600] group-hover:text-[#0E0E10]">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#FFD600]">
          YouTube
        </span>
      </div>

      <div className={compact ? 'p-2.5' : 'p-3.5'}>
        <h4 className="line-clamp-2 text-sm font-bold leading-snug text-zinc-100 group-hover:text-[#FFD600]">
          {title}
        </h4>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="truncate font-semibold text-[#00A8FF]">{channel || 'Chaîne officielle'}</span>
          {dateLabel && <span className="shrink-0">{dateLabel}</span>}
        </div>
      </div>
    </a>
  );
};
