import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import {
  ADMIN_EMAIL,
  confirmEmailRegistration,
  getSecretQuestionForEmail,
  loginUser,
  registerUser,
  resetPasswordWithSecretQuestion,
  SECRET_QUESTIONS,
} from '../services/authService';
import { UserAccount } from '../types/ovalia';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserAccount) => void;
}

type AuthMode = 'login' | 'register' | 'verify-email' | 'recover';

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register
  const [displayName, setDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regEmailConfirm, setRegEmailConfirm] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [secretQuestion, setSecretQuestion] = useState<string>(SECRET_QUESTIONS[0]);
  const [secretAnswer, setSecretAnswer] = useState('');

  // Email verification
  const [pendingEmail, setPendingEmail] = useState('');
  const [verificationCodeInput, setVerificationCodeInput] = useState('');
  const [localVerificationHint, setLocalVerificationHint] = useState<string | null>(null);

  // Password recovery
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverQuestion, setRecoverQuestion] = useState<string | null>(null);
  const [recoverAnswer, setRecoverAnswer] = useState('');
  const [recoverNewPassword, setRecoverNewPassword] = useState('');
  const [recoverNewPasswordConfirm, setRecoverNewPasswordConfirm] = useState('');

  if (!open) return null;

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const res = await loginUser(loginEmail, loginPassword);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const res = await registerUser({
        displayName,
        email: regEmail,
        emailConfirm: regEmailConfirm,
        password: regPassword,
        passwordConfirm: regPasswordConfirm,
        secretQuestion,
        secretAnswer,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPendingEmail(res.email);
      setLocalVerificationHint(res.verificationCodeForLocalMode);
      setInfo(
        'Inscription enregistrée ! Confirmez votre adresse e-mail avec le code à 6 chiffres pour activer votre compte.'
      );
      setMode('verify-email');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const res = await confirmEmailRegistration(pendingEmail, verificationCodeInput);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleLookupQuestion = () => {
    resetMessages();
    const q = getSecretQuestionForEmail(recoverEmail);
    if (!q) {
      setError('Aucun compte trouvé pour cette adresse e-mail.');
      setRecoverQuestion(null);
      return;
    }
    setRecoverQuestion(q);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const res = await resetPasswordWithSecretQuestion(
        recoverEmail,
        recoverAnswer,
        recoverNewPassword,
        recoverNewPasswordConfirm
      );
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo('Mot de passe mis à jour avec succès. Vous pouvez vous connecter.');
      setLoginEmail(recoverEmail);
      setMode('login');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#00A8FF]/45 bg-[#18181B] p-4 shadow-twitch sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="auth-modal-title" className="text-lg font-black text-[#FFD600]">
            {mode === 'login' && 'Connexion à OVALIA'}
            {mode === 'register' && 'Créer un compte OVALIA'}
            {mode === 'verify-email' && 'Confirmation par courriel'}
            {mode === 'recover' && 'Récupération du mot de passe'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre d'authentification"
            data-speak="Fermer la fenêtre d'authentification"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sélecteur Connexion / Inscription */}
        {(mode === 'login' || mode === 'register') && (
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-[#0E0E10] p-1">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login'
                  ? 'bg-[#00A8FF] text-[#0E0E10]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('register');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'register'
                  ? 'bg-[#FFD600] text-[#0E0E10]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Inscription (nouveau compte)
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
            {info}
          </div>
        )}

        {/* FORMULAIRE CONNEXION */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Adresse e-mail</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nom@exemple.fr"
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] py-2 pl-9 pr-3 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] py-2 pl-9 pr-3 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#00A8FF] py-2.5 text-sm font-black text-[#0E0E10] transition hover:bg-sky-300 disabled:opacity-50"
            >
              {busy ? 'Vérification sécurisée...' : 'Se connecter'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setMode('recover');
                }}
                className="font-semibold text-[#00A8FF] hover:underline"
              >
                Mot de passe oublié ? (Question secrète)
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-[#121216] p-3 text-[11px] text-zinc-400">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-[#FFD600]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Accès Administrateur pré-configuré (sans inscription)</span>
              </div>
              <p>
                Compte principal opérationnel dès l’installation :{' '}
                <span className="font-mono text-zinc-200">{ADMIN_EMAIL}</span> (favoris pré-associés :
                Stade Montois &amp; SASS Saint-Sever).
              </p>
            </div>
          </form>
        )}

        {/* FORMULAIRE INSCRIPTION */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Nom ou pseudo</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex. Jean Dupont"
                className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Adresse e-mail</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Confirmer l’adresse e-mail
                </label>
                <input
                  type="email"
                  required
                  value={regEmailConfirm}
                  onChange={(e) => setRegEmailConfirm(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="8+ car., 1 maj., 1 chiffre"
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Confirmer le mot de passe
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPasswordConfirm}
                  onChange={(e) => setRegPasswordConfirm(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Question secrète obligatoire (récupération)
              </label>
              <select
                value={secretQuestion}
                onChange={(e) => setSecretQuestion(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
              >
                {SECRET_QUESTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Réponse secrète (hachée cryptographiquement)
              </label>
              <input
                type="password"
                required
                value={secretAnswer}
                onChange={(e) => setSecretAnswer(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFD600] py-2.5 text-sm font-black text-[#0E0E10] transition hover:bg-yellow-300 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {busy ? 'Création sécurisée...' : 'Créer mon compte'}
            </button>
          </form>
        )}

        {/* CONFIRMATION COURRIEL */}
        {mode === 'verify-email' && (
          <form onSubmit={handleConfirmEmail} className="space-y-4">
            <p className="text-xs text-zinc-300">
              Saisissez le code de confirmation associé à <strong className="text-white">{pendingEmail}</strong>.
            </p>
            {localVerificationHint && (
              <div className="rounded-xl border border-[#00A8FF]/45 bg-[#00A8FF]/10 p-3 text-xs text-sky-200">
                Mode autonome GitHub Pages (sans relais SMTP externe configuré) — votre code de confirmation vérifié est :{' '}
                <strong className="font-mono text-base text-[#FFD600]">{localVerificationHint}</strong>
              </div>
            )}
            <input
              type="text"
              required
              maxLength={6}
              value={verificationCodeInput}
              onChange={(e) => setVerificationCodeInput(e.target.value)}
              placeholder="Code à 6 chiffres"
              className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-[#FFD600] focus:border-[#00A8FF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-2.5 text-sm font-black text-[#0E0E10] transition hover:bg-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirmer mon adresse e-mail
            </button>
          </form>
        )}

        {/* RÉCUPÉRATION PAR QUESTION SECRÈTE */}
        {mode === 'recover' && (
          <form onSubmit={handleResetPassword} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Adresse e-mail du compte
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={recoverEmail}
                  onChange={(e) => setRecoverEmail(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleLookupQuestion}
                  className="rounded-xl bg-[#00A8FF] px-3 py-2 text-xs font-bold text-[#0E0E10]"
                >
                  Vérifier
                </button>
              </div>
            </div>

            {recoverQuestion && (
              <>
                <div className="rounded-xl border border-[#FFD600]/40 bg-[#0E0E10] p-3 text-xs text-[#FFD600]">
                  <span className="font-bold">Question secrète :</span> {recoverQuestion}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Votre réponse</label>
                  <input
                    type="password"
                    required
                    value={recoverAnswer}
                    onChange={(e) => setRecoverAnswer(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={recoverNewPassword}
                      onChange={(e) => setRecoverNewPassword(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">
                      Confirmer
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={recoverNewPasswordConfirm}
                      onChange={(e) => setRecoverNewPasswordConfirm(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-[#0E0E10] px-3 py-2 text-sm text-white focus:border-[#00A8FF] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFD600] py-2.5 text-sm font-black text-[#0E0E10]"
                >
                  <KeyRound className="h-4 w-4" />
                  Réinitialiser le mot de passe
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
              className="text-xs font-semibold text-zinc-400 hover:text-white"
            >
              ← Retour à la connexion
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
