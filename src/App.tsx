import { useCallback, useEffect, useRef, useState } from 'react';
import { CelebrationSection } from './components/CelebrationSection';
import { CuratorDialog } from './components/CuratorDialog';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { JournalComposer } from './components/JournalComposer';
import { MemoryDetailDialog } from './components/MemoryDetailDialog';
import { MemoryGallery } from './components/MemoryGallery';
import { ApiError, fetchEntries } from './lib/api';
import type { MemoryEntry } from './types/memory';

export function App() {
  const [activeView, setActiveView] = useState<'home' | 'write'>('home');
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MemoryEntry | null>(null);
  const [curatorOpen, setCuratorOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadMemories = useCallback(async (query: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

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

  // Debounce search queries cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMemories(searchQuery);
    }, searchQuery.trim() ? 220 : 0);

    return () => window.clearTimeout(timer);
  }, [searchQuery, loadMemories]);

  const scrollToGallery = () => {
    window.setTimeout(() => {
      document.getElementById('our-memories')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleGoHome = () => {
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartWriting = () => {
    setActiveView('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreMemories = () => {
    if (activeView !== 'home') {
      setActiveView('home');
      window.setTimeout(() => {
        document.getElementById('our-memories')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    scrollToGallery();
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
        onStartWriting={handleStartWriting}
      />

      <main id="main-content">
        {activeView === 'write' ? (
          <JournalComposer
            onSuccess={handleEntryCreated}
            onExploreMemories={handleExploreMemories}
            onBackHome={handleGoHome}
          />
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

            <CelebrationSection />
          </>
        )}
      </main>

      <Footer onOpenCurator={() => setCuratorOpen(true)} />

      <MemoryDetailDialog
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />

      <CuratorDialog
        open={curatorOpen}
        onClose={() => setCuratorOpen(false)}
        onEntriesChanged={() => void loadMemories(searchQuery)}
      />
    </div>
  );
}

export default App;
