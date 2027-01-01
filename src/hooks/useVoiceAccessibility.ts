import { useCallback, useEffect, useRef, useState } from 'react';

const HOVER_DELAY_MS = 220;
const LONG_PRESS_MS = 450;

export type VoiceLangCode = 'fr-FR' | 'en-GB' | 'es-ES';

export interface VoiceAccessibilityAPI {
  enabled: boolean;
  supported: boolean;
  lang: VoiceLangCode;
  setLang: (lang: VoiceLangCode) => void;
  toggle: () => void;
  speakImmediate: (text: string) => void;
  stop: () => void;
}

function getPreferredBrowserVoice(lang: VoiceLangCode): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.slice(0, 2).toLowerCase();
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (matching.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let score = 0;
    if (v.lang.toLowerCase() === lang.toLowerCase()) score += 10;
    if (name.includes('natural') || name.includes('neural')) score += 90;
    if (name.includes('vivienne') || name.includes('denise') || name.includes('henri')) score += 60;
    if (name.includes('google')) score += 50;
    if (name.includes('online') || name.includes('premium') || name.includes('enhanced')) score += 30;
    if (name.includes('hortense') || name.includes('paul') || name.includes('julie')) score -= 50;
    return score;
  };

  return [...matching].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || matching[0];
}

function extractSpeakableLabel(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const speakable = target.closest('[data-speak], [aria-label], button, a, [role="tab"]');
  if (!speakable) return null;
  const explicit = speakable.getAttribute('data-speak') || speakable.getAttribute('aria-label');
  if (explicit && explicit.trim()) return explicit.trim();
  const text = speakable.textContent?.replace(/\s+/g, ' ').trim();
  if (text && text.length <= 180) return text;
  return null;
}

export function useVoiceAccessibility(): VoiceAccessibilityAPI {
  const browserSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supported =
    typeof window !== 'undefined' &&
    (typeof AudioContext !== 'undefined' ||
      typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined' ||
      browserSpeechSupported);

  const [enabled, setEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ovalia_voice_a11y') === '1';
    } catch {
      return false;
    }
  });
  const [lang, setLangState] = useState<VoiceLangCode>(() => {
    try {
      const saved = localStorage.getItem('ovalia_voice_lang') as VoiceLangCode | null;
      return saved === 'en-GB' || saved === 'es-ES' ? saved : 'fr-FR';
    } catch {
      return 'fr-FR';
    }
  });

  const hoverTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const lastSpokenElementRef = useRef<Element | null>(null);

  // Moteur Web Audio API (zéro conflit AbortError, zéro repli involontaire vers la voix robotique SAPI)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const bufferCacheRef = useRef<Map<string, AudioBuffer>>(new Map());
  const playTokenRef = useRef<number>(0);
  const apiTtsAvailableRef = useRef<boolean>(
    typeof window !== 'undefined' && !window.location.hostname.endsWith('github.io')
  );

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctor();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  // Déverrouiller AudioContext dès le premier geste utilisateur (clic ou touche) pour le survol fluide
  useEffect(() => {
    const unlock = () => {
      ensureAudioContext();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    window.addEventListener('keydown', unlock, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, [ensureAudioContext]);

  useEffect(() => {
    if (!browserSpeechSupported) return;
    window.speechSynthesis.getVoices();
    const onVoicesChanged = () => {
      window.speechSynthesis.getVoices();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
    };
  }, [browserSpeechSupported]);

  const setLang = useCallback((nextLang: VoiceLangCode) => {
    setLangState(nextLang);
    try {
      localStorage.setItem('ovalia_voice_lang', nextLang);
    } catch {
      // ignore
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const stopAudioOnly = useCallback(() => {
    playTokenRef.current += 1;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      activeSourceRef.current = null;
    }
    if (browserSpeechSupported) {
      window.speechSynthesis.cancel();
    }
  }, [browserSpeechSupported]);

  const stop = useCallback(() => {
    clearTimers();
    stopAudioOnly();
  }, [clearTimers, stopAudioOnly]);

  const speakBrowserFallback = useCallback(
    (text: string) => {
      if (!browserSpeechSupported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.trim());
      utterance.lang = lang;
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      const voice = getPreferredBrowserVoice(lang);
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    },
    [browserSpeechSupported, lang]
  );

  /**
   * Lecture par voix neurale naturelle (Vivienne Multilingual Neural via /api/tts + Web Audio API)
   * avec cache mémoire instantané et annulation propre. Ne bascule sur le navigateur QUE si /api/tts est hors ligne.
   */
  const playNaturalSpeech = useCallback(
    async (rawText: string) => {
      const clean = rawText.replace(/\s+/g, ' ').trim().slice(0, 1400);
      if (!clean) return;

      stopAudioOnly();
      const myToken = playTokenRef.current;

      // Sur hébergement statique (ex. GitHub Pages) ou après échec de /api/tts, utiliser Web Speech
      // de manière synchrone avant tout await pour fiabiliser iOS Safari & Android Chrome.
      if (!apiTtsAvailableRef.current) {
        speakBrowserFallback(clean);
        return;
      }

      const ctx = ensureAudioContext();

      if (!ctx) {
        speakBrowserFallback(clean);
        return;
      }

      const cacheKey = `${lang}|${clean}`;
      let decoded = bufferCacheRef.current.get(cacheKey);

      if (!decoded) {
        const controller = new AbortController();
        abortControllerRef.current = controller;
        try {
          const ttsUrl = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(clean)}`;
          const res = await fetch(ttsUrl, { signal: controller.signal });
          if (playTokenRef.current !== myToken) return;
          if (!res.ok) {
            apiTtsAvailableRef.current = false;
            speakBrowserFallback(clean);
            return;
          }
          const arrBuf = await res.arrayBuffer();
          if (playTokenRef.current !== myToken) return;
          decoded = await ctx.decodeAudioData(arrBuf);
          if (playTokenRef.current !== myToken) return;

          if (bufferCacheRef.current.size >= 120) {
            const firstKey = bufferCacheRef.current.keys().next().value;
            if (firstKey) bufferCacheRef.current.delete(firstKey);
          }
          bufferCacheRef.current.set(cacheKey, decoded);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (playTokenRef.current !== myToken) return;
          apiTtsAvailableRef.current = false;
          speakBrowserFallback(clean);
          return;
        }
      }

      if (playTokenRef.current !== myToken || !decoded) return;

      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (playTokenRef.current !== myToken) return;
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        activeSourceRef.current = source;
        source.onended = () => {
          if (activeSourceRef.current === source) {
            activeSourceRef.current = null;
          }
        };
        source.start(0);
      } catch {
        // Si l'autoplay navigateur attend un 1er clic, ne PAS basculer vers la voix robotique
      }
    },
    [ensureAudioContext, lang, speakBrowserFallback, stopAudioOnly]
  );

  const speakImmediate = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;
      clearTimers();
      void playNaturalSpeech(text);
    },
    [clearTimers, playNaturalSpeech, supported]
  );

  const scheduleSpeak = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;
      clearTimers();
      stopAudioOnly();
      hoverTimerRef.current = window.setTimeout(() => {
        void playNaturalSpeech(text);
      }, HOVER_DELAY_MS);
    },
    [clearTimers, playNaturalSpeech, stopAudioOnly, supported]
  );

  const toggle = useCallback(() => {
    ensureAudioContext();
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ovalia_voice_a11y', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      if (next) {
        speakImmediate('Accessibilité vocale naturelle activée.');
      } else {
        stop();
      }
      return next;
    });
  }, [ensureAudioContext, speakImmediate, stop]);

  useEffect(() => {
    if (!enabled || !supported) return;

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el =
        e.target instanceof Element
          ? e.target.closest('[data-speak], [aria-label], button, a, [role="tab"]')
          : null;
      if (!el || el === lastSpokenElementRef.current) return;
      lastSpokenElementRef.current = el;
      const label = extractSpeakableLabel(el);
      if (label) scheduleSpeak(label);
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const related =
        e.relatedTarget instanceof Element
          ? e.relatedTarget.closest('[data-speak], [aria-label], button, a, [role="tab"]')
          : null;
      if (related !== lastSpokenElementRef.current) {
        lastSpokenElementRef.current = null;
        clearTimers();
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const label = extractSpeakableLabel(e.target);
      if (label) scheduleSpeak(label);
    };

    const handleTouchStart = (e: TouchEvent) => {
      const label = extractSpeakableLabel(e.target);
      if (!label) return;
      clearTimers();
      longPressTimerRef.current = window.setTimeout(() => {
        speakImmediate(label);
      }, LONG_PRESS_MS);
    };

    const handleTouchEnd = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true, capture: true });
    document.addEventListener('touchmove', handleTouchEnd, { passive: true, capture: true });
    document.addEventListener('touchcancel', handleTouchEnd, { passive: true, capture: true });

    return () => {
      clearTimers();
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('touchstart', handleTouchStart, true);
      document.removeEventListener('touchend', handleTouchEnd, true);
      document.removeEventListener('touchmove', handleTouchEnd, true);
      document.removeEventListener('touchcancel', handleTouchEnd, true);
    };
  }, [enabled, supported, scheduleSpeak, speakImmediate, clearTimers]);

  return { enabled, supported, lang, setLang, toggle, speakImmediate, stop };
}
