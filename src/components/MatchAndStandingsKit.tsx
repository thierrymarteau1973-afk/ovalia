import React, { useState } from 'react';
import { Calendar, ListOrdered, Shield, Trophy, Tv, Users, X } from 'lucide-react';
import { CLUBS_CATALOG } from '../data/clubsCatalog';
import { sanitizeText } from '../security/sanitize';
import { LeaderboardEntry, MatchItem, StandingRow } from '../types/ovalia';
import { SpeakButton } from './SpeakButton';

const CLUB_ALIASES: { pattern: RegExp; slug: string; feminine?: boolean }[] = [
  // Clubs féminins Élite 1 & Élite 2 (prioritaires quand feminine = true)
  { pattern: /\bromagnat\b/, slug: 'asm-romagnat', feminine: true },
  { pattern: /\blou\b/, slug: 'lou-rugby-feminin', feminine: true },
  { pattern: /\bracing\b/, slug: 'racing-cf-feminin', feminine: true },
  { pattern: /\blille\b|villeneuv/, slug: 'stade-villeneuvois', feminine: true },
  { pattern: /\blons\b/, slug: 'lons-section-paloise', feminine: true },
  { pattern: /\bvalkyries\b|\bnormandie\b/, slug: 'valkyries-normandie', feminine: true },
  { pattern: /\bstade francais\b|pink rockets/, slug: 'stade-francais-pink-rockets', feminine: true },
  { pattern: /\ba\.?s\.?\s*bayonne|bayonnaise/, slug: 'as-bayonnaise-feminin', feminine: true },
  { pattern: /\bbrive\b/, slug: 'ca-brive-feminin', feminine: true },
  { pattern: /\bcolomiers\b/, slug: 'colomiers-feminin', feminine: true },
  { pattern: /\bbobigny\b/, slug: 'ac-bobigny-93', feminine: true },
  { pattern: /\bgrenoble\b|amazones/, slug: 'fc-grenoble-amazones', feminine: true },
  { pattern: /\bla rochelle\b|rochelais/, slug: 'stade-rochelais-feminin', feminine: true },
  { pattern: /\bmontpellier\b|\bmhr\b/, slug: 'montpellier-feminin', feminine: true },
  { pattern: /\btoulon\b|mediterranee|\brctpm\b/, slug: 'rc-tpm-feminin', feminine: true },
  { pattern: /\bblagnac\b/, slug: 'blagnac-feminin', feminine: true },
  { pattern: /\bbordelais\b/, slug: 'stade-bordelais-feminin', feminine: true },
  { pattern: /\btoulousain\b|\btoulouse\b/, slug: 'stade-toulousain-feminin', feminine: true },
  { pattern: /\brennes\b|\brennais\b/, slug: 'stade-rennais-rugby', feminine: true },
  { pattern: /\bnancy\b|\bseichamps\b/, slug: 'nancy-seichamps-feminin', feminine: true },
  // Clubs masculins Top 14, Pro D2 & Nationale
  { pattern: /\bpau\b|section paloise/, slug: 'section-paloise', feminine: false },
  { pattern: /\blou\b|\blyon\b/, slug: 'lou-rugby', feminine: false },
  { pattern: /\bbordeaux\b|\bubb\b/, slug: 'ubb', feminine: false },
  { pattern: /\bstade francais\b/, slug: 'stade-francais-paris', feminine: false },
  { pattern: /\bmontpellier\b|\bmhr\b/, slug: 'montpellier-hr', feminine: false },
  { pattern: /\bperpignan\b|\busap\b/, slug: 'usa-perpignan', feminine: false },
  { pattern: /\btoulon\b|\brct\b/, slug: 'rc-toulon', feminine: false },
  { pattern: /\bclermont\b|\basm\b/, slug: 'asm-clermont', feminine: false },
  { pattern: /\bbayonne\b|aviron bayonnais/, slug: 'aviron-bayonnais', feminine: false },
  { pattern: /\bla rochelle\b|stade rochelais/, slug: 'stade-rochelais', feminine: false },
  { pattern: /\bprovence\b|\baix\b/, slug: 'provence-rugby', feminine: false },
  { pattern: /\bvalence\b|\bvrdr\b/, slug: 'valence-romans', feminine: false },
  { pattern: /\bsoyaux\b|\bangouleme\b|\bsaxv\b/, slug: 'soyaux-angouleme', feminine: false },
  { pattern: /\bnissa\b|\bnice\b/, slug: 'nissa-rugby', feminine: false },
  { pattern: /\bnarbonn/, slug: 'rc-narbonne', feminine: false },
  { pattern: /\bmont de marsan\b|\bmontois\b/, slug: 'stade-montois', feminine: false },
];

function resolveClubSlugByName(name: string, feminine = false): string | null {
  const norm = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const entry of CLUB_ALIASES) {
    if (entry.feminine === feminine && entry.pattern.test(norm)) {
      return entry.slug;
    }
  }

  const pool = CLUBS_CATALOG.filter((c) => (feminine ? c.gender === 'feminin' : c.gender === 'masculin'));

  for (const club of pool) {
    const cName = club.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const cCity = club.city
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const cCode = club.shortCode.toLowerCase();
    if (
      cName === norm ||
      cName.includes(norm) ||
      norm.includes(cName) ||
      (cCity.length >= 3 && (norm === cCity || new RegExp(`\\b${cCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(norm))) ||
      (cCode.length >= 3 && new RegExp(`\\b${cCode}\\b`).test(norm))
    ) {
      return club.slug;
    }
  }
  return null;
}

interface MatchResultsListProps {
  matches: MatchItem[];
  sourceName: string;
  sourceUrl: string;
}

export const MatchResultsList: React.FC<MatchResultsListProps> = ({
  matches,
  sourceName,
}) => {
  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
        <p className="font-semibold text-zinc-200">Aucun résultat récent disponible</p>
        <p className="mt-1">
          Les prochains résultats publiés par {sourceName} s’afficheront automatiquement ici lors de la synchronisation.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      {matches.map((m) => {
        const dt = new Date(m.dateIso);
        const dateStr = Number.isNaN(dt.getTime())
          ? ''
          : dt.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });
        return (
          <div key={m.id} className="twitch-card rounded-xl p-3">
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-zinc-400">
              <span>{dateStr}</span>
              <div className="flex items-center gap-1.5">
                {m.round && <span className="font-semibold text-[#00A8FF]">{sanitizeText(m.round)}</span>}
                <SpeakButton
                  compact
                  label="Lecture"
                  speakLabel={`Bouton Lecture du score ${sanitizeText(m.homeTeam)} contre ${sanitizeText(m.awayTeam)}`}
                  text={`${sanitizeText(m.homeTeam)} ${m.homeScore ?? ''} à ${m.awayScore ?? ''} face à ${sanitizeText(m.awayTeam)}. ${dateStr}`}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 break-words text-right text-[11px] font-bold leading-tight text-white sm:text-xs">
                {sanitizeText(m.homeTeam)}
              </span>
              <span className="shrink-0 rounded-lg border border-[#FFD600]/40 bg-[#0E0E10] px-2.5 py-0.5 font-mono text-sm font-black text-[#FFD600]">
                {m.homeScore ?? '-'} — {m.awayScore ?? '-'}
              </span>
              <span className="min-w-0 flex-1 break-words text-left text-[11px] font-bold leading-tight text-white sm:text-xs">
                {sanitizeText(m.awayTeam)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface StandingsTableProps {
  standings: StandingRow[];
  topTryScorers: LeaderboardEntry[];
  topPointScorers: LeaderboardEntry[];
  feminineLabels?: boolean;
  showTop10?: boolean;
  sourceName: string;
  sourceUrl: string;
  onSelectClub?: (clubSlug: string) => void;
}

export const StandingsAndLeadersPanel: React.FC<StandingsTableProps> = ({
  standings,
  topTryScorers,
  topPointScorers,
  feminineLabels = false,
  showTop10 = true,
  sourceName,
  onSelectClub,
}) => {
  const groupedPools = React.useMemo(() => {
    const hasPools = standings.some((r) => Boolean(r.pool));
    if (!hasPools) return [{ poolName: null as string | null, rows: standings }];
    const map = new Map<string, StandingRow[]>();
    for (const row of standings) {
      const key = row.pool || 'Classement général';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(row);
    }
    return Array.from(map.entries()).map(([poolName, rows]) => ({ poolName, rows }));
  }, [standings]);

  return (
    <div className="space-y-4">
      {standings.length === 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#141418]">
          <div className="p-4 text-xs text-zinc-400">
            <p className="font-semibold text-zinc-200">Classement en attente de synchronisation</p>
            <p className="mt-1">
              Le classement officiel ({sourceName}) n’est pas encore exposé en flux ouvert pour cette division. Utilisez l’onglet Clubs pour consulter toutes les équipes et leurs joueurs.
            </p>
          </div>
        </div>
      ) : (
        groupedPools.map(({ poolName, rows }) => (
          <div key={poolName || 'main'} className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#141418]">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-[#0E0E10] px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#FFD600]">
                  {poolName ? `${poolName} (${rows.length} clubs)` : `Classement (${rows.length} clubs)`}
                </span>
                <span className="text-[10px] font-semibold text-zinc-500 sm:hidden">← Glisser →</span>
              </div>
              <SpeakButton
                compact
                label="Lecture classement"
                speakLabel={`Bouton Lecture du classement ${poolName || sourceName}`}
                text={`Classement ${poolName ? `${poolName}, ` : ''}${sourceName}. ${rows
                  .slice(0, 6)
                  .map((r) => `${r.rank}e ${r.clubName} avec ${r.points} points`)
                  .join('. ')}`}
              />
            </div>
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-[#0E0E10] text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  <th className="sticky left-0 z-10 w-8 bg-[#0E0E10] px-2 py-2 sm:px-3">#</th>
                  <th className="sticky left-8 z-10 bg-[#0E0E10] px-2 py-2 shadow-[2px_0_6px_rgba(0,0,0,0.45)] sm:left-10 sm:px-3 sm:shadow-none">Club</th>
                  <th className="px-2 py-2 text-center">J</th>
                  <th className="px-2 py-2 text-center">G</th>
                  <th className="px-2 py-2 text-center">N</th>
                  <th className="px-2 py-2 text-center">P</th>
                  <th className="px-2 py-2 text-center text-[#FFD600]" title="Bonus Offensifs">BO</th>
                  <th className="px-2 py-2 text-center text-[#00A8FF]" title="Bonus Défensifs">BD</th>
                  <th className="px-2 py-2 text-center">Diff</th>
                  <th className="px-3 py-2 text-right text-[#FFD600]">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {rows.map((row) => {
                  const matchedSlug = row.clubSlug || resolveClubSlugByName(row.clubName, feminineLabels);
                  const clickable = Boolean(onSelectClub && matchedSlug);
                  return (
                    <tr
                      key={`${poolName || 'g'}-${row.rank}-${row.clubName}`}
                      data-speak={`${row.rank}e, ${row.clubName}, ${row.points} points, ${row.played} joués, ${row.won} gagnés, ${row.lost} perdus`}
                      onClick={() => {
                        if (clickable && matchedSlug && onSelectClub) onSelectClub(matchedSlug);
                      }}
                      className={`${clickable ? 'group cursor-pointer hover:bg-[#1E222D]' : 'hover:bg-[#1C1C22]'}`}
                    >
                      <td className="sticky left-0 z-10 w-8 bg-[#141418] px-2 py-2.5 font-mono font-black text-zinc-400 group-hover:bg-[#1E222D] sm:px-3 sm:py-2">{row.rank}</td>
                      <td className="sticky left-8 z-10 max-w-[140px] truncate bg-[#141418] px-2 py-2.5 font-bold text-white shadow-[2px_0_6px_rgba(0,0,0,0.45)] group-hover:bg-[#1E222D] sm:left-10 sm:max-w-none sm:px-3 sm:py-2 sm:shadow-none">
                        {clickable ? (
                          <span className="text-white underline-offset-2 hover:text-[#FFD600] hover:underline">
                            {sanitizeText(row.clubName)}
                          </span>
                        ) : (
                          sanitizeText(row.clubName)
                        )}
                      </td>
                      <td className="px-2 py-2 text-center font-mono text-zinc-300">{row.played}</td>
                      <td className="px-2 py-2 text-center font-mono text-emerald-400">{row.won}</td>
                      <td className="px-2 py-2 text-center font-mono text-zinc-400">{row.drawn}</td>
                      <td className="px-2 py-2 text-center font-mono text-rose-400">{row.lost}</td>
                      <td className="px-2 py-2 text-center">
                        <span className="inline-block min-w-[24px] rounded bg-[#FFD600]/20 px-1.5 py-0.5 font-mono font-black text-[#FFD600]">
                          {row.offensiveBonus}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <span className="inline-block min-w-[24px] rounded bg-[#00A8FF]/20 px-1.5 py-0.5 font-mono font-black text-[#38BDF8]">
                          {row.defensiveBonus}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-center font-mono text-zinc-300">
                        {row.diff !== null && row.diff !== undefined
                          ? `${row.diff > 0 ? '+' : ''}${row.diff}`
                          : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs font-black text-[#FFD600]">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))
      )}

      {showTop10 && (topTryScorers.length > 0 || topPointScorers.length > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
            <h4 className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#FFD600]">
              <Trophy className="h-4 w-4" />
              Top 10 {feminineLabels ? 'Meilleures marqueuses d’essais' : 'Meilleurs marqueurs d’essais'}
            </h4>
            {topTryScorers.length === 0 ? (
              <p className="text-xs text-zinc-400">Information non disponible.</p>
            ) : (
              <ol className="space-y-1 text-xs">
                {topTryScorers.slice(0, 10).map((e) => (
                  <li key={`${e.rank}-${e.playerName}`} className="flex items-center justify-between rounded-lg bg-[#0E0E10] px-2.5 py-1.5">
                    <span className="font-bold text-white">
                      {e.rank}. {sanitizeText(e.playerName)}{' '}
                      <span className="font-normal text-zinc-400">({sanitizeText(e.clubName)})</span>
                    </span>
                    <span className="font-mono font-black text-[#FFD600]">{e.value} essais</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-3.5">
            <h4 className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#00A8FF]">
              <ListOrdered className="h-4 w-4" />
              Top 10 {feminineLabels ? 'Meilleures réalisatrices' : 'Meilleurs réalisateurs'}
            </h4>
            {topPointScorers.length === 0 ? (
              <p className="text-xs text-zinc-400">Information non disponible.</p>
            ) : (
              <ol className="space-y-1 text-xs">
                {topPointScorers.slice(0, 10).map((e) => (
                  <li key={`${e.rank}-${e.playerName}`} className="flex items-center justify-between rounded-lg bg-[#0E0E10] px-2.5 py-1.5">
                    <span className="font-bold text-white">
                      {e.rank}. {sanitizeText(e.playerName)}{' '}
                      <span className="font-normal text-zinc-400">({sanitizeText(e.clubName)})</span>
                    </span>
                    <span className="font-mono font-black text-[#00A8FF]">{e.value} pts</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface UpcomingMatchesProps {
  matches: MatchItem[];
  defaultBroadcaster: string;
  feminineLabels?: boolean;
  sourceName: string;
  sourceUrl: string;
}

export const UpcomingMatchesPanel: React.FC<UpcomingMatchesProps> = ({
  matches,
  defaultBroadcaster,
  feminineLabels = false,
  sourceName,
}) => {
  const [selectedMatchForCompos, setSelectedMatchForCompos] = useState<MatchItem | null>(null);

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-4 text-xs text-zinc-400">
        <p className="font-semibold text-zinc-200">Aucun match à venir dans le flux ouvert</p>
        <p className="mt-1">
          Les prochains matchs ({sourceName}) et leurs compositions s’afficheront ici automatiquement dès publication.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {matches.map((m) => {
          const dt = new Date(m.dateIso);
          const dateLabel = Number.isNaN(dt.getTime())
            ? 'Horaire non communiqué'
            : dt.toLocaleString('fr-FR', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
          return (
            <div key={m.id} className="twitch-card rounded-xl p-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="inline-flex items-center gap-1 font-semibold text-zinc-300">
                  <Calendar className="h-3 w-3 text-[#00A8FF]" />
                  {dateLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#00A8FF]/15 px-2 py-0.5 font-bold text-[#38BDF8]">
                  <Tv className="h-3 w-3" />
                  {sanitizeText(m.broadcaster || defaultBroadcaster)}
                </span>
              </div>

              <div className="my-1.5 flex items-center justify-between gap-2 text-[11px] font-black leading-tight text-white sm:text-xs">
                <span className="min-w-0 flex-1 break-words text-right">{sanitizeText(m.homeTeam)}</span>
                <span className="shrink-0 rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-[#FFD600]">VS</span>
                <span className="min-w-0 flex-1 break-words text-left">{sanitizeText(m.awayTeam)}</span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-[10px] text-zinc-400">
                  {m.venue ? sanitizeText(m.venue) : 'Stade non communiqué'}
                </span>
                <div className="flex items-center gap-1.5">
                  <SpeakButton
                    compact
                    label="Lecture"
                    speakLabel={`Bouton Lecture du match ${sanitizeText(m.homeTeam)} contre ${sanitizeText(m.awayTeam)}`}
                    text={`Match à venir : ${sanitizeText(m.homeTeam)} contre ${sanitizeText(m.awayTeam)}, ${dateLabel}, diffusé sur ${sanitizeText(m.broadcaster || defaultBroadcaster)}.`}
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedMatchForCompos(m)}
                    data-speak={`Afficher les compositions de ${m.homeTeam} contre ${m.awayTeam}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FFD600]/60 bg-[#FFD600]/15 px-2.5 py-1 text-[11px] font-black text-[#FFD600] transition hover:bg-[#FFD600] hover:text-[#0E0E10]"
                  >
                    <Users className="h-3 w-3" />
                    Compos
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedMatchForCompos && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMatchForCompos(null);
          }}
        >
          <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00A8FF]/50 bg-[#18181B] p-4 shadow-2xl sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#FFD600]" />
                <h3 className="text-sm font-black text-[#FFD600]">
                  Compositions : {sanitizeText(selectedMatchForCompos.homeTeam)} vs{' '}
                  {sanitizeText(selectedMatchForCompos.awayTeam)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatchForCompos(null)}
                aria-label="Fermer les compositions"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedMatchForCompos.lineup ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-xs font-black uppercase text-[#00A8FF]">
                    {selectedMatchForCompos.homeTeam} — XV de départ
                  </h4>
                  <ol className="space-y-1 text-xs text-zinc-200">
                    {selectedMatchForCompos.lineup.homeStarters.map((p, i) => (
                      <li key={i}>{i + 1}. {sanitizeText(p)}</li>
                    ))}
                  </ol>
                  <h5 className="mb-1 mt-3 text-xs font-bold text-[#FFD600]">
                    {feminineLabels ? 'Finisseuses' : 'Finisseurs'}
                  </h5>
                  <ol start={16} className="space-y-1 text-xs text-zinc-400">
                    {selectedMatchForCompos.lineup.homeFinishers.map((p, i) => (
                      <li key={i}>{16 + i}. {sanitizeText(p)}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h4 className="mb-2 text-xs font-black uppercase text-[#00A8FF]">
                    {selectedMatchForCompos.awayTeam} — XV de départ
                  </h4>
                  <ol className="space-y-1 text-xs text-zinc-200">
                    {selectedMatchForCompos.lineup.awayStarters.map((p, i) => (
                      <li key={i}>{i + 1}. {sanitizeText(p)}</li>
                    ))}
                  </ol>
                  <h5 className="mb-1 mt-3 text-xs font-bold text-[#FFD600]">
                    {feminineLabels ? 'Finisseuses' : 'Finisseurs'}
                  </h5>
                  <ol start={16} className="space-y-1 text-xs text-zinc-400">
                    {selectedMatchForCompos.lineup.awayFinishers.map((p, i) => (
                      <li key={i}>{16 + i}. {sanitizeText(p)}</li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-800 bg-[#0E0E10] p-4 text-xs text-zinc-300">
                <p className="font-bold text-[#FFD600]">
                  Feuille de match officielle non encore publiée.
                </p>
                <p className="mt-1 text-zinc-400">
                  Le XV de départ et les {feminineLabels ? 'finisseuses' : 'finisseurs'} s’afficheront ici dès publication officielle ({sourceName}).
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
