import { useCallback, useEffect, useRef, useState } from 'react';
import { CelebrationSection } from './components/CelebrationSection';
import { CuratorDialog } from './components/CuratorDialog';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { JournalComposer } from './components/JournalComposer';
import { LetterComposer } from './components/LetterComposer';
import { LetterEnvelopeDialog } from './components/LetterEnvelopeDialog';
import { MemoryDetailDialog } from './components/MemoryDetailDialog';
import { MemoryGallery } from './components/MemoryGallery';
import { UnsaidLettersSection } from './components/UnsaidLettersSection';
import { ApiError, fetchEntries, fetchLetters } from './lib/api';
import type { MemoryEntry, UnsaidLetter } from './types/memory';

export function App() {
  const [activeView, setActiveView] = useState<'home' | 'write' | 'letters'>('home');

  // Memory diary state
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MemoryEntry | null>(null);

  // Unsaid Letters (अनकहे ख़त) state
  const [letters, setLetters] = useState<UnsaidLetter[]>([]);
  const [totalLetters, setTotalLetters] = useState(0);
  const [letterSearchQuery, setLetterSearchQuery] = useState('');
  const [lettersLoading, setLettersLoading] = useState(true);
  const [lettersError, setLettersError] = useState<string | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<{
    letter: UnsaidLetter;
    isFirstOpen: boolean;
  } | null>(null);

  const [curatorOpen, setCuratorOpen] = useState(false);

  const abortEntriesRef = useRef<AbortController | null>(null);
  const abortLettersRef = useRef<AbortController | null>(null);

  const loadMemories = useCallback(async (query: string) => {
    abortEntriesRef.current?.abort();
    const controller = new AbortController();
    abortEntriesRef.current = controller;

    setLoadError(null);
    setIsLoading(true);
    try {
      const data = await fetchEntries(query, controller.signal);
      if (!controller.signal.aborted) {
        setEntries(data.entries);
        setTotalEntries(data.total);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setLoadError(
          err instanceof ApiError
            ? err.message
            : 'Please check your connection and try again.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  const loadLetters = useCallback(async (recipient: string) => {
    abortLettersRef.current?.abort();
    const controller = new AbortController();
    abortLettersRef.current = controller;

    setLettersError(null);
    setLettersLoading(true);
    try {
      const data = await fetchLetters(recipient, controller.signal);
      if (!controller.signal.aborted) {
        setLetters(data.letters);
        setTotalLetters(data.total);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setLettersError(
          err instanceof ApiError
            ? err.message
            : 'Please check your connection and try again.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setLettersLoading(false);
      }
    }
  }, []);

  // Debounce memory search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMemories(searchQuery);
    }, searchQuery.trim() ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [searchQuery, loadMemories]);

  // Debounce recipient letter search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLetters(letterSearchQuery);
    }, letterSearchQuery.trim() ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [letterSearchQuery, loadLetters]);

  const scrollToSection = (id: string) => {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 90);
  };

  const handleGoHome = () => {
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartWriting = () => {
    setActiveView('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWriteLetter = () => {
    setActiveView('letters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreMemories = () => {
    if (activeView !== 'home') {
      setActiveView('home');
      scrollToSection('our-memories');
      return;
    }
    scrollToSection('our-memories');
  };

  const handleExploreLetters = () => {
    if (activeView !== 'home') {
      setActiveView('home');
      scrollToSection('unsaid-letters');
      return;
    }
    scrollToSection('unsaid-letters');
  };

  const handleEntryCreated = () => {
    setSearchQuery('');
    void loadMemories('');
  };

  return (
    <div className="min-h-dvh bg-cream text-ink">
      {/* Delicate archival paper grain */}
      <div className="paper-grain" aria-hidden="true" />

      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-teal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-paper focus:shadow-md"
      >
        Skip to content
      </a>

      <Header
        activeView={activeView}
        onGoHome={handleGoHome}
        onExploreMemories={handleExploreMemories}
        onExploreLetters={handleExploreLetters}
        onStartWriting={handleStartWriting}
      />

      <main id="main-content">
        {activeView === 'write' ? (
          <JournalComposer
            onSuccess={handleEntryCreated}
            onExploreMemories={handleExploreMemories}
            onBackHome={handleGoHome}
          />
        ) : activeView === 'letters' ? (
          <LetterComposer onBackToLetters={handleExploreLetters} />
        ) : (
          <>
            <HeroSection
              entryCount={totalEntries}
              onStartWriting={handleStartWriting}
              onExploreMemories={handleExploreMemories}
            />

            <MemoryGallery
              entries={entries}
              totalEntries={totalEntries}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              isLoading={isLoading}
              error={loadError}
              onRetry={() => void loadMemories(searchQuery)}
              onOpenEntry={(entry) => setSelectedEntry(entry)}
              onStartWriting={handleStartWriting}
            />

            <UnsaidLettersSection
              letters={letters}
              totalLetters={totalLetters}
              searchQuery={letterSearchQuery}
              onSearchChange={setLetterSearchQuery}
              isLoading={lettersLoading}
              error={lettersError}
              onRetry={() => void loadLetters(letterSearchQuery)}
              onWriteLetter={handleWriteLetter}
              onOpenLetter={(letter, isFirstOpen) =>
                setSelectedLetter({ letter, isFirstOpen })
              }
            />

            <CelebrationSection />
          </>
        )}
      </main>

      <Footer onOpenCurator={() => setCuratorOpen(true)} />

      <MemoryDetailDialog
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />

      <LetterEnvelopeDialog
        letter={selectedLetter?.letter ?? null}
        isFirstOpen={selectedLetter?.isFirstOpen ?? false}
        onClose={() => setSelectedLetter(null)}
      />

      <CuratorDialog
        open={curatorOpen}
        onClose={() => setCuratorOpen(false)}
        onEntriesChanged={() => void loadMemories(searchQuery)}
        onLettersChanged={() => void loadLetters(letterSearchQuery)}
      />
    </div>
  );
}

export default App;
