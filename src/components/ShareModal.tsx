import React, { useState } from 'react';
import { Check, Copy, Mail, MessageCircle, Send, Share2, X } from 'lucide-react';
import { SAFE_LINK_PROPS } from '../security/sanitize';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://ovalia.app';
  const shareText = encodeURIComponent(
    'Découvrez OVALIA, la PWA de référence du rugby français et européen (masculin et féminin) !'
  );
  const encodedUrl = encodeURIComponent(shareUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const shortcuts = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${shareText}%20${encodedUrl}`,
      icon: MessageCircle,
      accent: 'hover:border-emerald-400/70 hover:text-emerald-300',
    },
    {
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${shareText}`,
      icon: Send,
      accent: 'hover:border-sky-400/70 hover:text-sky-300',
    },
    {
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`,
      icon: Share2,
      accent: 'hover:border-[#00A8FF]/70 hover:text-[#00A8FF]',
    },
    {
      label: 'E-mail',
      href: `mailto:?subject=${encodeURIComponent('OVALIA — Rugby Français & Européen')}&body=${shareText}%20${encodedUrl}`,
      icon: Mail,
      accent: 'hover:border-[#FFD600]/70 hover:text-[#FFD600]',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#00A8FF]/40 bg-[#18181B] p-4 shadow-twitch sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="share-modal-title" className="text-lg font-bold text-[#FFD600]">
            Partager OVALIA
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de partage"
            data-speak="Fermer la fenêtre de partage"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-zinc-300">
          Copiez le lien direct de l’application ou partagez-la via vos messageries habituelles.
        </p>

        <div className="mb-5 flex items-center gap-2 rounded-xl border border-zinc-700 bg-[#0E0E10] p-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Lien de partage OVALIA"
            className="w-full bg-transparent px-2 text-xs text-zinc-200 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            data-speak="Copier le lien OVALIA"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00A8FF] px-3 py-1.5 text-xs font-bold text-[#0E0E10] transition hover:bg-sky-300"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copié' : 'Copier'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {shortcuts.map(({ label, href, icon: Icon, accent }) => {
            const isMailto = href.startsWith('mailto:');
            return (
              <a
                key={label}
                href={href}
                {...(isMailto ? {} : SAFE_LINK_PROPS)}
                data-speak={`Partager OVALIA sur ${label}`}
                className={`flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-[#121216] px-4 py-3 text-sm font-semibold text-zinc-200 transition ${accent}`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
};
