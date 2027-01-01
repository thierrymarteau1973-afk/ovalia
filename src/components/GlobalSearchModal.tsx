import React, { useMemo, useState } from 'react';
import { BookOpen, MessageSquareQuote, Newspaper, Search, Shield, X } from 'lucide-react';
import { CLUBS_CATALOG } from '../data/clubsCatalog';
import { VERIFIED_RUGBY_QUOTES } from '../data/quotesCatalog';
import { SAFE_LINK_PROPS, sanitizeText, validateHttpsUrl } from '../security/sanitize';
import { OvaliaLiveBundle } from '../services/dataService';
import { YouTubeCard } from './YouTubeCard';

interface GlobalSearchModalProps {
  open: boolean;
  bundle: OvaliaLiveBundle;
  onClose: () => void;
  onSelectClub: (slug: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  bundle,
  onClose,
  onSelectClub,
}) => {
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (q.length < 2) return null;
    return {
      clubs: CLUBS_CATALOG.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.divisionLabel.toLowerCase().includes(q) ||
          (c.postalCode && c.postalCode.includes(q))
      ).slice(0, 6),
      articles: bundle.rss.articles
        .filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            (a.summary || '').toLowerCase().includes(q) ||
            a.source.toLowerCase().includes(q)
        )
        .slice(0, 6),
      videos: bundle.youtube.videos
        .filter(
          (v) =>
            v.title.toLowerCase().includes(q) || v.channelTitle.toLowerCase().includes(q)
        )
        .slice(0, 4),
      books: bundle.books.books
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            b.summary.toLowerCase().includes(q)
        )
        .slice(0, 4),
      quotes: VERIFIED_RUGBY_QUOTES.filter(
        (it) =>
          it.quote.toLowerCase().includes(q) ||
          it.author.toLowerCase().includes(q) ||
          it.context.toLowerCase().includes(q)
      ).slice(0, 4),
    };
  }, [q, bundle]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 p-2 pt-3 backdrop-blur-sm sm:p-4 sm:pt-14"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche universelle OVALIA"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-2xl border border-[#00A8FF]/55 bg-[#141418] p-4 shadow-twitch sm:p-5">
        <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
          <Search className="h-5 w-5 text-[#00A8FF]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un club, un article RSS, une vidéo YouTube, un livre ou une perle rugby..."
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
          {!results ? (
            <p className="text-xs text-zinc-400">
              Saisissez au moins 2 caractères (ex. « Stade Montois », « Saint-Sever », « Toulouse », « Élite 1 », « Albaladejo », « 6 Nations »)…
            </p>
          ) : (
            <>
              {results.clubs.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase text-[#FFD600]">
                    <Shield className="h-3.5 w-3.5" /> Clubs ({results.clubs.length})
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {results.clubs.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => {
                          onSelectClub(c.slug);
                          onClose();
                        }}
                        className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-2.5 text-left text-xs hover:border-[#FFD600]"
                      >
                        <div className="font-bold text-white">{c.name}</div>
                        <div className="text-[11px] text-zinc-400">
                          {c.city} • {c.divisionLabel}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.videos.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-black uppercase text-[#00A8FF]">
                    Vidéos YouTube ({results.videos.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {results.videos.map((v) => (
                      <YouTubeCard key={v.videoId} video={v} compact />
                    ))}
                  </div>
                </div>
              )}

              {results.articles.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase text-[#00A8FF]">
                    <Newspaper className="h-3.5 w-3.5" /> Articles RSS ({results.articles.length})
                  </h3>
                  <div className="space-y-2">
                    {results.articles.map((a) => {
                      const href = validateHttpsUrl(a.url);
                      if (!href) return null;
                      return (
                        <a
                          key={a.id}
                          href={href}
                          {...SAFE_LINK_PROPS}
                          className="block rounded-xl border border-zinc-800 bg-[#0E0E10] p-3 text-xs hover:border-[#00A8FF]"
                        >
                          <span className="font-bold text-[#FFD600]">{sanitizeText(a.source)}</span>
                          <span className="mx-2 text-zinc-600">•</span>
                          <span className="font-semibold text-white">{sanitizeText(a.title)}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {results.books.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase text-[#FFD600]">
                    <BookOpen className="h-3.5 w-3.5" /> Bibliothèque Rugby ({results.books.length})
                  </h3>
                  <div className="space-y-2">
                    {results.books.map((b) => {
                      const href = validateHttpsUrl(b.infoUrl);
                      if (!href) return null;
                      return (
                        <a
                          key={b.id}
                          href={href}
                          {...SAFE_LINK_PROPS}
                          className="block rounded-xl border border-zinc-800 bg-[#0E0E10] p-3 text-xs hover:border-[#FFD600]"
                        >
                          <div className="font-bold text-white">{sanitizeText(b.title)}</div>
                          <div className="text-[11px] text-zinc-400">
                            {sanitizeText(b.author)} • {sanitizeText(b.publisher)}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {results.quotes.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase text-[#00A8FF]">
                    <MessageSquareQuote className="h-3.5 w-3.5" /> Perles &amp; Citations ({results.quotes.length})
                  </h3>
                  <div className="space-y-2">
                    {results.quotes.map((it) => (
                      <div key={it.id} className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-3 text-xs">
                        <p className="font-semibold text-zinc-100">{it.quote}</p>
                        <p className="mt-1 text-[11px] text-[#FFD600]">{it.author}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {results.clubs.length === 0 &&
                results.articles.length === 0 &&
                results.videos.length === 0 &&
                results.books.length === 0 &&
                results.quotes.length === 0 && (
                  <p className="text-xs text-zinc-400">Aucun résultat vérifié trouvé pour « {query} ».</p>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
