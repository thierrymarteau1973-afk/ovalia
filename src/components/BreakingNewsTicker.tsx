import React from 'react';
import { Moon, Radio } from 'lucide-react';
import { useArticleReader } from '../contexts/ArticleReaderContext';
import { sanitizeText, validateHttpsUrl } from '../security/sanitize';

export interface BreakingNewsItem {
  id: string;
  title: string;
  summary?: string;
  source: string;
  url: string;
  publishedAt: string;
}

interface BreakingNewsTickerProps {
  items: BreakingNewsItem[];
  lastCheckedAt?: string | null;
}

export const BreakingNewsTicker: React.FC<BreakingNewsTickerProps> = ({ items, lastCheckedAt }) => {
  const { openArticle } = useArticleReader();

  const validItems = items
    .map((item) => ({
      ...item,
      safeTitle: sanitizeText(item.title),
      safeSummary: sanitizeText(item.summary || ''),
      safeSource: sanitizeText(item.source),
      safeUrl: validateHttpsUrl(item.url),
    }))
    .filter((item) => item.safeTitle && item.safeUrl);

  return (
    <div
      className="breaking-ticker-container sticky top-[52px] z-30 flex h-9 w-full shrink-0 items-center overflow-hidden border-b border-[#00A8FF]/35 bg-[#12131A] shadow-md"
      role="region"
      aria-label="Infoline Breaking News rugby en continu"
    >
      {/* Pastille Infoline Breaking News */}
      <div className="z-10 flex h-full shrink-0 items-center gap-1.5 border-r border-[#FFD600]/40 bg-gradient-to-r from-[#00A8FF] to-[#0077CC] px-3 text-[11px] font-black uppercase tracking-wider text-[#0E0E10]">
        <Radio className="h-3.5 w-3.5 animate-pulse" />
        <span>Infoline</span>
      </div>

      {validItems.length === 0 ? (
        <div className="flex items-center gap-2 px-4 text-xs text-zinc-400">
          <span>
            Infoline rugby active — synchronisation des annonces en cours
            {lastCheckedAt
              ? ` (vérifié à ${new Date(lastCheckedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})`
              : ''}.
          </span>
        </div>
      ) : (
        <div className="relative flex-1 overflow-hidden">
          <div className="breaking-ticker-track items-center gap-8 px-4">
            {[...validItems, ...validItems].map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() =>
                  openArticle({
                    title: item.safeTitle,
                    summary: item.safeSummary,
                    source: item.safeSource,
                    url: item.safeUrl!,
                    publishedAt: item.publishedAt,
                  })
                }
                data-speak={`Infoline ${item.safeSource} : ${item.safeTitle}`}
                className="group inline-flex shrink-0 items-center gap-2 text-xs text-zinc-100 transition hover:text-[#FFD600] focus:outline-none"
              >
                <span className="rounded bg-[#FFD600]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#FFD600] ring-1 ring-[#FFD600]/35">
                  {item.safeSource}
                </span>
                <span className="font-semibold group-hover:underline">{item.safeTitle}</span>
                <Moon className="h-3 w-3 text-[#00A8FF] opacity-75 group-hover:opacity-100" />
                <span className="ml-3 text-[#00A8FF]/50">•</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
