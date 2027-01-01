import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Send,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { moderateRugbyMessage } from '../security/rugbyModerator';
import { sanitizeText } from '../security/sanitize';
import { UserAccount } from '../types/ovalia';

const COMMUNITY_STORAGE_KEY = 'ovalia_community_messages_v1';
const MODERATION_LOG_KEY = 'ovalia_moderation_log_v1';

export type CommunityRoomId =
  | 'debats'
  | 'pronostics'
  | 'masculin'
  | 'feminin'
  | 'bleus-europe';

interface CommunityMessage {
  id: string;
  room: CommunityRoomId;
  authorId: string;
  authorName: string;
  authorRole: 'admin' | 'user';
  content: string;
  preservedJargon: string[];
  createdAt: string;
}

interface ModerationLogItem {
  id: string;
  room: CommunityRoomId;
  authorName: string;
  category: string;
  reason: string;
  createdAt: string;
}

const ROOMS: { id: CommunityRoomId; label: string; desc: string }[] = [
  { id: 'debats', label: 'Débats & Actualité', desc: 'Échanges fair-play autour de l’ovalie' },
  { id: 'pronostics', label: 'Pronostics du week-end', desc: 'Partagez vos pronostics de journées' },
  { id: 'masculin', label: 'Top 14 & Pro D2', desc: 'Championnats nationaux masculins' },
  { id: 'feminin', label: 'Élite 1 & Élite 2', desc: 'Championnats nationaux féminins' },
  { id: 'bleus-europe', label: 'XV de France & Europe', desc: '6 Nations, Champions & Challenge Cup' },
];

interface CommunityViewProps {
  user: UserAccount | null;
  onBack: () => void;
  onOpenAuth: () => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({ user, onBack, onOpenAuth }) => {
  const [room, setRoom] = useState<CommunityRoomId>('debats');
  const [messages, setMessages] = useState<CommunityMessage[]>(() => {
    try {
      const raw = localStorage.getItem(COMMUNITY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CommunityMessage[]) : [];
    } catch {
      return [];
    }
  });
  const [modLogs, setModLogs] = useState<ModerationLogItem[]>(() => {
    try {
      const raw = localStorage.getItem(MODERATION_LOG_KEY);
      return raw ? (JSON.parse(raw) as ModerationLogItem[]) : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'blocked'; text: string } | null>(null);

  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === COMMUNITY_STORAGE_KEY && e.newValue) {
        try {
          setMessages(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const persistMessages = (next: CommunityMessage[]) => {
    setMessages(next);
    localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(next));
  };

  const persistLogs = (next: ModerationLogItem[]) => {
    setModLogs(next);
    localStorage.setItem(MODERATION_LOG_KEY, JSON.stringify(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }

    const result = moderateRugbyMessage(draft);
    if (!result.allowed) {
      // Suppression immédiate et journalisation pour l'administrateur
      const logEntry: ModerationLogItem = {
        id: `mod-${Date.now()}`,
        room,
        authorName: user.displayName,
        category: result.category || 'insulte',
        reason: result.reason || 'Contenu supprimé par la modération automatique.',
        createdAt: new Date().toISOString(),
      };
      persistLogs([logEntry, ...modLogs].slice(0, 50));
      setDraft('');
      setFeedback({
        type: 'blocked',
        text: result.reason || 'Message supprimé automatiquement par le modérateur Fair-Play.',
      });
      return;
    }

    const newMsg: CommunityMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      room,
      authorId: user.id,
      authorName: user.displayName,
      authorRole: user.role,
      content: sanitizeText(draft),
      preservedJargon: result.preservedRugbyJargon,
      createdAt: new Date().toISOString(),
    };
    persistMessages([newMsg, ...messages].slice(0, 200));
    setDraft('');
    setFeedback({
      type: 'ok',
      text:
        result.preservedRugbyJargon.length > 0
          ? `Message publié (jargon rugby reconnu : ${result.preservedRugbyJargon.join(', ')}).`
          : 'Message publié dans la tribune.',
    });
  };

  const handleDeleteMessage = (id: string) => {
    persistMessages(messages.filter((m) => m.id !== id));
  };

  const roomMessages = messages.filter((m) => m.room === room);
  const currentRoom = ROOMS.find((r) => r.id === room)!;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            data-speak="Retour à l'accueil OVALIA"
            className="hidden items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181B] px-3 py-2 text-xs font-bold text-zinc-200 hover:border-[#00A8FF] hover:text-[#00A8FF] lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" />
            Accueil
          </button>
          <div>
            <h1 className="text-2xl font-black text-[#FFD600]">
              Tribune Communautaire OVALIA
            </h1>
            <p className="text-xs text-zinc-400">
              Débats, pronostics et esprit rugby — protégé par modération automatique corrélée au jargon rugbystique.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300">
          <Shield className="h-4 w-4" />
          <span>Modérateur Fair-Play &amp; Jargon Rugby ACTIF</span>
        </div>
      </div>

      {/* Sélecteur de salons */}
      <div className="no-scrollbar flex w-full flex-nowrap gap-2 overflow-x-auto lg:flex-wrap" role="tablist">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRoom(r.id)}
            data-speak={`Salon communautaire ${r.label}`}
            className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-black transition ${
              room === r.id
                ? 'border-[#00A8FF] bg-[#00A8FF] text-[#0E0E10]'
                : 'border-zinc-800 bg-[#18181B] text-zinc-300 hover:border-[#FFD600]/60'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Zone de publication */}
      <div className="rounded-2xl border border-zinc-800 bg-[#141418] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-white">{currentRoom.label}</h2>
            <p className="text-xs text-zinc-400">{currentRoom.desc}</p>
          </div>
          <span className="text-[11px] text-zinc-400">
            Insultes, injures et menaces supprimées instantanément • Jargon rugby autorisé (caramel, tampon, tuer le match…)
          </span>
        </div>

        {!user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFD600]/40 bg-[#0E0E10] p-4">
            <p className="text-xs text-zinc-300">
              Connectez-vous à votre compte OVALIA pour publier un avis ou un pronostic.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl bg-[#FFD600] px-4 py-2 text-xs font-black text-[#0E0E10] hover:bg-yellow-300"
            >
              Se connecter / S’inscrire
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Partagez votre analyse ou votre pronostic dans le respect des valeurs du rugby..."
              className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] p-3 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-zinc-500">
                Publié en tant que <strong className="text-zinc-200">{user.displayName}</strong>
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] px-5 py-2 text-xs font-black text-[#0E0E10] transition hover:bg-yellow-300"
              >
                <Send className="h-4 w-4" />
                Publier
              </button>
            </div>
          </form>
        )}

        {feedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.type === 'blocked'
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
            }`}
          >
            {feedback.type === 'blocked' ? (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Fil des messages */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#00A8FF]">
          <MessageCircle className="h-4 w-4 text-[#FFD600]" />
          Messages du salon ({roomMessages.length})
        </h3>
        {roomMessages.length === 0 ? (
          <p className="rounded-2xl border border-zinc-800 bg-[#141418] p-5 text-xs text-zinc-400">
            Aucun message publié dans ce salon pour le moment. Soyez le premier à lancer le débat !
          </p>
        ) : (
          <div className="space-y-3">
            {roomMessages.map((msg) => (
              <article key={msg.id} className="twitch-card rounded-xl p-4">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-[#FFD600]">{msg.authorName}</span>
                    {msg.authorRole === 'admin' && (
                      <span className="rounded bg-[#00A8FF]/20 px-1.5 py-0.5 text-[10px] font-black text-[#38BDF8]">
                        Admin
                      </span>
                    )}
                    <span className="text-[11px] text-zinc-500">
                      {new Date(msg.createdAt).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {(user?.role === 'admin' || user?.id === msg.authorId) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMessage(msg.id)}
                      aria-label="Supprimer ce message"
                      className="rounded p-1 text-zinc-500 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-zinc-100">{msg.content}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Journal de modération visible uniquement pour l'Administrateur */}
      {user?.role === 'admin' && modLogs.length > 0 && (
        <section className="rounded-2xl border border-rose-500/30 bg-[#141418] p-4">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            Journal Administrateur — Messages supprimés automatiquement ({modLogs.length})
          </h3>
          <ul className="space-y-1.5 text-xs text-zinc-400">
            {modLogs.slice(0, 10).map((log) => (
              <li key={log.id} className="rounded-lg bg-[#0E0E10] px-3 py-2">
                <strong className="text-zinc-200">{log.authorName}</strong> ({log.category}) —{' '}
                {log.reason}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
