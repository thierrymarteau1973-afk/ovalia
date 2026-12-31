import React, { useState } from 'react';
import { Activity, Calendar, Heart, Star, TrendingUp, Users, X } from 'lucide-react';
import { AdminRealtimeMetrics } from '../services/authService';
import { AppRatingSummary } from '../services/ratingService';

interface AdminDashboardModalProps {
  open: boolean;
  metrics: AdminRealtimeMetrics;
  ratingSummary: AppRatingSummary;
  clubNamesBySlug: Record<string, string>;
  onClose: () => void;
}

type HistogramRange = 'day' | 'week' | 'month';

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  metrics,
  ratingSummary,
  clubNamesBySlug,
  onClose,
}) => {
  const [histRange, setHistRange] = useState<HistogramRange>('day');

  if (!open) return null;

  const histSeries =
    histRange === 'day'
      ? metrics.dailyNewSeries
      : histRange === 'week'
        ? metrics.weeklyNewSeries
        : metrics.monthlyNewSeries;

  const maxHist = Math.max(1, ...histSeries.map((d) => d.count));
  const maxCumul = Math.max(1, ...metrics.cumulativeSeries.map((d) => d.count));
  const maxFav = Math.max(1, ...metrics.favoriteClubDistribution.map((d) => d.count));

  // Coordonnées SVG courbe cumulée
  const chartW = 460;
  const chartH = 160;
  const padX = 28;
  const padY = 20;
  const points = metrics.cumulativeSeries.map((pt, i) => {
    const x =
      padX +
      (metrics.cumulativeSeries.length > 1
        ? (i / (metrics.cumulativeSeries.length - 1)) * (chartW - padX * 2)
        : (chartW - padX * 2) / 2);
    const y = chartH - padY - (pt.count / maxCumul) * (chartH - padY * 2);
    return { x, y, ...pt };
  });
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints =
    points.length > 0
      ? `${points[0].x},${chartH - padY} ${polylinePoints} ${points[points.length - 1].x},${chartH - padY}`
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
    >
      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#00A8FF]/50 bg-[#0E0E10] p-6 shadow-twitch">
        <div className="mb-6 flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <h2 id="admin-dashboard-title" className="text-xl font-black text-[#FFD600]">
              Tableau de bord Administrateur — Suivi en direct
            </h2>
            <p className="text-xs text-zinc-400">
              Compteurs temps réel vérifiés sur les comptes enregistrés et sessions actives (aucune donnée simulée).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le tableau de bord administrateur"
            data-speak="Fermer le tableau de bord administrateur"
            className="rounded-xl border border-zinc-700 bg-[#18181B] p-2 text-zinc-300 transition hover:border-[#FFD600] hover:text-[#FFD600]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 1) Compteurs clés en direct */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Total inscrits', val: metrics.totalUsers, icon: Users, accent: 'text-[#FFD600]' },
            { label: 'Connectés en direct', val: metrics.onlineNow, icon: Activity, accent: 'text-emerald-400' },
            { label: 'Nouveaux (jour)', val: metrics.newToday, icon: Calendar, accent: 'text-[#00A8FF]' },
            { label: 'Nouveaux (semaine)', val: metrics.newThisWeek, icon: TrendingUp, accent: 'text-[#38BDF8]' },
            { label: 'Nouveaux (mois)', val: metrics.newThisMonth, icon: TrendingUp, accent: 'text-[#FFD600]' },
          ].map(({ label, val, icon: Icon, accent }) => (
            <div
              key={label}
              className="rounded-xl border border-zinc-800 bg-[#18181B] p-4"
              data-speak={`${label} : ${val}`}
            >
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-400">
                <span>{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <div className={`font-mono text-3xl font-black ${accent}`}>{val}</div>
            </div>
          ))}
        </div>

        {/* 2) Graphiques de progression haute lisibilité (bleu électrique & jaune sur fond sombre) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Courbe d'évolution cumulée */}
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <h3 className="mb-3 text-sm font-bold text-[#00A8FF]">
              Évolution cumulée des inscriptions (7 jours)
            </h3>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-44 w-full" role="img" aria-label="Courbe cumulée des inscriptions">
              <defs>
                <linearGradient id="cumulArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00A8FF" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#00A8FF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((r) => {
                const y = chartH - padY - r * (chartH - padY * 2);
                return (
                  <line
                    key={r}
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="#27272A"
                    strokeDasharray="4 4"
                  />
                );
              })}
              {areaPoints && <polygon points={areaPoints} fill="url(#cumulArea)" />}
              {polylinePoints && (
                <polyline
                  fill="none"
                  stroke="#00A8FF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}
              {points.map((pt, i) => (
                <g key={i}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#FFD600" stroke="#0E0E10" strokeWidth="2" />
                  <text
                    x={pt.x}
                    y={chartH - 4}
                    textAnchor="middle"
                    fill="#A1A1AA"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                  <text
                    x={pt.x}
                    y={pt.y - 9}
                    textAnchor="middle"
                    fill="#FFD600"
                    fontSize="10"
                    fontWeight="800"
                  >
                    {pt.count}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Histogramme des nouvelles inscriptions (Jour / Semaine / Mois) */}
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#FFD600]">Nouvelles inscriptions</h3>
              <div className="flex rounded-lg border border-zinc-700 bg-[#0E0E10] p-0.5 text-xs">
                {(
                  [
                    ['day', 'Jour'],
                    ['week', 'Semaine'],
                    ['month', 'Mois'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHistRange(key)}
                    className={`rounded-md px-2.5 py-1 font-bold transition ${
                      histRange === key
                        ? 'bg-[#00A8FF] text-[#0E0E10]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex h-44 items-end justify-between gap-2 pt-4">
              {histSeries.map((bar) => {
                const heightPct = Math.max(6, Math.round((bar.count / maxHist) * 100));
                return (
                  <div key={bar.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[#FFD600]">{bar.count}</span>
                    <div className="flex h-28 w-full items-end justify-center rounded-t-md bg-[#0E0E10] p-1">
                      <div
                        className="w-full max-w-[34px] rounded-t-md bg-gradient-to-t from-[#00A8FF] to-[#FFD600] transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-400">{bar.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Répartition des équipes favorites les plus suivies + Note étoiles de l'application */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <div className="mb-3 flex items-center gap-2">
              <Heart className="h-4 w-4 text-[#FFD600]" />
              <h3 className="text-sm font-bold text-zinc-100">
                Répartition des équipes favorites les plus suivies
              </h3>
            </div>
            {metrics.favoriteClubDistribution.length === 0 ? (
              <p className="text-xs text-zinc-400">Aucune équipe favorite enregistrée pour le moment.</p>
            ) : (
              <div className="space-y-2.5">
                {metrics.favoriteClubDistribution.map((entry) => {
                  const clubLabel = clubNamesBySlug[entry.clubSlug] || entry.clubSlug;
                  const widthPct = Math.max(8, Math.round((entry.count / maxFav) * 100));
                  return (
                    <div key={entry.clubSlug} className="flex items-center gap-3">
                      <span className="w-44 truncate text-xs font-semibold text-zinc-200">
                        {clubLabel}
                      </span>
                      <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#0E0E10]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#00A8FF] to-[#FFD600]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-xs font-black text-[#FFD600]">
                        {entry.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Note des utilisateurs de 1 à 5 étoiles */}
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-[#FFD600] text-[#FFD600]" />
                <h3 className="text-sm font-bold text-zinc-100">
                  Note de l’application (1 à 5 étoiles)
                </h3>
              </div>
              <span className="font-mono text-lg font-black text-[#FFD600]">
                {ratingSummary.average !== null ? `${ratingSummary.average} / 5` : '— / 5'}
              </span>
            </div>
            <p className="mb-3 text-xs text-zinc-400">
              {ratingSummary.totalVotes === 0
                ? 'Aucune note utilisateur enregistrée pour le moment.'
                : `${ratingSummary.totalVotes} évaluation(s) réelle(s) enregistrée(s).`}
            </p>
            <div className="space-y-2">
              {([5, 4, 3, 2, 1] as const).map((starVal) => {
                const count = ratingSummary.distribution[starVal];
                const pct =
                  ratingSummary.totalVotes > 0
                    ? Math.round((count / ratingSummary.totalVotes) * 100)
                    : 0;
                return (
                  <div key={starVal} className="flex items-center gap-2.5 text-xs">
                    <span className="w-12 font-mono font-bold text-[#FFD600]">{starVal} ★</span>
                    <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#0E0E10]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#00A8FF] to-[#FFD600]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-14 text-right font-mono text-zinc-300">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
