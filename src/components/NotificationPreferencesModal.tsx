import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Check, X } from 'lucide-react';
import {
  DEFAULT_PUSH_TARGET,
  updateUserNotificationPrefs,
} from '../services/authService';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalOptInNotification,
} from '../services/notificationService';
import { ClubRecord, PushTargetConfig, UserAccount, UserNotificationPrefs } from '../types/ovalia';

interface NotificationPreferencesModalProps {
  open: boolean;
  user: UserAccount;
  favoriteClubs: ClubRecord[];
  onClose: () => void;
  onUpdated: (user: UserAccount) => void;
}

const ALERT_LABELS: { key: keyof PushTargetConfig; label: string }[] = [
  { key: 'kickoff', label: 'Coup d’envoi' },
  { key: 'finalScore', label: 'Score final' },
  { key: 'lineups', label: 'Parution des compos' },
  { key: 'transfers', label: 'Officialisation de transfert' },
];

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
  open,
  user,
  favoriteClubs,
  onClose,
  onUpdated,
}) => {
  const [prefs, setPrefs] = useState<UserNotificationPrefs>(user.notificationPrefs);
  const [permStatus, setPermStatus] = useState(getNotificationPermission());
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPrefs(user.notificationPrefs);
      setPermStatus(getNotificationPermission());
      setSavedMsg(null);
    }
  }, [open, user.notificationPrefs]);

  if (!open) return null;

  const handleToggleGlobal = async () => {
    const nextEnabled = !prefs.globalEnabled;
    if (nextEnabled && permStatus !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermStatus(granted);
      if (granted !== 'granted') {
        setSavedMsg('Autorisez les notifications dans votre navigateur pour activer les alertes Push.');
        return;
      }
    }
    setPrefs((prev) => ({ ...prev, globalEnabled: nextEnabled }));
  };

  const toggleFranceRule = (key: keyof PushTargetConfig) => {
    setPrefs((prev) => ({
      ...prev,
      franceTeams: { ...prev.franceTeams, [key]: !prev.franceTeams[key] },
    }));
  };

  const toggleClubRule = (slug: string, key: keyof PushTargetConfig) => {
    setPrefs((prev) => {
      const current = prev.clubs[slug] ?? { ...DEFAULT_PUSH_TARGET };
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [slug]: { ...current, [key]: !current[key] },
        },
      };
    });
  };

  const handleSave = async () => {
    const updated = updateUserNotificationPrefs(user.id, prefs);
    if (updated) {
      onUpdated(updated);
      setSavedMsg('Préférences d’alertes enregistrées.');
      if (prefs.globalEnabled && permStatus === 'granted') {
        await showLocalOptInNotification(
          'OVALIA — Notifications ciblées activées',
          'Vos préférences pour vos favoris et les Équipes de France sont enregistrées.'
        );
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00A8FF]/45 bg-[#18181B] p-4 shadow-twitch sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#FFD600]" />
            <h2 id="notif-modal-title" className="text-lg font-black text-[#FFD600]">
              Notifications Push ciblées (Opt-in)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les préférences de notifications"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-zinc-300">
          Désactivées par défaut. Activez uniquement les alertes souhaitées pour vos{' '}
          <strong>équipes favorites</strong> et les <strong>Équipes de France</strong>.
        </p>

        {/* Activation globale */}
        <div className="mb-5 flex items-center justify-between rounded-xl border border-zinc-700 bg-[#0E0E10] p-4">
          <div className="flex items-center gap-3">
            {prefs.globalEnabled ? (
              <Bell className="h-5 w-5 text-emerald-400" />
            ) : (
              <BellOff className="h-5 w-5 text-zinc-500" />
            )}
            <div>
              <div className="text-sm font-bold text-white">
                Notifications Push {prefs.globalEnabled ? 'activées' : 'désactivées'}
              </div>
              <div className="text-[11px] text-zinc-400">
                Permission navigateur : {permStatus}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleGlobal}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              prefs.globalEnabled
                ? 'bg-emerald-400 text-[#0E0E10]'
                : 'bg-[#00A8FF] text-[#0E0E10]'
            }`}
          >
            {prefs.globalEnabled ? 'Désactiver' : 'Activer'}
          </button>
        </div>

        {/* Équipes de France */}
        <div className="mb-4 rounded-xl border border-zinc-800 bg-[#121216] p-4">
          <h3 className="mb-3 text-sm font-bold text-[#00A8FF]">
            Équipes de France (XV Masculin, XV Féminin, U20)
          </h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALERT_LABELS.map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0E10] px-2.5 py-2 text-xs text-zinc-200 hover:border-[#00A8FF]/60"
              >
                <input
                  type="checkbox"
                  disabled={!prefs.globalEnabled}
                  checked={prefs.franceTeams[key]}
                  onChange={() => toggleFranceRule(key)}
                  className="accent-[#FFD600]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Équipes favorites */}
        <div className="mb-5 space-y-3">
          <h3 className="text-sm font-bold text-[#FFD600]">Mes équipes favorites</h3>
          {favoriteClubs.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 bg-[#121216] p-3 text-xs text-zinc-400">
              Aucune équipe favorite sélectionnée. Ajoutez vos clubs depuis la ligne « Mes équipes favorites » sur l’accueil.
            </p>
          ) : (
            favoriteClubs.map((club) => {
              const cfg = prefs.clubs[club.slug] ?? DEFAULT_PUSH_TARGET;
              return (
                <div key={club.slug} className="rounded-xl border border-zinc-800 bg-[#121216] p-4">
                  <div className="mb-2.5 text-sm font-bold text-white">
                    {club.name} <span className="text-xs font-normal text-zinc-400">({club.divisionLabel})</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ALERT_LABELS.map(({ key, label }) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-800 bg-[#0E0E10] px-2.5 py-2 text-xs text-zinc-200 hover:border-[#FFD600]/60"
                      >
                        <input
                          type="checkbox"
                          disabled={!prefs.globalEnabled}
                          checked={cfg[key]}
                          onChange={() => toggleClubRule(club.slug, key)}
                          className="accent-[#00A8FF]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {savedMsg && (
          <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200">
            {savedMsg}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-5 py-2 text-xs font-black text-[#0E0E10] hover:bg-yellow-300"
          >
            <Check className="h-4 w-4" />
            Enregistrer mes alertes
          </button>
        </div>
      </div>
    </div>
  );
};
