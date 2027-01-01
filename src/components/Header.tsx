import { ArrowUpRight } from 'lucide-react';

interface HeaderProps {
  activeView: 'home' | 'write' | 'letters';
  onGoHome: () => void;
  onExploreMemories: () => void;
  onExploreLetters: () => void;
  onStartWriting: () => void;
}

export function Header({
  activeView,
  onGoHome,
  onExploreMemories,
  onExploreLetters,
  onStartWriting,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-rule/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-90 sm:gap-3"
          aria-label="VI-Sanchika home"
        >
          <img
            src="/vicharanashala-logo.png"
            alt="Vicharanashala logo"
            width={40}
            height={40}
            className="brand-logo-blend h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
          />
          <div className="leading-tight">
            <span className="block text-[9px] font-medium tracking-[0.2em] text-teal uppercase sm:text-[10px]">
              Vicharanashala Presents
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-lg font-medium tracking-tight text-ink sm:text-xl">
                VI-Sanchika
              </span>
              <span className="hidden font-deva text-xs text-sepia-light sm:inline sm:text-sm" lang="hi">
                वि-संचिका
              </span>
            </span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2 md:gap-4">
          <button
            type="button"
            onClick={onExploreMemories}
            className="hidden cursor-pointer rounded-md px-2.5 py-2 text-sm font-medium text-sepia transition-colors hover:text-ink md:inline-flex"
          >
            Our Memories
          </button>
          <span className="hidden h-4 w-px bg-rule-strong/70 md:inline-block" aria-hidden="true" />
          <button
            type="button"
            onClick={onExploreLetters}
            aria-current={activeView === 'letters' ? 'page' : undefined}
            className={`cursor-pointer rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-2.5 sm:text-sm ${
              activeView === 'letters' ? 'text-teal-deep' : 'text-sepia hover:text-ink'
            }`}
          >
            Unsaid Letters
          </button>
          <span className="hidden h-4 w-px bg-rule-strong/70 md:inline-block" aria-hidden="true" />
          <button
            type="button"
            onClick={onStartWriting}
            aria-current={activeView === 'write' ? 'page' : undefined}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium transition-all sm:gap-1.5 sm:px-4 sm:text-sm ${
              activeView === 'write'
                ? 'bg-teal text-paper shadow-xs hover:bg-teal-deep'
                : 'bg-saffron text-paper shadow-xs hover:bg-saffron-deep'
            }`}
          >
            <span>Add Your Note</span>
            <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
