import React, { createContext, useCallback, useContext, useState } from 'react';
import { VoiceAccessibilityAPI } from '../hooks/useVoiceAccessibility';
import { ArticleReaderModal } from '../components/ArticleReaderModal';

export interface ReaderArticleInput {
  title: string;
  source: string;
  url: string;
  summary?: string;
  publishedAt?: string;
}

interface ArticleReaderContextValue {
  openArticle: (article: ReaderArticleInput) => void;
  closeArticle: () => void;
}

const ArticleReaderContext = createContext<ArticleReaderContextValue>({
  openArticle: () => {},
  closeArticle: () => {},
});

export const ArticleReaderProvider: React.FC<{
  voice?: VoiceAccessibilityAPI;
  children: React.ReactNode;
}> = ({ voice, children }) => {
  const [article, setArticle] = useState<ReaderArticleInput | null>(null);

  const openArticle = useCallback((next: ReaderArticleInput) => {
    setArticle(next);
  }, []);

  const closeArticle = useCallback(() => {
    setArticle(null);
  }, []);

  return (
    <ArticleReaderContext.Provider value={{ openArticle, closeArticle }}>
      {children}
      <ArticleReaderModal article={article} voice={voice} onClose={closeArticle} />
    </ArticleReaderContext.Provider>
  );
};

export function useArticleReader() {
  return useContext(ArticleReaderContext);
}
