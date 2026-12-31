import React, { createContext, useContext } from 'react';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';

const VoiceContext = createContext<VoiceAccessibilityAPI | null>(null);

export const VoiceProvider: React.FC<{
  voice: VoiceAccessibilityAPI;
  children: React.ReactNode;
}> = ({ voice, children }) => (
  <VoiceContext.Provider value={voice}>{children}</VoiceContext.Provider>
);

export function useVoice(): VoiceAccessibilityAPI | null {
  return useContext(VoiceContext);
}
