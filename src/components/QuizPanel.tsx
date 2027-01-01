import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  History,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  buildQuizSession,
  QUIZ_THEMES,
  QuizQuestion,
  QuizThemeId,
} from '../data/quizCatalog';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { UserAccount } from '../types/ovalia';

const QUIZ_HISTORY_KEY = 'ovalia_quiz_history_v1';

interface QuizHistoryEntry {
  id: string;
  dateIso: string;
  theme: QuizThemeId;
  score20: number;
  total: 20;
}

interface QuizAnswerRecord {
  question: QuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
}

interface QuizPanelProps {
  user: UserAccount | null;
  voice: VoiceAccessibilityAPI;
}

function getStorageUserKey(user: UserAccount | null): string {
  return user?.id || 'guest';
}

function loadQuizHistory(userKey: string): QuizHistoryEntry[] {
  try {
    const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, QuizHistoryEntry[]>;
    const list = parsed?.[userKey];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveQuizHistory(userKey: string, list: QuizHistoryEntry[]): void {
  try {
    const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, QuizHistoryEntry[]>) : {};
    all[userKey] = list.slice(0, 20);
    localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

function getGradeFeedback(score20: number): {
  label: string;
  colorText: string;
  barColor: string;
} {
  if (score20 <= 4) {
    return {
      label: 'Carton rouge ! Retour à l’école de rugby',
      colorText: 'text-rose-400',
      barColor: 'from-rose-600 to-rose-400',
    };
  }
  if (score20 <= 9) {
    return {
      label: 'En-avant ! Encore un peu d’entraînement',
      colorText: 'text-amber-400',
      barColor: 'from-rose-500 to-amber-400',
    };
  }
  if (score20 <= 12) {
    return {
      label: 'Dans les clous, juste la moyenne du vestiaire',
      colorText: 'text-[#38BDF8]',
      barColor: 'from-amber-400 to-[#00A8FF]',
    };
  }
  if (score20 <= 15) {
    return {
      label: 'Solide titulaire ! Belle vision du jeu',
      colorText: 'text-emerald-400',
      barColor: 'from-[#00A8FF] to-emerald-400',
    };
  }
  if (score20 <= 18) {
    return {
      label: 'Niveau international ! Bonus offensif assuré',
      colorText: 'text-lime-300',
      barColor: 'from-emerald-400 to-[#FFD600]',
    };
  }
  return {
    label: 'Grand Chelem & Bouclier de Brennus !',
    colorText: 'text-[#FFD600]',
    barColor: 'from-[#00A8FF] via-[#FFD600] to-emerald-400',
  };
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const THEME_BADGE_MAP: Record<Exclude<QuizThemeId, 'mixte'>, string> = {
  'regles-terrain': 'Règles & Terrain',
  'france-clubs': 'Clubs & France',
  'europe-histoire': 'Europe & Histoire',
};

export const QuizPanel: React.FC<QuizPanelProps> = ({ user, voice }) => {
  const userKey = getStorageUserKey(user);
  const [theme, setTheme] = useState<QuizThemeId>('mixte');
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => buildQuizSession('mixte'));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const [showCorrection, setShowCorrection] = useState(true);
  const [history, setHistory] = useState<QuizHistoryEntry[]>(() => loadQuizHistory(userKey));

  useEffect(() => {
    setHistory(loadQuizHistory(userKey));
  }, [userKey]);

  const startNewSession = (nextTheme: QuizThemeId = theme) => {
    setTheme(nextTheme);
    setQuestions(buildQuizSession(nextTheme));
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setFinished(false);
    setShowCorrection(true);
  };

  const liveScore = useMemo(
    () => answers.filter((a) => a.isCorrect).length,
    [answers]
  );

  const historyStats = useMemo(() => {
    if (history.length === 0) return { best: null as number | null, avg: null as string | null, count: 0 };
    const best = Math.max(...history.map((h) => h.score20));
    const sum = history.reduce((acc, h) => acc + h.score20, 0);
    const avg = (sum / history.length).toFixed(1).replace('.', ',');
    return { best, avg, count: history.length };
  }, [history]);

  const currentQuestion = questions[currentIndex];
  const grade = getGradeFeedback(liveScore);

  const handleChooseOption = (idx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    setAnswers((prev) => [
      ...prev,
      { question: currentQuestion, selectedIndex: idx, isCorrect },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      return;
    }
    const finalScore = answers.filter((a) => a.isCorrect).length;
    const entry: QuizHistoryEntry = {
      id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateIso: new Date().toISOString(),
      theme,
      score20: finalScore,
      total: 20,
    };
    const updated = [entry, ...history].slice(0, 20);
    setHistory(updated);
    saveQuizHistory(userKey, updated);
    setFinished(true);
  };

  const speakCurrentQuestion = () => {
    if (!currentQuestion) return;
    const optsSpeech = currentQuestion.options
      .map((opt, i) => `Réponse ${OPTION_LETTERS[i]} : ${opt}`)
      .join('. ');
    voice.speakImmediate(`${currentQuestion.question}. ${optsSpeech}`);
  };

  return (
    <div className="space-y-4">
      {/* Bandeau supérieur : Stats /20 + Sélection du thème */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/40 bg-[#141418] p-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/50 bg-violet-500/15 text-violet-300">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#FFD600]">
              Quiz Rugby — Note officielle sur 20 (/20)
            </h2>
            <p className="text-xs text-zinc-400">
              20 questions tirées d’une banque de 70 questions vérifiées (1823 à nos jours) • Règles, clubs (M &amp; F), Europe &amp; Histoire.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-zinc-800 bg-[#0E0E10] px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Meilleure</div>
            <div className="font-mono text-sm font-black text-[#FFD600]">
              {historyStats.best !== null ? `${historyStats.best} / 20` : '— / 20'}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#0E0E10] px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Moyenne</div>
            <div className="font-mono text-sm font-black text-[#38BDF8]">
              {historyStats.avg !== null ? `${historyStats.avg} / 20` : '— / 20'}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#0E0E10] px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Séries</div>
            <div className="font-mono text-sm font-black text-zinc-200">{historyStats.count}</div>
          </div>
          <button
            type="button"
            onClick={() => startNewSession(theme)}
            data-speak="Bouton Nouvelle série de 20 questions"
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-400 px-3.5 py-2 text-xs font-black text-[#0E0E10] transition hover:bg-violet-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Nouvelle série
          </button>
        </div>
      </div>

      {/* Sélecteur des 4 thèmes */}
      <div className="flex flex-wrap gap-1.5">
        {QUIZ_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => startNewSession(t.id)}
            data-speak={`Thème de quiz : ${t.label}`}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              theme === t.id
                ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                : 'border-zinc-800 bg-[#141418] text-zinc-400 hover:border-zinc-600 hover:text-white'
            }`}
            title={t.description}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!finished && currentQuestion && (
        <section className="space-y-4">
          {/* Barre de progression & score en direct */}
          <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-[#38BDF8]">
                Question {currentIndex + 1} / {questions.length}
              </span>
              <span className="rounded-lg border border-[#FFD600]/40 bg-[#0E0E10] px-2.5 py-0.5 font-mono font-black text-[#FFD600]">
                Score en direct : {liveScore} / 20
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0E0E10] ring-1 ring-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#00A8FF] via-violet-400 to-[#FFD600] transition-all duration-300"
                style={{ width: `${Math.round(((currentIndex + (selectedOption !== null ? 1 : 0)) / questions.length) * 100)}%` }}
              />
            </div>
          </div>

          {/* Carte Question */}
          <article className="twitch-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#00A8FF]/20 px-2 py-0.5 text-[10px] font-black uppercase text-[#38BDF8]">
                  {THEME_BADGE_MAP[currentQuestion.theme]}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                    currentQuestion.difficulty === 'facile'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : currentQuestion.difficulty === 'moyen'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {currentQuestion.difficulty}
                </span>
              </div>
              <button
                type="button"
                onClick={speakCurrentQuestion}
                data-speak="Bouton Lecture vocale de la question et des 4 réponses"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFD600]/65 bg-[#FFD600]/15 px-2.5 py-1 text-xs font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Lecture
              </button>
            </div>

            <h3 className="mb-4 text-base font-black leading-snug text-white sm:text-lg">
              {currentQuestion.question}
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentQuestion.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isSelected = selectedOption === idx;
                const isRight = idx === currentQuestion.correctIndex;

                let btnClass =
                  'border-zinc-700 bg-[#0E0E10] text-zinc-100 hover:border-[#00A8FF] hover:bg-[#161B26]';
                if (answered) {
                  if (isRight) {
                    btnClass = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                  } else if (isSelected && !isRight) {
                    btnClass = 'border-rose-400 bg-rose-500/20 text-rose-100';
                  } else {
                    btnClass = 'border-zinc-800 bg-[#0E0E10]/70 text-zinc-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleChooseOption(idx)}
                    data-speak={`Choix ${OPTION_LETTERS[idx]} : ${opt}`}
                    className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-xs font-bold transition sm:text-sm ${btnClass} disabled:cursor-default`}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-zinc-800 font-mono text-xs font-black text-[#FFD600]">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1 leading-snug">{opt}</span>
                    {answered && isRight && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    )}
                    {answered && isSelected && !isRight && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="mt-4 space-y-3 rounded-xl border border-zinc-700 bg-[#0E0E10] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-sm font-black ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {selectedOption === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Bonne réponse ! +1 point</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        <span>
                          Mauvaise réponse — il fallait choisir{' '}
                          {OPTION_LETTERS[currentQuestion.correctIndex]}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => voice.speakImmediate(currentQuestion.explanation)}
                    data-speak="Bouton Lecture de l'explication"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00A8FF]/50 bg-[#00A8FF]/15 px-2.5 py-1 text-[11px] font-black text-[#38BDF8] hover:bg-[#00A8FF] hover:text-[#0E0E10]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Lecture explication
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-zinc-200">
                  {currentQuestion.explanation}
                </p>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    data-speak={
                      currentIndex + 1 < questions.length
                        ? 'Bouton Question suivante'
                        : 'Bouton Voir ma note sur 20'
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-5 py-2 text-xs font-black uppercase tracking-wide text-[#0E0E10] shadow-yellow transition hover:bg-yellow-300"
                  >
                    <span>
                      {currentIndex + 1 < questions.length
                        ? 'Question suivante'
                        : 'Voir ma note sur 20'}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </article>
        </section>
      )}

      {/* Écran bilan final : Note sur 20 */}
      {finished && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#FFD600]/50 bg-gradient-to-r from-[#18181B] via-[#1B1630] to-[#18181B] p-6 text-center shadow-twitch">
            <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FFD600]/60 bg-[#FFD600]/15 text-[#FFD600]">
              <Award className="h-6 w-6" />
            </div>
            <div className="text-[11px] font-black uppercase tracking-[0.2em] text-[#38BDF8]">
              Note finale — {QUIZ_THEMES.find((t) => t.id === theme)?.label}
            </div>
            <div className={`mt-1 font-mono text-5xl font-black ${grade.colorText}`}>
              {liveScore} <span className="text-3xl text-zinc-400">/ 20</span>
            </div>
            <div className="mt-1 text-sm font-bold text-zinc-300">
              {Math.round((liveScore / 20) * 100)} % de bonnes réponses
            </div>
            <p className={`mt-2 text-base font-black ${grade.colorText}`}>{grade.label}</p>

            <div className="mx-auto mt-4 h-4 max-w-md overflow-hidden rounded-full bg-[#0E0E10] ring-1 ring-zinc-700">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${grade.barColor} transition-all duration-500`}
                style={{ width: `${Math.round((liveScore / 20) * 100)}%` }}
              />
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  voice.speakImmediate(
                    `Votre note au quiz rugby OVALIA est de ${liveScore} sur 20, soit ${Math.round(
                      (liveScore / 20) * 100
                    )} pour cent. ${grade.label}.`
                  )
                }
                data-speak="Bouton Lecture vocale du résultat sur 20"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A8FF]/60 bg-[#00A8FF]/15 px-4 py-2 text-xs font-black text-[#38BDF8] hover:bg-[#00A8FF] hover:text-[#0E0E10]"
              >
                <Volume2 className="h-4 w-4" />
                Lire ma note
              </button>
              <button
                type="button"
                onClick={() => startNewSession(theme)}
                data-speak="Bouton Rejouer une série de 20 questions"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-5 py-2 text-xs font-black uppercase text-[#0E0E10] hover:bg-yellow-300"
              >
                <RotateCcw className="h-4 w-4" />
                Rejouer (20 questions)
              </button>
              <button
                type="button"
                onClick={() => setShowCorrection((v) => !v)}
                className="rounded-xl border border-zinc-700 bg-[#0E0E10] px-4 py-2 text-xs font-bold text-zinc-200 hover:border-violet-400"
              >
                {showCorrection ? 'Masquer la correction' : 'Afficher la correction (20)'}
              </button>
            </div>
          </div>

          {showCorrection && (
            <div className="space-y-2 rounded-2xl border border-zinc-800 bg-[#141418] p-4">
              <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-[#FFD600]">
                Correction détaillée des 20 questions
              </h3>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {answers.map((rec, idx) => (
                  <div
                    key={rec.question.id}
                    className={`rounded-xl border p-3 text-xs ${
                      rec.isCorrect
                        ? 'border-emerald-500/35 bg-emerald-500/5'
                        : 'border-rose-500/35 bg-rose-500/5'
                    }`}
                  >
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <span className="font-black text-white">
                        {idx + 1}. {rec.question.question}
                      </span>
                      {rec.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </div>
                    {!rec.isCorrect && (
                      <p className="text-rose-300">
                        Votre réponse : {rec.question.options[rec.selectedIndex]}
                      </p>
                    )}
                    <p className="font-semibold text-emerald-300">
                      Bonne réponse : {rec.question.options[rec.question.correctIndex]}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">{rec.question.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Historique des dernières notes /20 */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-[#141418] p-4">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#38BDF8]">
            <History className="h-4 w-4" />
            Historique de vos notes /20 ({history.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {history.slice(0, 10).map((item) => {
              const dt = new Date(item.dateIso);
              const dateStr = Number.isNaN(dt.getTime())
                ? ''
                : dt.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
              const thLabel = QUIZ_THEMES.find((t) => t.id === item.theme)?.shortLabel || item.theme;
              return (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#0E0E10] px-3 py-1.5 text-xs"
                >
                  <span className="font-mono font-black text-[#FFD600]">{item.score20}/20</span>
                  <span className="text-zinc-400">{thLabel}</span>
                  {dateStr && <span className="text-[10px] text-zinc-500">{dateStr}</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
