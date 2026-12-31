import React, { useMemo, useState } from 'react';
import { CheckCircle2, Frown, Info, Meh, Target, ThumbsUp, Trophy, Volume2 } from 'lucide-react';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { sanitizeText } from '../security/sanitize';
import { CompetitionSportsData } from '../services/dataService';
import { MatchItem, UserAccount } from '../types/ovalia';

const PRONOSTICS_KEY = 'ovalia_pronostics_v1';

export type OutcomePick = 'home' | 'draw' | 'away';

export interface MatchPrediction {
  matchId: string;
  competition: 'top14' | 'prod2';
  outcome: OutcomePick;
  offensiveBonus: boolean;
  defensiveBonus: boolean;
  savedAt: string;
}

interface PronosticsPanelProps {
  user: UserAccount | null;
  top14?: CompetitionSportsData;
  prod2?: CompetitionSportsData;
  voice: VoiceAccessibilityAPI;
  onOpenAuth: () => void;
}

function loadUserPredictions(userId: string): Record<string, MatchPrediction> {
  try {
    const raw = localStorage.getItem(PRONOSTICS_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<string, Record<string, MatchPrediction>>;
    return all[userId] || {};
  } catch {
    return {};
  }
}

function saveUserPredictions(userId: string, map: Record<string, MatchPrediction>): void {
  try {
    const raw = localStorage.getItem(PRONOSTICS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<string, MatchPrediction>>) : {};
    all[userId] = map;
    localStorage.setItem(PRONOSTICS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

function evaluateMatchOutcome(match: MatchItem): OutcomePick | null {
  if (match.status !== 'finished') return null;
  if (match.homeScore === null || match.homeScore === undefined) return null;
  if (match.awayScore === null || match.awayScore === undefined) return null;
  if (match.homeScore > match.awayScore) return 'home';
  if (match.homeScore < match.awayScore) return 'away';
  return 'draw';
}

export const PronosticsPanel: React.FC<PronosticsPanelProps> = ({
  user,
  top14,
  prod2,
  voice,
  onOpenAuth,
}) => {
  const [league, setLeague] = useState<'top14' | 'prod2'>('top14');
  const [predictions, setPredictions] = useState<Record<string, MatchPrediction>>(() =>
    user ? loadUserPredictions(user.id) : {}
  );

  const activeData = league === 'top14' ? top14 : prod2;
  const allLeagueMatches = useMemo(() => {
    const upcoming = activeData?.upcoming || [];
    const results = activeData?.results || [];
    return [...upcoming, ...results];
  }, [activeData]);

  // Calcul global du pourcentage de réussite sur l'ensemble des rencontres terminées pronostiquées (Top 14 + Pro D2)
  const stats = useMemo(() => {
    const allMatches = [
      ...(top14?.results || []),
      ...(top14?.upcoming || []),
      ...(prod2?.results || []),
      ...(prod2?.upcoming || []),
    ];
    const byId = new Map(allMatches.map((m) => [m.id, m]));

    let evaluated = 0;
    let correct = 0;
    let totalPicked = Object.keys(predictions).length;

    for (const pred of Object.values(predictions)) {
      const m = byId.get(pred.matchId);
      if (!m) continue;
      const actual = evaluateMatchOutcome(m);
      if (!actual) continue;
      evaluated++;
      if (pred.outcome === actual) correct++;
    }

    const pct = evaluated > 0 ? Math.round((correct / evaluated) * 100) : null;
    return { totalPicked, evaluated, correct, pct };
  }, [predictions, top14, prod2]);

  const handleUpdatePick = (
    match: MatchItem,
    patch: Partial<Pick<MatchPrediction, 'outcome' | 'offensiveBonus' | 'defensiveBonus'>>
  ) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    const existing = predictions[match.id] || {
      matchId: match.id,
      competition: league,
      outcome: 'home' as OutcomePick,
      offensiveBonus: false,
      defensiveBonus: false,
      savedAt: new Date().toISOString(),
    };
    const next: Record<string, MatchPrediction> = {
      ...predictions,
      [match.id]: {
        ...existing,
        ...patch,
        savedAt: new Date().toISOString(),
      },
    };
    setPredictions(next);
    saveUserPredictions(user.id, next);
  };

  const badgeInfo = useMemo(() => {
    if (stats.pct === null) {
      return {
        label: 'En attente des scores finaux',
        colorText: 'text-zinc-300',
        barColor: 'from-zinc-600 to-zinc-500',
        Icon: Target,
      };
    }
    if (stats.pct === 0) {
      return {
        label: 'Nul !',
        colorText: 'text-rose-400',
        barColor: 'from-rose-600 to-rose-400',
        Icon: Frown,
      };
    }
    if (stats.pct < 50) {
      return {
        label: 'Peut mieux faire',
        colorText: 'text-amber-400',
        barColor: 'from-rose-500 to-amber-400',
        Icon: Target,
      };
    }
    if (stats.pct === 50) {
      return {
        label: 'Bah t’es juste dans la moyenne',
        colorText: 'text-[#38BDF8]',
        barColor: 'from-amber-400 to-[#00A8FF]',
        Icon: Meh,
      };
    }
    if (stats.pct < 100) {
      return {
        label: 'C’est bien !',
        colorText: 'text-emerald-400',
        barColor: 'from-[#00A8FF] to-emerald-400',
        Icon: ThumbsUp,
      };
    }
    return {
      label: 'T’es un champion !',
      colorText: 'text-[#FFD600]',
      barColor: 'from-[#00A8FF] via-[#FFD600] to-emerald-400',
      Icon: Trophy,
    };
  }, [stats.pct]);

  const StatusIcon = badgeInfo.Icon;

  return (
    <div className="space-y-5">
      {/* Mention claire : jeu 100% ludique sans récompense */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00A8FF]/35 bg-[#141418] p-4">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00A8FF]" />
          <div className="text-xs text-zinc-300">
            <strong className="text-[#FFD600]">Pronostics Top 14 &amp; Pro D2</strong> — Choisissez
            Victoire, Nul ou Défaite (et les bonus BO/BD) pour chaque rencontre.{' '}
            <span className="text-zinc-400">
              Espace 100 % ludique et gratuit : aucune mise ni récompense.
            </span>
          </div>
        </div>

        <div className="flex rounded-xl border border-zinc-800 bg-[#0E0E10] p-1">
          <button
            type="button"
            onClick={() => setLeague('top14')}
            data-speak="Pronostics Top 14"
            className={`rounded-lg px-4 py-1.5 text-xs font-black transition ${
              league === 'top14' ? 'bg-[#FFD600] text-[#0E0E10]' : 'text-zinc-300 hover:text-white'
            }`}
          >
            TOP 14
          </button>
          <button
            type="button"
            onClick={() => setLeague('prod2')}
            data-speak="Pronostics Pro D2"
            className={`rounded-lg px-4 py-1.5 text-xs font-black transition ${
              league === 'prod2' ? 'bg-[#00A8FF] text-[#0E0E10]' : 'text-zinc-300 hover:text-white'
            }`}
          >
            PRO D2
          </button>
        </div>
      </div>

      {/* JAUGE DE POURCENTAGE DE RÉUSSITE + ICÔNE DE PALIER EN FACE */}
      <section
        className="rounded-2xl border border-[#FFD600]/40 bg-gradient-to-r from-[#18181B] via-[#141824] to-[#18181B] p-5 shadow-twitch"
        aria-label="Jauge de réussite des pronostics"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[#00A8FF]">
              Votre taux de réussite (Top 14 &amp; Pro D2)
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              {stats.totalPicked} pronostic(s) enregistré(s) • {stats.evaluated} match(s) terminé(s)
              évalué(s) ({stats.correct} bonne(s) réponse(s))
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Pourcentage + Icône & Palier juste en face */}
            <div className="flex items-center gap-2.5 rounded-xl border border-zinc-700 bg-[#0E0E10] px-4 py-2">
              <span className={`font-mono text-2xl font-black ${badgeInfo.colorText}`}>
                {stats.pct !== null ? `${stats.pct}%` : '—'}
              </span>
              <span className="h-6 w-px bg-zinc-700" aria-hidden="true" />
              <StatusIcon className={`h-6 w-6 ${badgeInfo.colorText}`} aria-hidden="true" />
              <span className={`text-sm font-black ${badgeInfo.colorText}`}>
                {badgeInfo.label}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                voice.speakImmediate(
                  stats.pct !== null
                    ? `Votre taux de réussite aux pronostics est de ${stats.pct} pour cent. ${badgeInfo.label}. ${stats.correct} bonnes réponses sur ${stats.evaluated} matchs terminés.`
                    : `Vous avez enregistré ${stats.totalPicked} pronostics. En attente des scores finaux pour calculer votre pourcentage de réussite.`
                )
              }
              data-speak="Bouton lecture vocale de votre score de pronostics"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD600]/60 bg-[#FFD600]/15 px-3 py-2 text-xs font-black text-[#FFD600] hover:bg-[#FFD600] hover:text-[#0E0E10]"
            >
              <Volume2 className="h-4 w-4" />
              Lecture
            </button>
          </div>
        </div>

        {/* Barre / Jauge visuelle avec repères 50% (Bien joué) et 100% (Champion) */}
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-[#0E0E10] ring-1 ring-zinc-700">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${badgeInfo.barColor} transition-all duration-500`}
            style={{ width: `${stats.pct ?? 0}%` }}
          />
          <div
            className="pointer-events-none absolute bottom-0 top-0 left-1/2 w-0.5 bg-white/40"
            title="Seuil 50 % : Bien joué"
          />
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[10px] font-bold text-zinc-500">
          <span className="text-rose-400">0 % : Nul</span>
          <span className="text-amber-400">1–49 % : Peut mieux faire</span>
          <span className="text-[#38BDF8]">50 % : Moyenne</span>
          <span className="text-emerald-400">51–99 % : C’est bien</span>
          <span className="text-[#FFD600]">100 % : T’es un champion !</span>
        </div>
      </section>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD600]/40 bg-[#141418] p-4">
          <p className="text-xs text-zinc-300">
            Connectez-vous pour enregistrer vos pronostics personnels et suivre votre pourcentage de réussite.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-xl bg-[#FFD600] px-4 py-2 text-xs font-black text-[#0E0E10] hover:bg-yellow-300"
          >
            Connexion / Inscription
          </button>
        </div>
      )}

      {/* Liste des rencontres réelles Top 14 / Pro D2 */}
      {allLeagueMatches.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-5 text-xs text-zinc-400">
          <p className="font-bold text-zinc-200">
            Information non disponible — aucune rencontre {league === 'top14' ? 'Top 14' : 'Pro D2'}{' '}
            actuellement retournée par le flux ouvert LNR.
          </p>
          <p className="mt-1">
            Conformément à la règle zéro donnée fictive, aucun match n’est simulé. Les rencontres
            apparaîtront automatiquement dès leur publication dans le calendrier synchronisé.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {allLeagueMatches.map((m) => {
            const pick = predictions[m.id];
            const actual = evaluateMatchOutcome(m);
            const isLocked = m.status === 'finished';
            const isWin = actual !== null && pick?.outcome === actual;
            const dt = new Date(m.dateIso);
            const dateLabel = Number.isNaN(dt.getTime())
              ? ''
              : dt.toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });

            return (
              <div key={m.id} className="twitch-card rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{dateLabel}</span>
                  <span className="font-bold text-[#00A8FF]">
                    {isLocked ? `Score final : ${m.homeScore} - ${m.awayScore}` : 'À venir'}
                  </span>
                </div>

                <div className="mb-3 flex items-center justify-between gap-2 text-sm font-black text-white">
                  <span className="flex-1 text-right">{sanitizeText(m.homeTeam)}</span>
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-[#FFD600]">VS</span>
                  <span className="flex-1 text-left">{sanitizeText(m.awayTeam)}</span>
                </div>

                {/* Choix Victoire / Nul / Défaite */}
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['home', `Victoire ${sanitizeText(m.homeTeam).split(' ')[0]}`],
                      ['draw', 'Match Nul'],
                      ['away', `Victoire ${sanitizeText(m.awayTeam).split(' ')[0]}`],
                    ] as const
                  ).map(([val, label]) => {
                    const selected = pick?.outcome === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleUpdatePick(m, { outcome: val })}
                        data-speak={`Pronostic ${label} pour ${m.homeTeam} contre ${m.awayTeam}`}
                        className={`rounded-xl border px-2 py-2 text-[11px] font-black transition ${
                          selected
                            ? 'border-[#FFD600] bg-[#FFD600] text-[#0E0E10]'
                            : 'border-zinc-700 bg-[#0E0E10] text-zinc-300 hover:border-[#00A8FF]'
                        } disabled:cursor-not-allowed disabled:opacity-70`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Options Bonus Offensif & Bonus Défensif */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0E0E10] px-2.5 py-1 text-zinc-300">
                      <input
                        type="checkbox"
                        disabled={isLocked}
                        checked={Boolean(pick?.offensiveBonus)}
                        onChange={(e) => handleUpdatePick(m, { offensiveBonus: e.target.checked })}
                        className="accent-[#FFD600]"
                      />
                      <span className="font-bold text-[#FFD600]">Bonus Offensif (BO)</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0E0E10] px-2.5 py-1 text-zinc-300">
                      <input
                        type="checkbox"
                        disabled={isLocked}
                        checked={Boolean(pick?.defensiveBonus)}
                        onChange={(e) => handleUpdatePick(m, { defensiveBonus: e.target.checked })}
                        className="accent-[#00A8FF]"
                      />
                      <span className="font-bold text-[#38BDF8]">Bonus Défensif (BD)</span>
                    </label>
                  </div>

                  {isLocked && pick && (
                    <span
                      className={`inline-flex items-center gap-1 font-black ${
                        isWin ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isWin ? 'Bonne réponse' : 'Manqué'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
