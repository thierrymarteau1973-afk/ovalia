import React, { useEffect, useState } from 'react';
import { Clock, Loader2, Moon, Newspaper, ShieldCheck, Volume2, X } from 'lucide-react';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { sanitizeText, validateHttpsUrl } from '../security/sanitize';
import { ReaderArticleInput } from '../contexts/ArticleReaderContext';

interface ReaderApiPayload {
  ok: boolean;
  title?: string;
  summary?: string;
  source?: string;
  paywalled?: boolean;
  paragraphs?: string[];
  error?: string;
}

interface ArticleReaderModalProps {
  article: ReaderArticleInput | null;
  voice?: VoiceAccessibilityAPI;
  onClose: () => void;
}

export const ArticleReaderModal: React.FC<ArticleReaderModalProps> = ({
  article,
  voice,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<ReaderApiPayload | null>(null);

  useEffect(() => {
    if (!article) {
      setExtracted(null);
      setLoading(false);
      return;
    }

    const safeUrl = validateHttpsUrl(article.url);
    if (!safeUrl) return;

    const controller = new AbortController();
    setLoading(true);
    setExtracted(null);

    fetch(`/api/reader?url=${encodeURIComponent(safeUrl)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReaderApiPayload | null) => {
        if (data) setExtracted(data);
      })
      .catch(() => {
        // Repli propre sur le résumé RSS déjà présent
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [article]);

  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article) return null;

  const safeTitle = sanitizeText(extracted?.title || article.title);
  const safeSource = sanitizeText(article.source || extracted?.source || 'Presse Rugby');
  const safeSummary = sanitizeText(article.summary || extracted?.summary || '');
  const paragraphs = (extracted?.paragraphs || [])
    .map((p) => sanitizeText(p))
    .filter((p) => p.length > 0 && p !== safeSummary);

  const dateLabel = article.publishedAt
    ? (() => {
        const dt = new Date(article.publishedAt);
        return Number.isNaN(dt.getTime())
          ? ''
          : dt.toLocaleString('fr-FR', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
      })()
    : '';

  const handleReadAloud = () => {
    if (!voice) return;
    const fullText = [safeTitle, safeSummary, ...paragraphs.slice(0, 4)].filter(Boolean).join('. ');
    voice.speakImmediate(fullText);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Lecture sombre : ${safeTitle}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#00A8FF]/50 bg-[#0E0E10] text-zinc-100 shadow-2xl">
        {/* Barre supérieure du lecteur sombre sans cookies ni popups d'abonnement */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-[#141418] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#00A8FF]/20 px-2.5 py-1 font-black uppercase text-[#38BDF8]">
              <Newspaper className="h-3.5 w-3.5" />
              {safeSource}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
              <Moon className="h-3 w-3" />
              Mode sombre • Zéro cookie • Zéro abonnement
            </span>
            {dateLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                <Clock className="h-3 w-3" />
                {dateLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {voice && (
              <button
                type="button"
                onClick={handleReadAloud}
                data-speak="Bouton Lecture de l'annonce complète"
                aria-label="Bouton Lecture de l'annonce complète"
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FFD600] bg-[#FFD600] px-3 py-1.5 text-xs font-black text-[#0E0E10] transition hover:bg-yellow-300"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Lecture</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l'annonce"
              className="rounded-lg border border-zinc-700 bg-[#18181B] p-1.5 text-zinc-300 transition hover:border-[#FFD600] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Corps de l'annonce en mode sombre pur */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <h2 className="text-lg font-black leading-snug text-[#FFD600] sm:text-xl">
            {safeTitle}
          </h2>

          {safeSummary && (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-sm font-medium leading-relaxed text-zinc-100">
              {safeSummary}
            </p>
          )}

          {loading && (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#141418] px-4 py-3 text-xs text-[#38BDF8]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Extraction propre de l’annonce en mode sombre (sans cookies ni fenêtre d’abonnement)…</span>
            </div>
          )}

          {!loading && paragraphs.length > 0 && (
            <div className="space-y-3 text-sm leading-relaxed text-zinc-200">
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          )}

          {!loading && paragraphs.length === 0 && !safeSummary && (
            <p className="rounded-xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
              Seul le titre de cette annonce est diffusé dans le flux RSS ouvert de {safeSource}.
            </p>
          )}

          {!loading && extracted?.paywalled && (
            <div className="rounded-xl border border-[#FFD600]/30 bg-[#18181B] px-4 py-2.5 text-xs text-zinc-400">
              Extrait complet gratuit affiché directement dans OVALIA — aucune fenêtre d’abonnement ni bandeau de cookies n’est ouvert.
            </div>
          )}
        </div>

        {/* Pied de modale propre */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#141418] px-4 py-2.5 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00A8FF]" />
            Lecture intégrée OVALIA : aucun cookie tiers déposé, aucune redirection publicitaire.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#00A8FF] px-3.5 py-1.5 text-xs font-black text-[#0E0E10] transition hover:bg-sky-300"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
