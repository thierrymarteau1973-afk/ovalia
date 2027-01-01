import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  History,
  MessageSquareQuote,
  Search,
  Square,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
import { VERIFIED_RUGBY_QUOTES } from '../data/quotesCatalog';
import { RecordCategoryId, RecordEraId, VERIFIED_RUGBY_RECORDS } from '../data/recordsCatalog';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { sanitizeText, validateHttpsUrl } from '../security/sanitize';
import { CompetitionSportsData, RugbyHistoryBundle } from '../services/dataService';
import { RugbyBookItem, UserAccount } from '../types/ovalia';
import { PronosticsPanel } from './PronosticsPanel';
import { QuizPanel } from './QuizPanel';
import { YouTubeCard } from './YouTubeCard';

interface VestiaireViewProps {
  user: UserAccount | null;
  top14?: CompetitionSportsData;
  prod2?: CompetitionSportsData;
  books: RugbyBookItem[];
  booksUpdatedAt: string | null;
  history: RugbyHistoryBundle;
  voice: VoiceAccessibilityAPI;
  onBack: () => void;
  onOpenAuth: () => void;
}

export const VestiaireView: React.FC<VestiaireViewProps> = ({
  user,
  top14,
  prod2,
  books,
  booksUpdatedAt,
  history,
  voice,
  onBack,
  onOpenAuth,
}) => {
  const [activeTab, setActiveTab] = useState<'perles' | 'pronostics' | 'quiz' | 'records' | 'histoire' | 'bibliotheque'>('perles');
  const [quoteFilter, setQuoteFilter] = useState<'all' | 'humour' | 'celebres'>('all');
  const [recordCategory, setRecordCategory] = useState<'all' | RecordCategoryId>('all');
  const [recordEra, setRecordEra] = useState<'all' | RecordEraId>('all');
  const [historyPage, setHistoryPage] = useState<number>(1);
  const [bookQuery, setBookQuery] = useState('');

  const filteredQuotes = useMemo(() => {
    if (quoteFilter === 'all') return VERIFIED_RUGBY_QUOTES;
    if (quoteFilter === 'humour') {
      return VERIFIED_RUGBY_QUOTES.filter(
        (q) => q.scope === 'amateur' || q.id.startsWith('urios-') || q.id.startsWith('moscato-') || q.id.startsWith('laporte-') || q.id.startsWith('clocher-')
      );
    }
    return VERIFIED_RUGBY_QUOTES.filter(
      (q) => q.scope === 'pro' && !q.id.startsWith('moscato-') && !q.id.startsWith('laporte-')
    );
  }, [quoteFilter]);

  const filteredRecords = useMemo(() => {
    return VERIFIED_RUGBY_RECORDS.filter((r) => {
      if (recordCategory !== 'all' && r.category !== recordCategory) return false;
      if (recordEra !== 'all' && r.era !== recordEra) return false;
      return true;
    });
  }, [recordCategory, recordEra]);

  const filteredBooks = useMemo(() => {
    const q = bookQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q)
      );
    });
  }, [books, bookQuery]);

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
      {/* En-tête + 6 SOUS-ONGLETS BIEN VISIBLES */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            data-speak="Bouton Retour"
            aria-label="Retour"
            className="hidden items-center gap-1.5 rounded-xl border-2 border-[#FFD600] bg-[#FFD600] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300 lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4 stroke-[3]" />
            Retour
          </button>
          <div>
            <h1 className="text-lg font-black text-[#FFD600] sm:text-xl">Troisième mi-temps</h1>
            <p className="text-[11px] text-zinc-400">
              Perles &amp; Folklore des clochers, Pronostics, Quiz (/20), Records, Histoire &amp; Bibliothèque rugby.
            </p>
          </div>
        </div>

        {/* 6 SOUS-ONGLETS DE LA TROISIÈME MI-TEMPS */}
        <div className="no-scrollbar flex w-full flex-nowrap gap-1 overflow-x-auto rounded-xl border border-zinc-800 bg-[#141418] p-1 lg:w-auto lg:flex-wrap" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'perles'}
            onClick={() => setActiveTab('perles')}
            data-speak="Sous-onglet Perles, Humour et Citations Rugby"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'perles'
                ? 'bg-[#00A8FF] text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <MessageSquareQuote className="h-3.5 w-3.5" />
            Perles &amp; Citations ({VERIFIED_RUGBY_QUOTES.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pronostics'}
            onClick={() => setActiveTab('pronostics')}
            data-speak="Sous-onglet Pronostics Top 14 et Pro D2"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'pronostics'
                ? 'bg-amber-400 text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Pronostics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            onClick={() => setActiveTab('quiz')}
            data-speak="Sous-onglet Quiz Rugby noté sur 20"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'quiz'
                ? 'bg-violet-400 text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Quiz (/20)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'records'}
            onClick={() => setActiveTab('records')}
            data-speak="Sous-onglet Records du rugby"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'records'
                ? 'bg-emerald-400 text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Records ({VERIFIED_RUGBY_RECORDS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'histoire'}
            onClick={() => setActiveTab('histoire')}
            data-speak="Sous-onglet Histoire du rugby en deux pages"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'histoire'
                ? 'bg-sky-400 text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Histoire
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bibliotheque'}
            onClick={() => setActiveTab('bibliotheque')}
            data-speak="Sous-onglet Bibliothèque Rugby"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-black transition lg:py-1.5 ${
              activeTab === 'bibliotheque'
                ? 'bg-[#FFD600] text-[#0E0E10]'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Bibliothèque ({books.length})
          </button>
        </div>
      </div>

      {/* Zone de contenu défilable à l'intérieur du cadre unique */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {/* SOUS-ONGLET 1 : PERLES ET EXPRESSIONS RUGBY */}
        {activeTab === 'perles' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {(
                  [
                    ['all', `Toutes (${VERIFIED_RUGBY_QUOTES.length})`],
                    ['humour', 'Citations humoristiques & Clochers'],
                    ['celebres', 'Citations célèbres'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setQuoteFilter(key)}
                    data-speak={`Filtre ${label}`}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      quoteFilter === key
                        ? 'border-[#FFD600] bg-[#FFD600]/15 text-[#FFD600]'
                        : 'border-zinc-800 bg-[#18181B] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => voice.stop()}
                data-speak="Bouton Arrêter la lecture vocale"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#18181B] px-2.5 py-1 text-xs font-bold text-zinc-300 hover:border-rose-400 hover:text-rose-300"
              >
                <Square className="h-3 w-3" />
                Stop lecture
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredQuotes.map((item) => (
                <article
                  key={item.id}
                  className="twitch-card flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                          item.scope === 'pro'
                            ? 'bg-[#00A8FF]/20 text-[#38BDF8]'
                            : 'bg-[#FFD600]/20 text-[#FFD600]'
                        }`}
                      >
                        {item.scope === 'pro' ? 'Rugby Pro' : 'Clochers & Amateur'}
                      </span>
                      {!item.youtubeVideoId && (
                        <button
                          type="button"
                          onClick={() =>
                            voice.speakImmediate(`${item.quote}. ${item.author}. ${item.context}`)
                          }
                          aria-label={`Bouton Lecture de l'expression de ${item.author}`}
                          data-speak={`Bouton Lecture de la citation de ${item.author}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 px-2.5 py-1 text-xs font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Lecture
                        </button>
                      )}
                    </div>

                    {item.youtubeVideoId ? (
                      <div className="mb-3">
                        <YouTubeCard
                          compact
                          video={{
                            videoId: item.youtubeVideoId,
                            title: item.youtubeTitle || item.quote,
                            channelTitle: item.author,
                            publishedAt: '',
                            thumbnailUrl: `https://i.ytimg.com/vi/${item.youtubeVideoId}/hqdefault.jpg`,
                            watchUrl: `https://www.youtube.com/watch?v=${item.youtubeVideoId}`,
                            category: 'perle',
                          }}
                        />
                      </div>
                    ) : (
                      <blockquote className="mb-2.5 text-sm font-semibold leading-relaxed text-zinc-100">
                        {item.quote}
                      </blockquote>
                    )}

                    <div className="text-xs font-black text-[#00A8FF]">{item.author}</div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.context}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* SOUS-ONGLET 2 : PRONOSTICS */}
        {activeTab === 'pronostics' && (
          <PronosticsPanel
            user={user}
            top14={top14}
            prod2={prod2}
            voice={voice}
            onOpenAuth={onOpenAuth}
          />
        )}

        {/* SOUS-ONGLET 3 : QUIZ RUGBY (/20) */}
        {activeTab === 'quiz' && <QuizPanel user={user} voice={voice} />}

        {/* SOUS-ONGLET 4 : RECORDS DU RUGBY */}
        {activeTab === 'records' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-[#141418] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'Tous'],
                    ['gabarits', 'Gabarits'],
                    ['essais', 'Essais'],
                    ['buteurs', 'Buteurs'],
                    ['scores-titres', 'Scores & Titres'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRecordCategory(key)}
                    data-speak={`Filtrer les records : ${label}`}
                    className={`rounded-xl border px-3 py-1 text-xs font-bold transition ${
                      recordCategory === key
                        ? 'border-[#FFD600] bg-[#FFD600]/15 text-[#FFD600]'
                        : 'border-zinc-800 bg-[#0E0E10] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'Tout'],
                    ['histoire', 'Histoire'],
                    ['saison', 'Saison'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRecordEra(key)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      recordEra === key
                        ? 'border-[#00A8FF] bg-[#00A8FF]/20 text-[#38BDF8]'
                        : 'border-zinc-800 bg-[#0E0E10] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const speech = filteredRecords
                      .map((r) => `${r.title} : ${r.holder}, ${r.value}.`)
                      .join(' ');
                    voice.speakImmediate(speech || 'Aucun record sélectionné.');
                  }}
                  data-speak="Bouton Lecture globale des records affichés"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-3 py-1.5 text-xs font-black text-[#0E0E10] transition hover:bg-yellow-300"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Lecture sélection
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredRecords.map((rec) => (
                <article
                  key={rec.id}
                  className="twitch-card flex flex-col justify-between rounded-2xl p-4"
                  data-speak={`Record : ${rec.title}. ${rec.holder}, ${rec.value}`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#00A8FF]/20 px-2 py-0.5 text-[10px] font-black uppercase text-[#38BDF8]">
                        {rec.era === 'saison' ? 'Saison' : 'Histoire'} • {rec.competition}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          voice.speakImmediate(`${rec.title}. ${rec.holder} : ${rec.value}. ${rec.detail}`)
                        }
                        aria-label={`Bouton Lecture du record ${rec.title}`}
                        data-speak={`Bouton Lecture du record ${rec.title}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 px-2.5 py-1 text-[11px] font-black text-[#FFD600] hover:bg-[#FFD600] hover:text-[#0E0E10]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Lecture
                      </button>
                    </div>
                    <div className="mb-1.5 inline-block rounded-xl border border-[#FFD600]/40 bg-[#0E0E10] px-3 py-1 font-mono text-base font-black text-[#FFD600]">
                      {rec.value}
                    </div>
                    <h3 className="text-sm font-black text-white">{rec.title}</h3>
                    <p className="mt-0.5 text-xs font-bold text-[#00A8FF]">{rec.holder}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{rec.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* SOUS-ONGLET 4 : HISTOIRE DU RUGBY (2 PAGES) */}
        {activeTab === 'histoire' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#00A8FF]/35 bg-[#141418] p-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHistoryPage(1)}
                  data-speak="Histoire du rugby, page 1"
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                    historyPage === 1
                      ? 'bg-[#00A8FF] text-[#0E0E10]'
                      : 'border border-zinc-700 bg-[#0E0E10] text-zinc-300 hover:text-white'
                  }`}
                >
                  Page 1 / 2
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryPage(2)}
                  data-speak="Histoire du rugby, page 2"
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                    historyPage === 2
                      ? 'bg-[#FFD600] text-[#0E0E10]'
                      : 'border border-zinc-700 bg-[#0E0E10] text-zinc-300 hover:text-white'
                  }`}
                >
                  Page 2 / 2
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const activePageObj = history.pages.find((p) => p.pageNumber === historyPage);
                  const fullText = history.pages
                    .map((p) => `${p.title}. ${p.paragraphs.join(' ')}`)
                    .join(' ');
                  return (
                    <>
                      <button
                        type="button"
                        disabled={!activePageObj}
                        onClick={() => {
                          if (!activePageObj) return;
                          voice.speakImmediate(`${activePageObj.title}. ${activePageObj.paragraphs.join(' ')}`);
                        }}
                        data-speak={`Bouton Lecture de la page ${historyPage} de l'histoire du rugby`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-3.5 py-1.5 text-xs font-black text-[#0E0E10] hover:bg-yellow-300 disabled:opacity-40"
                      >
                        <Volume2 className="h-4 w-4" />
                        Lecture Page {historyPage}
                      </button>
                      <button
                        type="button"
                        disabled={!fullText}
                        onClick={() => voice.speakImmediate(fullText)}
                        data-speak="Bouton Lecture intégrale de l'histoire du rugby"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A8FF]/60 bg-[#00A8FF]/15 px-3 py-1.5 text-xs font-black text-[#38BDF8] hover:bg-[#00A8FF] hover:text-[#0E0E10] disabled:opacity-40"
                      >
                        <Volume2 className="h-4 w-4" />
                        Tout lire
                      </button>
                      <button
                        type="button"
                        onClick={() => voice.stop()}
                        data-speak="Bouton Arrêter la lecture vocale"
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-1.5 text-xs font-bold text-zinc-300 hover:border-rose-400 hover:text-rose-300"
                      >
                        <Square className="h-3.5 w-3.5" />
                        Stop
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>

            {(() => {
              const page = history.pages.find((p) => p.pageNumber === historyPage);
              if (!page) {
                return (
                  <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-5 text-xs text-zinc-400">
                    Texte historique en cours de chargement.
                  </div>
                );
              }
              return (
                <article className="mx-auto max-w-4xl rounded-2xl border border-zinc-800 bg-[#141418] p-5 shadow-twitch">
                  <div className="mb-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#00A8FF]">
                    Histoire du Rugby • Page {page.pageNumber} sur {history.pages.length}
                  </div>
                  <h2 className="mb-3 text-xl font-black text-[#FFD600]">{sanitizeText(page.title)}</h2>
                  <div className="space-y-3 text-sm leading-relaxed text-zinc-200">
                    {page.paragraphs.map((para, i) => (
                      <p key={i}>{sanitizeText(para)}</p>
                    ))}
                  </div>
                </article>
              );
            })()}
          </div>
        )}

        {/* SOUS-ONGLET 5 : BIBLIOTHÈQUE RUGBY */}
        {activeTab === 'bibliotheque' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  value={bookQuery}
                  onChange={(e) => setBookQuery(e.target.value)}
                  placeholder="Rechercher un livre, un auteur ou un éditeur..."
                  className="w-full rounded-xl border border-zinc-700 bg-[#141418] py-2 pl-9 pr-3 text-xs text-white focus:border-[#FFD600] focus:outline-none"
                />
              </div>
              {booksUpdatedAt && (
                <span className="text-[11px] text-zinc-400">
                  Actualisée le {new Date(booksUpdatedAt).toLocaleDateString('fr-FR')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredBooks.map((book) => {
                const safeCover = validateHttpsUrl(book.coverUrl);
                const safeTitle = sanitizeText(book.title);
                const safeAuthor = sanitizeText(book.author);
                const safePublisher = sanitizeText(book.publisher);
                const safeSummary = sanitizeText(book.summary);
                return (
                  <article key={book.id} className="twitch-card flex gap-3.5 rounded-2xl p-3.5">
                    <div className="h-32 w-22 shrink-0 overflow-hidden rounded-xl border border-zinc-700 bg-[#0E0E10]">
                      {safeCover ? (
                        <img
                          src={safeCover}
                          alt={`Couverture : ${safeTitle}`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-[10px] text-zinc-500">
                          <BookOpen className="mb-1 h-5 w-5 text-[#00A8FF]" />
                          Livre
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <h3 className="line-clamp-2 text-xs font-black text-white">{safeTitle}</h3>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#00A8FF]">{safeAuthor}</p>
                        <p className="text-[10px] text-zinc-400">
                          {safePublisher} • {sanitizeText(book.publishedDate)}
                        </p>
                        <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-zinc-300">
                          {safeSummary}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            voice.speakImmediate(`${safeTitle}, par ${safeAuthor}. ${safeSummary}`)
                          }
                          aria-label={`Bouton Lecture du résumé de ${safeTitle}`}
                          data-speak={`Bouton Lecture du résumé du livre ${safeTitle}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 px-2.5 py-1 text-[11px] font-black text-[#FFD600] hover:bg-[#FFD600] hover:text-[#0E0E10]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Lecture
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
