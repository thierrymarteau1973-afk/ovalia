import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search, Star, X } from 'lucide-react';
import { ClubRecord } from '../types/ovalia';

interface FavoriteClubsModalProps {
  open: boolean;
  allClubs: ClubRecord[];
  selectedSlugs: string[];
  onClose: () => void;
  onSave: (slugs: string[]) => void;
}

export const FavoriteClubsModal: React.FC<FavoriteClubsModalProps> = ({
  open,
  allClubs,
  selectedSlugs,
  onClose,
  onSave,
}) => {
  const [query, setQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [draft, setDraft] = useState<string[]>(selectedSlugs);

  useEffect(() => {
    if (open) {
      setDraft(selectedSlugs);
    }
  }, [open, selectedSlugs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allClubs
      .filter((c) => {
        if (divisionFilter !== 'all' && c.division !== divisionFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.divisionLabel.toLowerCase().includes(q) ||
          (c.postalCode && c.postalCode.includes(q))
        );
      })
      .sort((a, b) => a.city.localeCompare(b.city, 'fr'));
  }, [allClubs, query, divisionFilter]);

  if (!open) return null;

  const toggleClub = (slug: string) => {
    setDraft((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fav-clubs-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl border border-[#00A8FF]/50 bg-[#18181B] p-4 shadow-twitch sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-[#FFD600]" />
            <h2 id="fav-clubs-title" className="text-lg font-black text-[#FFD600]">
              Choisir mes équipes favorites (toutes divisions M &amp; F)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la sélection des clubs favoris"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un club, une ville ou un code postal (ex. Mont-de-Marsan, 40500, Toulouse)..."
              className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] py-2 pl-9 pr-3 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
            />
          </div>
          <select
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            aria-label="Filtrer par division"
            className="rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-xs font-bold text-zinc-200 focus:border-[#00A8FF] focus:outline-none"
          >
            <option value="all">Toutes divisions (M &amp; F)</option>
            <option value="top14">Top 14 (M)</option>
            <option value="prod2">Pro D2 (M)</option>
            <option value="nationale">Nationale (M)</option>
            <option value="elite1">Élite 1 (F)</option>
            <option value="elite2">Élite 2 (F)</option>
            <option value="federale-2">Fédérale / Territoire</option>
          </select>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filtered.map((club) => {
            const selected = draft.includes(club.slug);
            return (
              <button
                key={club.slug}
                type="button"
                onClick={() => toggleClub(club.slug)}
                data-speak={`${selected ? 'Retirer' : 'Ajouter'} ${club.name}, ${club.divisionLabel}`}
                className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                  selected
                    ? 'border-[#FFD600] bg-[#FFD600]/15 text-white'
                    : 'border-zinc-800 bg-[#0E0E10] text-zinc-300 hover:border-[#00A8FF]/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-black text-white shadow"
                    style={{
                      background: `linear-gradient(135deg, ${club.badgeColorPrimary}, ${club.badgeColorSecondary})`,
                    }}
                  >
                    {club.shortCode}
                  </span>
                  <div>
                    <div className="text-sm font-bold leading-tight">{club.name}</div>
                    <div className="text-[11px] text-zinc-400">
                      {club.city}
                      {club.postalCode ? ` (${club.postalCode})` : ''} • {club.divisionLabel}
                    </div>
                  </div>
                </div>
                {selected && <Check className="h-5 w-5 shrink-0 text-[#FFD600]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-4">
          <span className="text-xs text-zinc-400">
            {draft.length} équipe(s) sélectionnée(s)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="rounded-xl bg-[#FFD600] px-5 py-2 text-xs font-black text-[#0E0E10] hover:bg-yellow-300"
            >
              Enregistrer mes favoris
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
