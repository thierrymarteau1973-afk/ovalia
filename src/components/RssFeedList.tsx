import React from 'react';
import { Clock, Moon, Newspaper } from 'lucide-react';
import { useArticleReader } from '../contexts/ArticleReaderContext';
import { sanitizeText, validateHttpsUrl } from '../security/sanitize';
import { RssArticle } from '../types/ovalia';
import { SpeakButton } from './SpeakButton';

interface RssFeedListProps {
  title?: string;
  articles: RssArticle[];
  emptyMessage?: string;
  maxItems?: number;
}

export const RssFeedList: React.FC<RssFeedListProps> = ({
  title = 'Annonces & Dépêches RSS (Mode sombre, zéro cookie)',
  articles,
  emptyMessage = 'Information non disponible pour ce flux pour le moment.',
  maxItems = 12,
}) => {
  const { openArticle } = useArticleReader();

  const valid = articles
    .map((a) => ({
      ...a,
      safeTitle: sanitizeText(a.title),
      safeSummary: sanitizeText(a.summary || ''),
      safeSource: sanitizeText(a.source),
      safeUrl: validateHttpsUrl(a.url),
    }))
    .filter((a) => a.safeTitle && a.safeUrl)
    .slice(0, maxItems);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#00A8FF]">
          <Newspaper className="h-4 w-4 text-[#FFD600]" />
          {title}
        </h3>
        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
          <Moon className="h-3 w-3" />
          {valid.length} annonce(s) • Mode sombre sans cookies ni abonnement
        </span>
      </div>

      {valid.length === 0 ? (
        <p className="rounded-xl border border-zinc-800/80 bg-[#0E0E10] p-3.5 text-xs text-zinc-400">
          {emptyMessage}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {valid.map((article, idx) => {
            const dt = new Date(article.publishedAt);
            const dateStr = Number.isNaN(dt.getTime())
              ? ''
              : dt.toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });

            return (
              <div
                key={`${article.id}-${idx}`}
                role="button"
                tabIndex={0}
                onClick={() =>
                  openArticle({
                    title: article.safeTitle,
                    summary: article.safeSummary,
                    source: article.safeSource,
                    url: article.safeUrl!,
                    publishedAt: article.publishedAt,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openArticle({
                      title: article.safeTitle,
                      summary: article.safeSummary,
                      source: article.safeSource,
                      url: article.safeUrl!,
                      publishedAt: article.publishedAt,
                    });
                  }
                }}
                data-speak={`Annonce ${article.safeSource} : ${article.safeTitle}`}
                className="twitch-card group flex cursor-pointer flex-col justify-between rounded-xl p-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8FF]"
              >
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                    <span className="rounded bg-[#00A8FF]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                      {article.safeSource}
                    </span>
                    {dateStr && (
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Clock className="h-3 w-3" />
                        {dateStr}
                      </span>
                    )}
                  </div>
                  <h4 className="line-clamp-2 text-xs font-bold text-zinc-100 group-hover:text-[#FFD600]">
                    {article.safeTitle}
                  </h4>
                  {article.safeSummary && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-zinc-400">{article.safeSummary}</p>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00A8FF] group-hover:text-[#FFD600]">
                    <Moon className="h-3 w-3" />
                    <span>Lire en mode sombre</span>
                  </span>
                  <SpeakButton
                    compact
                    label="Lecture"
                    speakLabel={`Bouton Lecture de l'annonce ${article.safeSource}`}
                    text={`${article.safeSource}. ${article.safeTitle}. ${article.safeSummary || ''}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
